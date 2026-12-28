# Raízes do Nordeste: back-end

API do sistema de gerenciamento multicanal da rede de lanchonetes Raízes do Nordeste, feita em NestJS com PostgreSQL como entrega final do trabalho da disciplina Projeto Multidisciplinar - Trilha Backend.

## Requisitos

- Node.js 24 (versão em `.nvmrc`; mínimo 22.22.3) e npm
- Docker com o plugin Docker Compose

## Configuração

Copie o arquivo de exemplo e ajuste os valores:

```bash
cp .env.example .env
```

Se as portas 5432 (PostgreSQL) ou 3000 (API) já estiverem em uso na sua máquina, troque `POSTGRES_PORT` e `PORT` no `.env` e use a mesma porta do banco na `DATABASE_URL`.

## Banco de dados com Docker

```bash
docker compose up -d banco      # sobe o PostgreSQL
docker compose ps               # aguarde o status "healthy"
docker compose stop banco       # para o banco, mantendo os dados
docker compose down             # remove os containers, mantendo os dados
docker compose down -v          # remove os containers e apaga os dados (zera o banco)
```

Os dados ficam no volume `dados_banco` e continuam existindo entre reinícios.

## Executando a API

Localmente, com o banco no Docker:

```bash
npm install
npm run prisma:generate   # gera o Prisma Client (necessário após instalar)
npm run start:dev
```

Ou tudo em containers (banco e API):

```bash
docker compose up -d --build
```

Para verificar se a API está no ar, acesse `GET http://localhost:<PORT>/health`.

A documentação da API (Swagger) fica em `http://localhost:<PORT>/docs`, e o contrato OpenAPI em JSON em `/docs-json`.

## Migrations e seed

```bash
npm run prisma:deploy   # aplica as migrations pendentes
npm run prisma:seed     # insere os dados fictícios (pode rodar mais de uma vez)
```

O seed cria três unidades fictícias e um usuário de demonstração por perfil, todos com a senha **`Raizes@Nordeste`**. São dados fictícios, só para testes; rodar o seed de novo devolve esses usuários à senha e à situação originais.

| Perfil    | Login                             | Unidade             |
| --------- | --------------------------------- | ------------------- |
| ADMIN     | e-mail `admin@raizes.com.br`      | toda a rede         |
| CLIENTE   | e-mail `maria.silva@email.com.br` |                     |
| GERENTE   | matrícula `1001`                  | Boa Viagem (Recife) |
| ATENDENTE | matrícula `1002`                  | Boa Viagem (Recife) |
| COZINHA   | matrícula `1003`                  | Boa Viagem (Recife) |
| GERENTE   | matrícula `2001`                  | Aldeota (Fortaleza) |

O seed também cria o catálogo da rede, com comidas típicas do Nordeste: 6 categorias (Cuscuz, Tapiocas, Pratos regionais, Bebidas, Doces e Juninos) e 14 produtos, com preço único na rede. Cada unidade tem o seu cardápio, com saldo inicial de 30 unidades por item (registrado como entrada no histórico de estoque), e alguns dados mostram as regras do cardápio (RN03):

- a categoria **Juninos** está inativa (fora de época), então os produtos dela não aparecem em nenhum cardápio;
- o **Arroz Maria Isabel** está inativo na rede;
- **Boa Viagem** oferece todos os itens, menos o acarajé, e a **Cocada** está esgotada (aparece com `disponivel: false`);
- **Aldeota** não vende acarajé nem bolo de rolo, e a **Carne de sol com macaxeira** está desativada na unidade;
- **Pelourinho** opera em formato reduzido, com seis itens, entre eles o acarajé.

O cardápio de cada unidade é público: `GET /unidades/{unidadeId}/cardapio`.

## Autenticação

Faça login em `POST /auth/login`: clientes e ADMIN com `{ "email", "senha" }`, funcionários com `{ "matricula", "senha" }`. A resposta traz o `token`, que vai nas rotas protegidas no cabeçalho `Authorization: Bearer <token>` (no Swagger, pelo botão **Authorize**). O token expira conforme `JWT_EXPIRES_IN`.

