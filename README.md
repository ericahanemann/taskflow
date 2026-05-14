# TaskFlow

Aplicação fullstack de gerenciamento de tarefas no estilo Kanban. Permite criar, organizar e acompanhar tarefas em um quadro com colunas de status, histórico de movimentações, dashboard de métricas e notificações por email via fila assíncrona.

---

## Pré-requisitos

- [nvm](https://github.com/nvm-sh/nvm)
- Node.js `lts/krypton` (v24) — gerenciado via `.nvmrc`
- npm 10+
- [Docker](https://docs.docker.com/get-docker/) + Docker Compose

---

## Instalação

```bash
git clone <url-do-repositorio>
cd taskflow

nvm install     # instala a versão do .nvmrc
nvm use

npm install     # instala dependências de todos os workspaces
```

Crie o arquivo `.env` na raiz do projeto copiando o `.env.example`:

```bash
cp .env.example .env
```

---

## Como rodar

Um único comando a partir da raiz inicia tudo — Docker, banco, migrations e ambos os servidores:

```bash
npm run dev
```

O que ele faz, em ordem:

1. Sobe os serviços Docker (`docker compose up -d`)
2. Aguarda o Postgres ficar saudável
3. Aplica migrations pendentes (`prisma migrate deploy`)
4. Inicia frontend e backend em paralelo com logs rotulados

| Serviço  | URL                              |
| -------- | -------------------------------- |
| Frontend | http://localhost:3000            |
| Backend  | http://localhost:3001/api        |
| Health   | http://localhost:3001/api/health |

---

## Gerenciamento do Docker

```bash
npm run services:up     # sobe os containers em background
npm run services:stop   # pausa os containers (dados preservados)
npm run services:down   # remove os containers (dados preservados nos volumes)
```

---

## Estrutura do projeto

```
taskflow/
│
├── apps/
│   ├── frontend/          # Next.js (App Router) — porta 3000
│   └── backend/           # NestJS — porta 3001
│
├── scripts/
│   └── wait-for-postgres.js   # polling de healthcheck do Postgres
│
├── docker-compose.yml
├── .env.example
├── .editorconfig
├── .gitignore
├── .nvmrc
├── .prettierrc
├── .prettierignore
└── package.json
```

### Frontend (`apps/frontend/src/`)

```
app/
├── layout.tsx      # dark class no html, suppressHydrationWarning no body
├── page.tsx        # página inicial
└── globals.css
components/
└── ui/             # componentes shadcn/ui
lib/
└── utils.ts
```

### Backend (`apps/backend/src/`)

```
prisma/
├── prisma.service.ts   # wrapper NestJS do PrismaClient
└── prisma.module.ts    # módulo global — PrismaService injetável em qualquer lugar
app.module.ts           # módulo raiz
app.controller.ts       # GET /api/health
main.ts                 # bootstrap, CORS, ValidationPipe, cookie-parser
```

---

## Linting e formatação

Prettier configurado na raiz — cobre todos os apps:

```bash
npm run lint:prettier:check   # verifica formatação
npm run lint:prettier:fix     # corrige formatação

npm run lint:eslint:check     # roda o lint de cada app (via workspaces)
```

Cada app gerencia seu próprio ESLint adequado ao framework.

---

## Decisões técnicas e trade-offs

### Monorepo com npm workspaces

`apps/*` são workspaces independentes. `npm install` na raiz instala e deduplica as dependências de todos. Cada app tem seu próprio `package.json`.

### Dark mode default

Dark mode ativo via classe `dark` no `<html>`.

### ESLint por app

Cada app tem suas regras específicas (`eslint-config-next` no frontend). A raiz só orquestra com `npm run lint --workspaces --if-present`.

### Prisma 7 com driver adapter

A conexão para o CLI fica em `prisma.config.ts`. O `PrismaClient` em runtime usa `@prisma/adapter-pg` (adapter oficial para `pg`) em vez de um binário Rust embutido.

---
