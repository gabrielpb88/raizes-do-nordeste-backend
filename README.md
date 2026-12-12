# Raízes do Nordeste: back-end

API do sistema de gerenciamento multicanal da rede de lanchonetes Raízes do Nordeste, feita em NestJS com PostgreSQL como entrega final do trabalho da disciplina Projeto Muldisciplinar - Trilha Backend.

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

## Testes

```bash
npm test           # testes unitários
npm run test:e2e   # testes e2e (precisam do banco no ar: docker compose up -d banco)
```

### Coleção Postman

A coleção `docs/postman/raizes-do-nordeste.postman_collection.json` tem as requisições e os testes de cada recurso. Importe o arquivo no Postman e ajuste a variável `baseUrl` da coleção (padrão `http://localhost:3000`).

Para rodar pela linha de comando, com a API no ar:

```bash
npx newman run docs/postman/raizes-do-nordeste.postman_collection.json --env-var baseUrl=http://localhost:3000
```
