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

## Instalação

```bash
npm install
npm run prisma:generate   # gera o Prisma Client (necessário após instalar)
```

Depois, siga os passos na ordem: suba o banco, aplique as migrations e o seed e só então suba a API.

## 1. Banco de dados com Docker

```bash
docker compose up -d banco      # sobe o PostgreSQL
docker compose ps               # aguarde o status "healthy"
docker compose stop banco       # para o banco, mantendo os dados
docker compose down             # remove os containers, mantendo os dados
docker compose down -v          # remove os containers e apaga os dados (zera o banco)
```

Os dados ficam no volume `dados_banco` e continuam existindo entre reinícios.

## 2. Migrations e seed

Com o banco no ar, aplique as migrations e o seed a partir da sua máquina, antes de subir a API. Os comandos usam a `DATABASE_URL` do `.env`, que aponta para a porta do banco exposta pelo Docker:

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

## 3. Executando a API

Com o banco preparado, suba a API localmente:

```bash
npm run start:dev
```

Ou em container, usando o mesmo banco:

```bash
docker compose up -d --build
```

Para verificar se a API está no ar, acesse `GET http://localhost:<PORT>/health`.

A documentação da API (Swagger) fica em `http://localhost:<PORT>/docs`, e o contrato OpenAPI em JSON em `/docs-json`.

## Modelo de dados

O diagrama entidade-relacionamento (DER) do banco está em [`docs/der.png`](docs/der.png), na notação pé de galinha, com as tabelas, as chaves e as cardinalidades. Ele corresponde ao `prisma/schema.prisma` e às migrations em `prisma/migrations/`, que criam também as restrições (CHECKs, chaves únicas e as triggers do log de auditoria).

