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

Variáveis obrigatórias do backend:

```env
DATABASE_URL="postgresql://your_user:your_password@localhost:5432/taskflow"
JWT_SECRET="your-secret-here"
JWT_EXPIRES_IN="7d"
FRONTEND_ORIGIN="http://localhost:3000"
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
| Swagger  | http://localhost:3001/api/docs   |
| Health   | http://localhost:3001/api/health |

---

## Gerenciamento do Docker

```bash
npm run services:up     # sobe Postgres em background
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
├── layout.tsx                  # layout raiz (server component)
├── page.tsx                    # redireciona para /board
├── globals.css
├── (auth)/
│   ├── layout.tsx              # layout público (login/cadastro)
│   ├── login/page.tsx
│   └── register/page.tsx
└── (protected)/
    ├── layout.tsx              # guard client-side com AuthProvider
    └── board/page.tsx
proxy.ts                        # proteção de rota no edge (Next.js 16+)
components/
├── providers.tsx               # QueryClientProvider + AuthProvider + Toaster
└── ui/                         # componentes shadcn/ui
hooks/
└── use-auth.ts                 # hooks de query/mutation da autenticação
modules/
└── auth/
    ├── auth-provider.tsx
    ├── auth.schemas.ts
    └── auth.service.ts
lib/
├── api.ts
├── query-client.ts
└── utils.ts
```

### Backend (`apps/backend/src/`)

```
prisma/
├── prisma.service.ts   # wrapper NestJS do PrismaClient
└── prisma.module.ts    # módulo global — PrismaService injetável em qualquer lugar
common/
└── decorators/
    └── current-user.decorator.ts  # extrai req.user em rotas protegidas
modules/
├── auth/
│   ├── auth.controller.ts         # POST /register, /login, GET /me, POST /logout
│   ├── auth.module.ts
│   ├── auth.service.ts            # validateUser, login, register
│   ├── auth.service.spec.ts
│   ├── dto/
│   │   ├── register.dto.ts
│   │   └── login.dto.ts
│   ├── guards/
│   │   ├── local-auth.guard.ts
│   │   └── jwt-auth.guard.ts
│   └── strategies/
│       ├── local.strategy.ts      # passport-local — email/password
│       └── jwt.strategy.ts        # passport-jwt — httpOnly cookie
├── notifications/
│   ├── notification-queue.service.ts  # producer BullMQ (task events)
│   └── notifications.module.ts
├── tasks/
│   ├── tasks.controller.ts         # CRUD + status/history de tasks
│   ├── tasks.service.ts
│   └── dto/
└── dashboard/
    ├── dashboard.controller.ts     # GET /dashboard/metrics
    ├── dashboard.service.ts
    └── dto/
└── users/
    ├── users.module.ts
    ├── users.service.ts
    ├── users.service.spec.ts
    └── dto/
        └── create-user.dto.ts
app.module.ts           # módulo raiz
app.controller.ts       # GET /api/health
main.ts                 # bootstrap, CORS, ValidationPipe, cookie-parser
```

### Auth endpoints

| Method | Path               | Guard          | Description                                            |
| ------ | ------------------ | -------------- | ------------------------------------------------------ |
| POST   | /api/auth/register | —              | Create account + auto login (set httpOnly JWT cookie). |
| POST   | /api/auth/login    | LocalAuthGuard | Validate credentials, set httpOnly JWT cookie.         |
| GET    | /api/auth/me       | JwtAuthGuard   | Return current authenticated user.                     |
| POST   | /api/auth/logout   | JwtAuthGuard   | Clear the token cookie.                                |

### Tasks endpoints (JwtAuthGuard)

| Method | Path                   |
| ------ | ---------------------- |
| GET    | /api/tasks             |
| POST   | /api/tasks             |
| PATCH  | /api/tasks/:id         |
| PATCH  | /api/tasks/:id/status  |
| DELETE | /api/tasks/:id         |
| GET    | /api/tasks/:id/history |

### Dashboard endpoint (JwtAuthGuard)

| Method | Path                             |
| ------ | -------------------------------- |
| GET    | /api/dashboard/metrics?from=&to= |

### Autenticação no frontend

- O app usa `proxy.ts` (convenção nova do Next.js 16) para redirecionar:
  - sem cookie `token` para `/login`
  - com cookie `token` em `/login` e `/register` para `/board`
- A validação final da sessão é sempre no backend (`GET /api/auth/me`).
- O estado do usuário fica no cache do TanStack Query (`ME_QUERY_KEY = ['me']`).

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