Sem token, ou com token inválido ou expirado, a resposta é 401; com perfil sem permissão, 403. Funcionários só acessam dados da própria unidade.

## Estoque

O estoque é controlado por unidade. O saldo dos produtos fica em `GET /estoque?unidadeId={id}` e o histórico de movimentações em `GET /estoque/movimentacoes?unidadeId={id}`, para o ADMIN e a equipe da unidade. Entradas e saídas são registradas em `POST /estoque/movimentacoes` pelo ADMIN, pelo GERENTE ou pelo ATENDENTE (os dois últimos só na própria unidade). Uma saída maior que o saldo é recusada com 409 `ESTOQUE_INSUFICIENTE`, inclusive quando duas chegam ao mesmo tempo.

## Pedidos

Pedidos são registrados em `POST /pedidos`, com a unidade, o canal (`canalPedido`: `APP`, `TOTEM`, `BALCAO`, `PICKUP` ou `WEB`) e os itens (`produtoId` e `quantidade`; o mesmo produto repetido tem as quantidades somadas):

```json
{
  "unidadeId": 1,
  "canalPedido": "APP",
  "itens": [{ "produtoId": 1, "quantidade": 2 }]
}
```

- O cliente logado pede para si pelos canais `APP`, `WEB`, `PICKUP` e `TOTEM`.
- No `TOTEM`, o token é opcional: sem ele, o pedido fica sem cliente.
- ATENDENTE e GERENTE registram pedidos no `BALCAO` da própria unidade, e o ADMIN no de qualquer unidade, sempre sem cliente.
- Preços e total vêm do cardápio da unidade; valores enviados pelo cliente são ignorados.
- O estoque é baixado na mesma transação que registra o pedido, que começa em `AGUARDANDO_PAGAMENTO`.

| Situação                            | Resposta                                                |
| ----------------------------------- | ------------------------------------------------------- |
| `canalPedido` ausente ou inválido   | 422 `VALIDATION_ERROR`                                  |
| Canal que exige login, sem token    | 401 `LOGIN_OBRIGATORIO`                                 |
| Perfil ou canal sem permissão       | 403 `ACESSO_NEGADO`                                     |
| Unidade ou produto inexistente      | 404 `UNIDADE_NAO_ENCONTRADA` / `PRODUTO_NAO_ENCONTRADO` |
| Unidade fechada                     | 409 `UNIDADE_FECHADA`                                   |
| Produto fora do cardápio da unidade | 409 `PRODUTO_INDISPONIVEL`                              |
| Saldo menor que a quantidade        | 409 `ESTOQUE_INSUFICIENTE`                              |

Em todos esses casos, nada é registrado.

### Consulta de pedidos

Todas as consultas exigem login, e cada perfil vê um conjunto de pedidos:

- O cliente vê só os próprios pedidos, de qualquer unidade.
- ATENDENTE, COZINHA e GERENTE veem os pedidos da própria unidade.
- O ADMIN vê os pedidos da rede toda.

Os pedidos feitos no `TOTEM` sem login são consultados pela equipe da unidade.

