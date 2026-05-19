# TaskFlow

Sistema fullstack de gerenciamento de tarefas estilo Kanban com autenticação, dashboard analítico e notificações por email via worker assíncrono.

**Stack:** Next.js · React · NestJS · PostgreSQL · Redis · BullMQ · Docker

---

## Funcionalidades

- Autenticação JWT — Login/registro, rotas protegidas, validação de formulários, hash bcrypt
- Quadro Kanban — 4 colunas (TODO, IN_PROGRESS, IN_REVIEW, DONE), drag-and-drop com dnd-kit, atualização otimista
- Modal de Edição — Título, descrição, responsável, prioridade, data de entrega, tags, histórico de mudanças, upload de anexos
- Dashboard Analítico — Cards por status, tarefas por responsável, tarefas atrasadas, fluxo de conclusão, filtro por período
- Fila de Email — Notificações assíncronas via BullMQ (atribuição, mudança de status, prazo próximo)

---

## Quick Start

```bash
# Clone e instale
git clone <url-do-repositorio>
cd taskflow

# Configure Node.js v24
nvm use          # Linux/macOS com .nvmrc
# OU
nvm use 24       # Windows

npm install

# Configure ambiente
cp .env.example .env

# IMPORTANTE: Certifique-se de que Docker Desktop está rodando!
# Windows: Abra Docker Desktop e aguarde ele iniciar completamente

# Rode tudo
npm run dev
```

Acesse:

- Frontend: http://localhost:3000
- Backend API: http://localhost:3001/api
- API Docs: http://localhost:3001/api/docs

O que `npm run dev` faz:

1. Sobe Postgres + Redis + Worker (Docker)
2. Aguarda banco ficar saudável
3. Aplica migrations
4. Inicia frontend e backend localmente

---

## Pré-requisitos

**Obrigatórios:**

