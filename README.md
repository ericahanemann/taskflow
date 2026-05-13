# TaskFlow

Aplicação fullstack de gerenciamento de tarefas no estilo Kanban. Permite criar, organizar e acompanhar tarefas em um quadro com colunas de status, com histórico de movimentações, dashboard de métricas e notificações por email via fila assíncrona.

---

## Pré-requisitos

### Para rodar com Docker

- [Docker](https://docs.docker.com/get-docker/) 24+
- [Docker Compose](https://docs.docker.com/compose/) v2+

### Para rodar localmente

- [nvm](https://github.com/nvm-sh/nvm)
- Node.js `lts/krypton` (v24) — gerenciado via `.nvmrc`
- npm 10+

---

## Como executar com Docker

Clone o repositório e suba todos os serviços com um único comando:

```bash
git clone <url-do-repositorio>
cd taskflow
docker compose up
```

Os serviços sobem nas seguintes portas:

| Serviço    | Porta |
| ---------- | ----- |
| Frontend   | 3000  |
| Backend    | 3001  |
| Worker     | —     |
| PostgreSQL | 5432  |
| Redis      | 6379  |

Acesse: [http://localhost:3000](http://localhost:3000)

> Copie o `.env.example` de cada app para `.env` antes de subir:
>
> ```bash
> cp apps/backend/.env.example apps/backend/.env
> cp apps/worker/.env.example apps/worker/.env
> ```

---

## Como executar localmente

### 1. Instalar a versão correta do Node

```bash
nvm install
nvm use
```

### 2. Instalar dependências

```bash
npm install
```

### 3. Subir os serviços de infraestrutura

Postgres e Redis precisam estar rodando. A forma mais prática é via Docker:

```bash
docker compose up postgres redis
```

### 4. Configurar variáveis de ambiente

```bash
cp apps/backend/.env.example apps/backend/.env
cp apps/worker/.env.example apps/worker/.env
```

Edite os arquivos `.env` conforme necessário.

### 5. Rodar as migrations do banco

```bash
cd apps/backend
npx prisma migrate dev
```

### 6. Iniciar os apps

Em terminais separados:

```bash
# Frontend
cd apps/frontend
npm run dev

# Backend
cd apps/backend
npm run start:dev

# Worker
cd apps/worker
npm run start:dev
```

---

## Estrutura do projeto

```
taskflow/
│
├── apps/
│   ├── frontend/          # Next.js (App Router)
│   ├── backend/           # NestJS (API REST)
│   └── worker/            # Consumidor BullMQ (emails)
│
├── docker-compose.yml
├── .nvmrc
├── .editorconfig
├── .gitignore
└── package.json
```

---

## Variáveis de ambiente

### `apps/backend/.env`

```env
DATABASE_URL=postgresql://user:password@localhost:5432/taskflow
REDIS_URL=redis://localhost:6379
JWT_SECRET=your-secret-here
JWT_EXPIRES_IN=7d
PORT=3001
```

### `apps/worker/.env`

```env
REDIS_URL=redis://localhost:6379
SMTP_HOST=localhost
SMTP_PORT=1025
SMTP_FROM=noreply@taskflow.dev
```

---

## Decisões técnicas e trade-offs

### Monolito modular no backend

NestJS organizado em módulos de domínio (`auth`, `tasks`, `dashboard`, `queue`). Microserviços adicionariam complexidade operacional sem benefício real para o escopo do projeto.

### Worker como processo separado

O consumidor BullMQ roda isolado do backend. Falha no processamento de email não afeta a API. Trade-off: mais um serviço no Docker Compose.

### JWT em httpOnly cookie

Token armazenado em cookie httpOnly — não acessível via JavaScript, eliminando o vetor de XSS para roubo de sessão. O Middleware do Next.js lê cookies nativamente. Trade-off mínimo: requer `credentials: true` no CORS.

### TanStack Query no frontend

Gerencia todo estado de servidor (cache, loading, error, revalidação, optimistic updates). Substituir por Zustand ou Context seria reimplementar o que a biblioteca já entrega. Estado de UI local permanece em `useState`.

### Emails sempre assíncronos

A API nunca aguarda o envio de email para responder. O job vai para a fila BullMQ e o worker processa com retry automático. Falha de SMTP fica completamente isolada da experiência do usuário.

### Prisma em vez de TypeORM

Queries type-safe, migrations explícitas e sem comportamentos implícitos (lazy loading, entity state). Trade-off: Prisma Client precisa ser gerado após mudanças no schema.

### O que foi descartado

| Descartado            | Motivo                                                  |
| --------------------- | ------------------------------------------------------- |
| WebSocket / SSE       | Polling resolve sem complexidade de conexão persistente |
| CQRS / Event Sourcing | `TaskHistory` entrega auditoria sem a overhead          |
| GraphQL               | REST é adequado para o formato de dados do projeto      |
| Kubernetes            | Docker Compose é suficiente e reproduzível              |
| Refresh tokens        | Fora do escopo sem perda de demonstração técnica        |

---

## Melhorias futuras

- Refresh token com rotação
- Notificações em tempo real via SSE
- Cache do dashboard no Redis
- Testes E2E com Playwright
- Pipeline de CD com deploy automatizado