![Diagrama entidade-relacionamento](docs/der.png)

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
- ATENDENTE e GERENTE registram pedidos no `BALCAO` da própria unidade, e o ADMIN no de qualquer unidade. O pedido fica sem cliente, a não ser que o cliente informe o CPF da conta de fidelidade (`cpfCliente`, ver [Fidelidade](#fidelidade)).
- O pedido pode resgatar pontos de fidelidade (`pontosResgatados`), com desconto de R$ 0,10 por ponto.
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
| Antes da aprovação (`AGUARDANDO_PAGAMENTO`)  | só o próprio cliente (no `BALCAO`, também a equipe)       | ATENDENTE e GERENTE da unidade e ADMIN; o do `TOTEM` também sem token |
| Depois da aprovação, até antes de `ENTREGUE` | o próprio cliente, ATENDENTE e GERENTE da unidade e ADMIN | ATENDENTE e GERENTE da unidade e ADMIN                                |

O pedido do `BALCAO` identificado pelo CPF tem cliente, mas é feito no caixa; por isso, a equipe da unidade também o cancela antes da aprovação.

- A COZINHA não cancela pedidos, e a equipe cancela só pedidos da própria unidade (403 `ACESSO_NEGADO`). Sem token, fora do `TOTEM` sem cliente antes da aprovação, a resposta é 401 `LOGIN_OBRIGATORIO`.
- O pedido entregue ou já cancelado responde 409 `PEDIDO_NAO_CANCELAVEL`.
- Os itens voltam ao estoque da unidade, com uma movimentação `ESTORNO` ligada ao pedido.
- Se o pagamento foi aprovado, o estorno é pedido ao gateway, e o pagamento passa a `ESTORNADO`. O mock sempre aceita o estorno. Se o gateway não responder dentro de `PAGAMENTO_TIMEOUT_MS`, o cancelamento é recusado com 409 `ESTORNO_NAO_CONFIRMADO` e nada muda; repetir o cancelamento é seguro, porque o estorno usa a mesma chave de idempotência da cobrança.
- Uma tentativa de pagamento ainda `PENDENTE` (o gateway não respondeu, e a cobrança pode ter sido aprovada) também é estornada no cancelamento, pela mesma chave de idempotência, e passa a `ESTORNADO`. Se a aprovação chegar depois, ela é ignorada, porque a tentativa não está mais pendente.
- Os pontos de fidelidade do pedido são estornados: os resgatados voltam ao saldo, e os creditados pela aprovação são retirados. Se o saldo não cobre os pontos creditados (o cliente já os gastou), o cancelamento é recusado com 409 `PONTOS_INSUFICIENTES` e nada muda.
- O pedido fica bloqueado durante o cancelamento. O cancelamento, a devolução ao estoque, o estorno do pagamento e dos pontos, o histórico de status e o registro `PEDIDO_CANCELADO` na auditoria são gravados na mesma transação. A auditoria não guarda o motivo, que é texto livre e pode conter dados pessoais.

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

O pedido com cliente só é pago pelo próprio cliente. O de `BALCAO`, com ou sem cliente, é pago pelo ATENDENTE ou GERENTE da unidade, ou pelo ADMIN. O de `TOTEM` sem cliente é pago por eles ou sem token. Um pedido que já foi pago ou foi cancelado responde 409 `PEDIDO_NAO_AGUARDA_PAGAMENTO`.

Na aprovação, o cliente do pedido com conta de fidelidade recebe os pontos do valor pago. O pedido cujo total fica zerado pelo resgate de pontos é aprovado na criação, sem cobrança, e não aceita `POST /pagamentos` (409 `PEDIDO_NAO_AGUARDA_PAGAMENTO`).

## Fidelidade

O cliente adere ao programa em `POST /fidelidade/adesao`, com o CPF e o aceite. A adesão cria a conta de fidelidade e registra o consentimento `FIDELIDADE`, com a data, na mesma transação. O CPF só é coletado aqui e nunca é usado no login:

```json
{
  "cpf": "529.982.247-25",
  "aceiteFidelidade": true
}
```

| Rota                         | Quem                       | O que faz                                                                                                                               |
| ---------------------------- | -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /fidelidade/adesao`    | CLIENTE                    | Adesão (201). Sem o aceite, 422; adesão ativa, 409 `ADESAO_JA_REALIZADA`; CPF de outra conta, 409 `CPF_JA_CADASTRADO`                   |
| `GET /fidelidade`            | CLIENTE                    | Saldo da própria conta (`saldoPontos` e `saldoEmReais`), com o CPF mascarado (`***.982.247-**`) e a situação (`ativa`)                  |
| `GET /fidelidade/movimentos` | CLIENTE                    | Histórico paginado de créditos, resgates e estornos, do mais recente para o mais antigo                                                 |
| `POST /fidelidade/revogacao` | CLIENTE                    | Revoga o consentimento `FIDELIDADE` (200, com `finalidade`, `concedidoEm` e `revogadoEm`). Já revogado, 409 `CONSENTIMENTO_JA_REVOGADO` |
| `POST /fidelidade/consulta`  | ATENDENTE, GERENTE e ADMIN | Saldo do cliente pelo CPF, no caixa (200). O CPF vai no corpo, e não na URL, para não ficar em logs de acesso                           |

O cliente sem conta recebe 404 `CONTA_FIDELIDADE_NAO_ENCONTRADA` nas consultas. Cada consulta pelo CPF fica no log de auditoria (`CONTA_FIDELIDADE_CONSULTADA`), com quem consultou e o id do titular, sem o CPF.

Regras de pontos:

- Crédito: 1 ponto por real pago, arredondado para baixo, só depois da aprovação do pagamento e só para quem tem consentimento ativo. Pedido sem cliente não acumula pontos.
- Resgate: `pontosResgatados` em `POST /pedidos`, R$ 0,10 por ponto. O resgate não pode passar do saldo (409 `PONTOS_INSUFICIENTES`) nem do subtotal do pedido (422 `RESGATE_MAIOR_QUE_O_TOTAL`, com o máximo de pontos na mensagem). Os pontos são baixados na mesma transação que cria o pedido, e o resgate fica no log de auditoria (`PONTOS_RESGATADOS`).
- O resgate exige login. Nos canais do cliente, os pontos são da conta do cliente logado. No `BALCAO`, o atendente informa o CPF do cliente (`cpfCliente`); o pedido fica com esse cliente, que acumula os pontos do pagamento. Resgate no `BALCAO` sem CPF, ou CPF fora do `BALCAO`, dá 422 `CPF_CLIENTE_INVALIDO_NO_PEDIDO`; CPF sem conta de fidelidade ativa dá 404 `CONTA_FIDELIDADE_NAO_ENCONTRADA`.
- Cancelamento: os pontos do pedido são estornados (ver [Cancelamento](#cancelamento)).

```json
{
  "unidadeId": 1,
  "canalPedido": "BALCAO",
  "cpfCliente": "529.982.247-25",
  "pontosResgatados": 10,
  "itens": [{ "produtoId": 1, "quantidade": 1 }]
}
```

### Revogação do consentimento

O cliente pode revogar o consentimento a qualquer momento em `POST /fidelidade/revogacao`, sem corpo. O registro do consentimento não é apagado: ele recebe a data da revogação (`revogado_em`) e continua como prova do que foi consentido. A revogação fica no log de auditoria (`CONSENTIMENTO_REVOGADO`).

Depois da revogação, a conta fica congelada:

- O saldo é guardado, e `GET /fidelidade` mostra a conta com `ativa: false`. O histórico continua disponível.
- Pagamentos aprovados não creditam pontos, o resgate dá 404 `CONTA_FIDELIDADE_NAO_ENCONTRADA`, e a conta não é encontrada pelo CPF no caixa.
- O cancelamento de um pedido feito antes da revogação ainda estorna os pontos desse pedido.
- Uma nova adesão em `POST /fidelidade/adesao`, com o mesmo CPF, registra um novo consentimento e reativa a conta com o saldo guardado. Com outro CPF, a resposta é 409 `CPF_DIFERENTE_DA_CONTA`.

Para apagar o CPF e os demais dados pessoais, o cliente pede a exclusão dos dados (ver [Exclusão de dados pessoais](#exclusão-de-dados-pessoais)).

## Dados pessoais (LGPD)

### Consulta dos dados pelo titular

Qualquer usuário logado consulta os dados que o sistema guarda sobre ele em `GET /usuarios/me/dados` (direito de acesso, RF13). A resposta traz:

- `usuario`: o cadastro (nome, e-mail ou matrícula, perfil, unidade, situação e data do cadastro), nunca a senha;
- `fidelidade`: a conta de fidelidade com o CPF completo, o saldo e a situação (`ativa`), ou `null` para quem não aderiu;
- `consentimentos`: todos os consentimentos, inclusive os revogados, com `concedidoEm` e `revogadoEm`;
- `pedidos` e `movimentosPontos`: um resumo, com o total e as datas do primeiro e do último registro. As listas completas ficam em `GET /pedidos` e `GET /fidelidade/movimentos`.

Cada consulta fica no log de auditoria (`DADOS_PESSOAIS_CONSULTADOS`), sem os dados devolvidos. Sem token, a resposta é 401.

### Finalidade, base legal e retenção

O sistema coleta só o necessário para cada finalidade (minimização). Não há telefone, endereço nem data de nascimento; o CPF só é pedido na adesão à fidelidade, nunca é usado no login nem vai em URLs, e aparece mascarado em `GET /fidelidade`.

| Dado                                                   | Finalidade                                                          | Base legal (LGPD, art. 7º)                                                         | Retenção                                                                                                                    |
| ------------------------------------------------------ | ------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Nome e e-mail do cliente                               | Cadastro, login e identificação nos pedidos                         | Execução de contrato (V)                                                           | Enquanto a conta existir. Na exclusão, o nome é substituído e o e-mail é apagado                                            |
| Senha                                                  | Autenticação; guardada só como hash argon2id                        | Execução de contrato (V)                                                           | Enquanto a conta existir. Na exclusão, é trocada por um hash aleatório                                                      |
| Nome, matrícula e unidade do funcionário               | Login e limite de acesso à própria unidade                          | Execução de contrato (V), pelo vínculo de trabalho                                 | Enquanto houver vínculo. O funcionário desligado é desativado, e o registro fica para o histórico de pedidos e da auditoria |
| CPF                                                    | Identificar o cliente no programa de fidelidade, inclusive no caixa | Consentimento (I), registrado na adesão                                            | Enquanto a conta existir. A revogação congela a conta e guarda o CPF para uma reativação; a exclusão apaga o CPF            |
| Saldo e movimentos de pontos                           | Crédito, resgate e estorno de pontos                                | Consentimento (I)                                                                  | Na exclusão, o saldo é descartado; os movimentos ficam, ligados a um usuário sem dados pessoais                             |
| Consentimentos (finalidade e datas)                    | Prova do consentimento e da revogação                               | Cumprimento de obrigação legal (II): o controlador prova o consentimento (art. 8º) | Nunca apagados: a revogação preenche `revogado_em`                                                                          |
| Pedidos, itens, pagamentos e histórico de status       | Venda, pagamento, entrega e cancelamento                            | Execução de contrato (V) e cumprimento de obrigação legal (II), fiscal             | Mantidos como histórico de vendas. Depois da exclusão, ficam ligados a um usuário sem dados pessoais (RN14)                 |
| Log de auditoria (usuário, ação, data, `X-Request-Id`) | Segurança e registro das operações de tratamento (art. 37)          | Legítimo interesse (IX) e cumprimento de obrigação legal (II)                      | Permanente, só inclusão. Guarda ids e resumos, sem nome, e-mail ou CPF                                                      |

### Exclusão de dados pessoais

O cliente pede a exclusão dos próprios dados em `POST /usuarios/me/exclusao`, confirmando a senha. A resposta é 204, e os dados pessoais são anonimizados, sem apagar o histórico de pedidos (RN14):

```json
{ "senha": "Cuscuz@2026" }
```

- O nome passa a `Cliente anonimizado`, o e-mail é apagado e a senha é trocada por uma aleatória. O usuário fica inativo e recebe a data da anonimização (`anonimizado_em`). O login e o token atual deixam de funcionar, e o e-mail fica livre para um novo cadastro.
- O CPF da conta de fidelidade é apagado, o saldo de pontos é descartado (movimento `ANONIMIZACAO`) e os consentimentos ativos são revogados.
- Pedidos, pagamentos, movimentos de pontos e o histórico de status ficam, ligados a um usuário sem dados pessoais.
- A exclusão fica no log de auditoria (`CLIENTE_ANONIMIZADO`), com a quantidade de consentimentos revogados e de pontos descartados.

| Situação                                                              | Resposta                    |
| --------------------------------------------------------------------- | --------------------------- |
| Perfil diferente de CLIENTE                                           | 403 `FORBIDDEN`             |
| Senha ausente                                                         | 422 `VALIDATION_ERROR`      |
| Senha errada                                                          | 422 `SENHA_ATUAL_INCORRETA` |
| Pedido do cliente em andamento (de `AGUARDANDO_PAGAMENTO` a `PRONTO`) | 409 `PEDIDOS_EM_ANDAMENTO`  |

Com um pedido em andamento, o cliente aguarda a entrega ou cancela o pedido antes de pedir a exclusão, para que nenhum pedido fique sem quem possa pagar, cancelar ou retirar.

## Relatórios de vendas

O ADMIN consulta as vendas consolidadas da rede (RF14) em três rotas:

| Rota                              | O que traz                                                                                           |
| --------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `GET /relatorios/vendas/unidades` | Por unidade: pedidos, `subtotal`, `desconto` (resgate de pontos) e `totalVendido` (o total pago)     |
| `GET /relatorios/vendas/canais`   | Os mesmos valores por canal de venda                                                                 |
| `GET /relatorios/vendas/produtos` | Por produto: `quantidade` vendida e `receita` (preço do momento da venda, sem o desconto dos pontos) |

- Conta como venda o pedido com pagamento aprovado (`PAGAMENTO_APROVADO`, `EM_PREPARO`, `PRONTO` ou `ENTREGUE`), pela data de criação. Pedidos cancelados ou aguardando pagamento ficam de fora.
- O período vai em `de` e `ate` (AAAA-MM-DD, inclusive, no horário de Brasília). Sem eles, vale do dia 1 do mês atual até hoje. Data inválida dá 422 `VALIDATION_ERROR`; `de` depois de `ate`, 422 `PERIODO_INVALIDO`.
- Os filtros opcionais `unidadeId` e `canalPedido` valem nas três rotas, por exemplo, os produtos mais vendidos no `TOTEM` de uma unidade. Unidade inexistente dá 404 `UNIDADE_NAO_ENCONTRADA`.
- A resposta traz o `periodo` usado, os `itens` (do maior para o menor) e os `totais`. Outros perfis recebem 403.

## Auditoria

As ações sensíveis ficam registradas na tabela `log_auditoria`: a criação de pedido (`PEDIDO_CRIADO`), a entrada ou saída manual de estoque (`ESTOQUE_MOVIMENTADO`), a mudança de status do pedido, pelo pagamento aprovado ou pela equipe (`STATUS_PEDIDO_ALTERADO`), o cancelamento do pedido (`PEDIDO_CANCELADO`), o resgate de pontos (`PONTOS_RESGATADOS`), a consulta da conta de fidelidade de um cliente pelo CPF (`CONTA_FIDELIDADE_CONSULTADA`), a revogação do consentimento (`CONSENTIMENTO_REVOGADO`), a exclusão dos dados pessoais do cliente (`CLIENTE_ANONIMIZADO`) e a consulta dos dados pessoais pelo titular (`DADOS_PESSOAIS_CONSULTADOS`). Cada registro guarda o usuário que fez a requisição (vazio no totem sem login), a data e hora, o `X-Request-Id` da requisição e um resumo da ação, sem dados pessoais. O registro é gravado na mesma transação da ação: se ela falha, nada é registrado.

O log aceita apenas inclusão: uma trigger no banco recusa `UPDATE`, `DELETE` e `TRUNCATE`. O ADMIN consulta o log em `GET /auditoria`, paginado, com filtros opcionais `acao`, `entidade`, `entidadeId` e `usuarioId`.

## Testes

```bash
npm test           # testes unitários
npm run test:e2e   # testes e2e (precisam do banco no ar: docker compose up -d banco)
```

Os testes e2e não dependem do seed: cada arquivo cria pela API os dados de que precisa e os apaga ao terminar.

### Plano de testes

O plano de testes está em [`docs/plano-de-testes.md`](docs/plano-de-testes.md). São 26 cenários, T01 a T26 (14 positivos e 12 negativos), e cada um traz endpoint, pré-condição, entrada, saída esperada e a requisição correspondente na coleção. Eles cobrem login, 401, 403, validação (422), pedido criado (201), produto inexistente (404), estoque insuficiente (409), pagamento aprovado e recusado e o registro de auditoria.

Os cenários estão na pasta `plano-de-testes`, a primeira da coleção Postman, com o ID no início do nome de cada requisição. A pasta é independente: com o seed aplicado e a API no ar, ela pode ser executada sozinha, quantas vezes for preciso, porque prepara os próprios dados:

```bash
npx newman run docs/postman/raizes-do-nordeste.postman_collection.json --folder plano-de-testes --env-var baseUrl=http://localhost:3000
```

### Coleção Postman

A coleção `docs/postman/raizes-do-nordeste.postman_collection.json` tem as requisições e os testes de cada recurso. Importe o arquivo no Postman e ajuste a variável `baseUrl` da coleção (padrão `http://localhost:3000`). Além da pasta `plano-de-testes`, que é independente, rode a coleção inteira, na ordem, com o seed aplicado: a pasta `auth` faz login com os usuários do seed e guarda os tokens usados pelas demais pastas, e a pasta `cardapio` confere o cardápio do seed na unidade Boa Viagem.

Para rodar pela linha de comando, com a API no ar:

```bash
npx newman run docs/postman/raizes-do-nordeste.postman_collection.json --env-var baseUrl=http://localhost:3000
```

A coleção pode ser executada mais de uma vez, mas os registros que ela cria (cliente, funcionário, unidade, categoria e produto com "Coleção", "Plano de Testes" ou "Casa Forte" no nome, além das movimentações de estoque, dos pedidos e dos pagamentos desse produto, da conta de fidelidade, dos consentimentos e dos pontos dos clientes cadastrados, que terminam anonimizados, e os registros de auditoria dessas ações) ficam no banco. Para voltar ao estado do seed, zere o banco e aplique de novo as migrations e o seed:

```bash
docker compose down -v && docker compose up -d banco
npm run prisma:deploy && npm run prisma:seed
```