- [Docker Desktop](https://docs.docker.com/get-docker/) (inclui Docker Compose)
- Node.js v24
- npm 10+

**Instalação do Node.js:**

### Linux/macOS

```bash
# Instale nvm
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash

# Instale Node.js v24
nvm install 24
nvm use 24
```

### Windows

```bash
# Instale nvm-windows
# Download: https://github.com/coreybutler/nvm-windows/releases

# Depois de instalar, abra um novo terminal e execute:
nvm install 24
nvm use 24
```

**Verificação:**

```bash
node --version   # Deve mostrar v24.x.x
npm --version    # Deve mostrar 10.x.x
docker --version # Deve mostrar 24.0+
```

---

## Como Executar

### Opção 1: Tudo Junto (Docker + Local)

Melhor para avaliar o projeto rapidamente.

```bash
npm run dev
```

O que roda onde:

- **Docker:** Postgres, Redis, Worker
- **Local:** Frontend, Backend

### Opção 2: Tudo Local (Debug)

Melhor para desenvolvimento e debugging do worker.

```bash
# Terminal 1: Infraestrutura
docker compose up -d postgres redis

# Terminal 2: Backend
cd apps/backend
npm run start:dev

# Terminal 3: Frontend
cd apps/frontend
npm run dev

# Terminal 4: Worker
cd apps/worker
npm run start:dev
```

### Comandos Docker

```bash
npm run services:up      # Sobe todos os containers
npm run services:stop    # Para sem remover dados
npm run services:down    # Remove containers (mantém volumes)
```

---

## Como Funcionam as Notificações por Email

### Gatilhos

| Ação                     | Comportamento                                                 | Debounce |
| ------------------------ | ------------------------------------------------------------- | -------- |
| **Atribuição de tarefa** | Email enviado imediatamente ao responsável                    | Não      |
| **Mudança de status**    | Email agrupado em janelas de 5 minutos                        | Sim\*    |
| **Prazo próximo**        | Cron às 9h e 15h em dias úteis (tarefas com prazo em até 24h) | Sim\*\*  |

\*Se o status mudar 5× em 5 minutos, apenas 1 email é enviado com o status final.

\*\*Cada tarefa gera no máximo 1 email por dia sobre prazo próximo.

### Regras

- Usuário não recebe email de ações que ele mesmo executou
- Tarefas sem responsável não geram notificações
- Tarefas concluídas são ignoradas pelo cron de prazo
- Emails têm 3 tentativas com backoff exponencial (2s → 4s → 8s)
- Falha no email não bloqueia a operação da tarefa

### SMTP em Desenvolvimento

Use [Ethereal Email](https://ethereal.email) (SMTP fake gratuito):

1. Gere credenciais em https://ethereal.email
2. Configure no `.env`:

```env
SMTP_HOST=smtp.ethereal.email
SMTP_PORT=587
SMTP_USER=<seu-usuario>
SMTP_PASS=<sua-senha>
SMTP_FROM="TaskFlow <no-reply@taskflow.dev>"
```

3. Emails aparecerão em https://ethereal.email/messages

O worker loga a URL de preview:

```
[MailerService] Email preview (Ethereal): https://ethereal.email/message/abc123
```

---

## Variáveis de Ambiente

Copie `.env.example` para `.env` e ajuste conforme necessário:

```env
# Postgres
POSTGRES_USER=taskflow
POSTGRES_PASSWORD=taskflow
POSTGRES_DB=taskflow
DATABASE_URL="postgresql://taskflow:taskflow@localhost:5432/taskflow"

# Backend
NODE_ENV=development
PORT=3001
JWT_SECRET="change-this-to-a-long-random-secret"  # Mude em produção
JWT_EXPIRES_IN="7d"
FRONTEND_ORIGIN="http://localhost:3000"

# Frontend
NEXT_PUBLIC_API_URL="/api"  # Proxy para evitar CORS

# Redis
REDIS_HOST=localhost  # Backend e worker local usam localhost
REDIS_PORT=6379       # Worker em Docker sobrescreve para "redis"

# SMTP (Ethereal para dev)
SMTP_HOST=smtp.ethereal.email
SMTP_PORT=587
SMTP_USER=<gere em ethereal.email>
SMTP_PASS=<gere em ethereal.email>
SMTP_FROM="TaskFlow <no-reply@taskflow.dev>"
```

Em produção, use secrets manager para `JWT_SECRET`, `DATABASE_URL` e credenciais SMTP.

---

## Arquitetura

### Estrutura do Monorepo

```
taskflow/
├── apps/
│   ├── frontend/    # Next.js App Router (porta 3000)
│   ├── backend/     # NestJS API REST (porta 3001)
│   └── worker/      # Processador BullMQ (Docker)
├── scripts/         # Utilitários (wait-for-postgres.js, wait-for-redis.js)
├── docker-compose.yml
├── .env.example
└── package.json     # Workspaces npm
```

### Fluxo de Dados

```
Frontend (Next.js)
   │
   ├─→ GET /api/auth/me       → Backend valida JWT
   ├─→ GET /api/tasks         → Backend retorna tasks
   ├─→ PATCH /api/tasks/:id   → Backend atualiza task
   │                             └─→ NotificationsService.enqueue()
   │                                   └─→ Redis (BullMQ)
   │                                         └─→ Worker processa
   │                                               └─→ Email enviado
   │
   └─→ GET /api/dashboard/metrics → Backend agrega dados
```

---

## Testes

```bash
# Backend (unitários + e2e)
cd apps/backend
npm test              # Unitários
npm run test:e2e      # E2E (auth, tasks, dashboard)
npm run test:cov      # Cobertura

# Worker (unitários)
cd apps/worker
npm test
```

Cobertura atual: **~85%** em serviços críticos (auth, tasks, notifications).

---

## Frontend Stack

- **Next.js 15** (App Router) — SSR/CSR híbrido
- **React 19** — Server e Client Components
- **TypeScript** — Type-safe em todo o código
- **TailwindCSS** — Estilização utility-first
- **shadcn/ui** — Componentes acessíveis (Radix UI)
- **TanStack Query** — Cache e estado servidor
- **React Hook Form + Zod** — Validação de formulários
- **dnd-kit** — Drag-and-drop acessível
- **Recharts** — Gráficos do dashboard

---

## Backend Stack

- **NestJS** — Framework modular e testável
- **Prisma 7** — ORM type-safe com migrations
- **PostgreSQL 16** — Banco relacional
- **Passport + JWT** — Autenticação stateless
- **BullMQ + Redis** — Fila assíncrona
- **Nodemailer** — Envio de emails
- **class-validator** — Validação de DTOs

---

## Decisões Técnicas

### Por que httpOnly cookie em vez de localStorage?

**Segurança.** XSS não consegue acessar cookies httpOnly. O `proxy.ts` do Next.js lê cookies nativamente sem JavaScript.

### Por que worker separado?

**Isolamento.** Falha no envio de email não derruba a API. Worker pode ser escalado independentemente (5 workers, 1 backend).

### Por que optimistic updates no Kanban?

**UX.** Drag-and-drop precisa ser instantâneo. TanStack Query atualiza cache localmente e reverte se a API falhar.

### Por que cron às 9h e 15h em vez de toda hora?

**Eficiência.** Reduz 24 queries/dia para 10 queries/semana. Usuários só precisam de avisos em horário comercial.

### Por que monorepo?

**DX.** Um `npm install`, um `npm run dev`, dependências compartilhadas deduplicadas. Código de frontend e backend em um lugar só.

### Trade-offs Considerados

| Decisão            | Benefício                  | Custo                                  |
| ------------------ | -------------------------- | -------------------------------------- |
| httpOnly cookie    | XSS protection             | Precisa de `credentials: true` no CORS |
| Worker separado    | Isolamento, escalabilidade | Mais um serviço Docker                 |
| Optimistic updates | UX instantâneo             | Lógica de rollback no erro             |
| Monorepo           | DX unificado               | Workspaces npm (curva de aprendizado)  |
| Debounce 5min      | Reduz spam                 | Email pode atrasar 5 minutos           |

---