| Rota                | O que devolve                                                                                                                                              |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /pedidos`      | Lista paginada, do mais recente para o mais antigo, com filtros opcionais `unidadeId`, `canalPedido` e `status` (ex.: `GET /pedidos?canalPedido=TOTEM`)    |
| `GET /pedidos/{id}` | O pedido com o histórico de status (`historicoStatus`), da criação ao status atual                                                                         |
| `GET /pedidos/fila` | A fila da cozinha: pedidos em `PAGAMENTO_APROVADO` e `EM_PREPARO`, do mais antigo para o mais novo, só com itens e quantidades. Não é acessível ao cliente |

Sem `unidadeId`, a listagem e a fila mostram a própria unidade para a equipe e a rede toda para o ADMIN. Um funcionário que filtra outra unidade, ou que consulta um pedido de outra unidade, recebe 403 `ACESSO_NEGADO`. O mesmo vale para o cliente que consulta o pedido de outra pessoa.

### Atualização de status

A equipe avança o pedido em `PATCH /pedidos/{id}/status`, um passo por vez, na ordem `PAGAMENTO_APROVADO` → `EM_PREPARO` → `PRONTO` → `ENTREGUE`:

```json
{ "status": "EM_PREPARO" }
```

| Status novo  | Quem muda                  |
| ------------ | -------------------------- |
| `EM_PREPARO` | COZINHA, GERENTE e ADMIN   |
| `PRONTO`     | COZINHA, GERENTE e ADMIN   |
| `ENTREGUE`   | ATENDENTE, GERENTE e ADMIN |

- A equipe altera só pedidos da própria unidade, e o ADMIN, de qualquer unidade.
- `PAGAMENTO_APROVADO` é definido pelo pagamento, e não por essa rota.
- Pular uma etapa, voltar ou repetir o status atual dá 409 `TRANSICAO_DE_STATUS_INVALIDA`.
- Um perfil sem permissão para o status pedido, ou um funcionário de outra unidade, recebe 403 `ACESSO_NEGADO`.
- Cada mudança entra no histórico de status do pedido e no log de auditoria, com o usuário que a fez.

### Cancelamento

O pedido é cancelado em `POST /pedidos/{id}/cancelamento`, com um motivo opcional (até 500 caracteres). Sem motivo, o corpo pode ser vazio:

```json
{ "motivo": "Cliente desistiu do pedido" }
```

| Momento                                      | Pedido com cliente                                        | Pedido sem cliente (`BALCAO` e `TOTEM` sem login)                     |
| -------------------------------------------- | --------------------------------------------------------- | --------------------------------------------------------------------- |
| Antes da aprovação (`AGUARDANDO_PAGAMENTO`)  | só o próprio cliente                                      | ATENDENTE e GERENTE da unidade e ADMIN; o do `TOTEM` também sem token |
| Depois da aprovação, até antes de `ENTREGUE` | o próprio cliente, ATENDENTE e GERENTE da unidade e ADMIN | ATENDENTE e GERENTE da unidade e ADMIN                                |

- A COZINHA não cancela pedidos, e a equipe cancela só pedidos da própria unidade (403 `ACESSO_NEGADO`). Sem token, fora do `TOTEM` sem cliente antes da aprovação, a resposta é 401 `LOGIN_OBRIGATORIO`.
- O pedido entregue ou já cancelado responde 409 `PEDIDO_NAO_CANCELAVEL`.
- Os itens voltam ao estoque da unidade, com uma movimentação `ESTORNO` ligada ao pedido.
- Se o pagamento foi aprovado, o estorno é pedido ao gateway, e o pagamento passa a `ESTORNADO`. O mock sempre aceita o estorno. Se o gateway não responder dentro de `PAGAMENTO_TIMEOUT_MS`, o cancelamento é recusado com 409 `ESTORNO_NAO_CONFIRMADO` e nada muda; repetir o cancelamento é seguro, porque o estorno usa a mesma chave de idempotência da cobrança.
- Uma tentativa de pagamento ainda `PENDENTE` (o gateway não respondeu, e a cobrança pode ter sido aprovada) também é estornada no cancelamento, pela mesma chave de idempotência, e passa a `ESTORNADO`. Se a aprovação chegar depois, ela é ignorada, porque a tentativa não está mais pendente.
- O pedido fica bloqueado durante o cancelamento. O cancelamento, a devolução ao estoque, o estorno, o histórico de status e o registro `PEDIDO_CANCELADO` na auditoria são gravados na mesma transação. A auditoria não guarda o motivo, que é texto livre e pode conter dados pessoais.

## Pagamentos

Depois de criar o pedido, solicite o pagamento em `POST /pagamentos`. O gateway de pagamentos é simulado (mock), e nenhuma cobrança real é feita:

```json
{
  "pedidoId": 1,
  "formaPagamento": "PIX"
}
```

`formaPagamento` aceita `PIX`, `CARTAO_CREDITO`, `CARTAO_DEBITO` ou `VOUCHER_PAT`. O mock alterna a resposta a cada cobrança, em ciclo, para toda a API: a primeira cobrança depois que a API sobe é aprovada, a segunda é recusada, a terceira fica sem resposta, e o ciclo recomeça.

| Resposta do mock | Pagamento                                                 | Pedido                                                                          |
| ---------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------- |
| aprovada         | `APROVADO`                                                | muda para `PAGAMENTO_APROVADO`                                                  |
| recusada         | `RECUSADO`                                                | continua em `AGUARDANDO_PAGAMENTO`, e uma nova solicitação abre outra tentativa |
| sem resposta     | `PENDENTE`, depois do tempo limite `PAGAMENTO_TIMEOUT_MS` | continua em `AGUARDANDO_PAGAMENTO`                                              |

Os três casos respondem 201, com o resultado em `status` e o payload do gateway em `respostaGateway`. Não há limite de tentativas: o pedido aguarda o pagamento até ser aprovado. A falta de resposta não conta como recusa: a próxima solicitação retoma a mesma tentativa, com a mesma chave de idempotência, e consulta a transação antes de cobrar de novo. No mock, a cobrança sem resposta foi aprovada e só a resposta se perdeu; por isso, a consulta devolve `APROVADO`, sem nova cobrança e sem avançar o ciclo. O mock guarda as transações e a posição do ciclo em memória e as perde quando a API reinicia.

O pedido com cliente só é pago pelo próprio cliente. O de `BALCAO` é pago pelo ATENDENTE ou GERENTE da unidade, ou pelo ADMIN. O de `TOTEM` sem cliente é pago por eles ou sem token. Um pedido que já foi pago ou foi cancelado responde 409 `PEDIDO_NAO_AGUARDA_PAGAMENTO`.

## Auditoria

As ações sensíveis ficam registradas na tabela `log_auditoria`: a criação de pedido (`PEDIDO_CRIADO`), a entrada ou saída manual de estoque (`ESTOQUE_MOVIMENTADO`) a mudança de status do pedido, pelo pagamento aprovado ou pela equipe (`STATUS_PEDIDO_ALTERADO`), e o cancelamento do pedido (`PEDIDO_CANCELADO`). Cada registro guarda o usuário que fez a requisição (vazio no totem sem login), a data e hora, o `X-Request-Id` da requisição e um resumo da ação, sem dados pessoais. O registro é gravado na mesma transação da ação: se ela falha, nada é registrado.

O log aceita apenas inclusão: uma trigger no banco recusa `UPDATE`, `DELETE` e `TRUNCATE`. O ADMIN consulta o log em `GET /auditoria`, paginado, com filtros opcionais `acao`, `entidade`, `entidadeId` e `usuarioId`.

## Testes

```bash
npm test           # testes unitários
npm run test:e2e   # testes e2e (precisam do banco no ar: docker compose up -d banco)
```

Os testes e2e não dependem do seed: cada arquivo cria pela API os dados de que precisa e os apaga ao terminar.

### Coleção Postman

A coleção `docs/postman/raizes-do-nordeste.postman_collection.json` tem as requisições e os testes de cada recurso. Importe o arquivo no Postman e ajuste a variável `baseUrl` da coleção (padrão `http://localhost:3000`). Rode a coleção inteira, na ordem, com o seed aplicado: a pasta `auth` faz login com os usuários do seed e guarda os tokens usados pelas demais pastas, e a pasta `cardapio` confere o cardápio do seed na unidade Boa Viagem.

Para rodar pela linha de comando, com a API no ar:

```bash
npx newman run docs/postman/raizes-do-nordeste.postman_collection.json --env-var baseUrl=http://localhost:3000
```

A coleção pode ser executada mais de uma vez, mas os registros que ela cria (cliente, funcionário, unidade, categoria e produto com "Coleção" ou "Casa Forte" no nome, além das movimentações de estoque, dos pedidos e dos pagamentos desse produto, e os registros de auditoria dessas ações) ficam no banco. Para voltar ao estado do seed, zere o banco e aplique de novo as migrations e o seed:

```bash
docker compose down -v && docker compose up -d banco
npm run prisma:deploy && npm run prisma:seed
```
