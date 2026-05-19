# TaskFlow

Sistema fullstack de gerenciamento de tarefas com quadro Kanban, autenticação, dashboard analítico e notificações assíncronas por email.

**Stack Principal:** Next.js · React · NestJS · PostgreSQL · Redis · BullMQ · Docker

---

## O que o App Faz

- **Autenticação** — Login/registro com JWT, rotas protegidas, validação de formulários
- **Quadro Kanban** — 4 colunas (TODO, IN_PROGRESS, IN_REVIEW, DONE), drag-and-drop, atualizações otimistas
- **Detalhes da Tarefa** — Editar título, descrição, responsável, prioridade, prazo, tags, ver histórico, fazer upload de anexos
- **Dashboard** — Cards por status, tarefas por responsável, tarefas atrasadas, fluxo de conclusão, filtros por período
- **Notificações por Email** — Notificações assíncronas via BullMQ (atribuição de tarefas, mudanças de status, lembretes de prazo)
- **Modelo de Compartilhamento** — Você vê tarefas que criou E tarefas atribuídas a você |

---

## Pré-requisitos

- **NVM** (recomendado) ou **Node.js v24 (LTS)**
- **npm 10+**
- **Docker** e **Docker Compose**

Este repositório inclui `.nvmrc` com `lts/krypton` para facilitar setup de versão do Node.

> Se sua instalação de NVM não suportar o alias `lts/krypton`, instale manualmente uma versão **Node 24 LTS**.

> Docker Desktop (Windows/macOS) já inclui Docker e Docker Compose. Usuários Linux podem instalar Docker Engine diretamente e Docker Compose separadamente, ou usar Docker Desktop para Linux.

---

## Início Rápido

```bash
# 1. Clone o repositório
git clone <url-do-repositorio>
cd taskflow

# 2. (Opcional, recomendado) Selecione a versão de Node do projeto
nvm install
nvm use

# 3. Instale as dependências
npm install

# 4. Configure as variáveis de ambiente
cp .env.example .env

# Windows (PowerShell):
# Copy-Item .env.example .env

# Windows (CMD):
# copy .env.example .env

# 5. Certifique-se de que o Docker Desktop está rodando

# 6. Inicie tudo
npm run dev
```

Acesse:

- **Frontend:** http://localhost:3000
- **Backend API:** http://localhost:3001/api
- **Documentação da API:** http://localhost:3001/api/docs

O `npm run dev` faz:

1. Inicia Postgres + Redis + Worker (Docker)
2. Aguarda o banco de dados ficar pronto
3. Executa as migrations
4. Inicia frontend e backend localmente

---

## Como Executar

### Modo 1: Híbrido - Docker/Local

Para testar o app rapidamente.

```bash
npm run dev
```

- **Docker:** Postgres, Redis, Worker
- **Local:** Frontend, Backend

### Modo 2: Tudo Local

Melhor para debugar backend e worker fora do Docker.

```bash
# Terminal 1: Inicia banco de dados + Redis
docker compose up -d postgres redis

# Terminal 2 (na raiz): aguarda DB e aplica migrations
npm run wait-for-postgres
npm run migrate

# Terminal 3: Inicia backend
cd apps/backend
npm run start:dev

# Terminal 4: Inicia frontend
cd apps/frontend
npm run dev

# Terminal 5: Inicia worker
cd apps/worker
npm run start
```

### Comandos Docker

```bash
npm run services:up      # Inicia todos os containers
npm run services:stop    # Para (mantém dados)
npm run services:down    # Para e remove (mantém volumes)
```

---

## Variáveis de Ambiente

Copie `.env.example` para `.env`. Aqui está o que você precisa configurar:

```env
# Database
POSTGRES_USER=taskflow
POSTGRES_PASSWORD=taskflow
POSTGRES_DB=taskflow
DATABASE_URL="postgresql://taskflow:taskflow@localhost:5432/taskflow"

# Backend
NODE_ENV=development
PORT=3001
JWT_SECRET="change-this-to-a-long-random-secret"  # MUDAR EM PRODUÇÃO
JWT_EXPIRES_IN="7d"
FRONTEND_ORIGIN="http://localhost:3000"

# Frontend
NEXT_PUBLIC_API_URL="/api"  # Usa proxy para evitar CORS
BACKEND_URL="http://localhost:3001/api"  # URL alvo do proxy interno do Next.js

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# Email (use Ethereal para desenvolvimento -> https://ethereal.email)
SMTP_HOST=smtp.ethereal.email
SMTP_PORT=587
SMTP_USER=<obtenha de ethereal.email>
SMTP_PASS=<obtenha de ethereal.email>
SMTP_FROM="TaskFlow <no-reply@taskflow.dev>"
```

**Para produção:** Use um gerenciador de secrets para `JWT_SECRET`, `DATABASE_URL` e credenciais SMTP.

**Importante:** `JWT_SECRET` deve ter pelo menos 16 caracteres.

---

## Notificações por Email (Como Funcionam)

### O que Dispara Emails

| Ação                 | Quando o Email é Enviado                          | Debounce? |
| -------------------- | ------------------------------------------------- | --------- |
| **Tarefa atribuída** | Imediatamente quando alguém te atribui uma tarefa | Não       |
| **Status alterado**  | Agrupados em janelas de 5 minutos                 | Sim\*     |
| **Prazo próximo**    | Cron roda às 9h e 15h em dias úteis               | Sim\*\*   |

\*Se o status mudar 5 vezes em 5 minutos, apenas 1 email é enviado com o status final.

\*\*Cada tarefa envia no máximo 1 lembrete de prazo por dia.

### Regras

- Você não recebe emails de ações que você mesmo faz
- Tarefas sem responsável não enviam notificações
- Tarefas concluídas são ignoradas pelo cron de prazo
- Emails têm 3 tentativas com backoff exponencial (2s → 4s → 8s)
- Falhas no envio de email não bloqueiam operações de tarefa

### Testando Emails Localmente

Como testar o envio de email:

#### Opção 1: Ethereal Email (Recomendado)

SMTP fake gratuito que captura emails sem enviar de verdade:

1. Acesse https://ethereal.email e crie uma conta
2. Adicione as credenciais no `.env`:

```env
SMTP_HOST=smtp.ethereal.email
SMTP_PORT=587
SMTP_USER=<seu-usuario-ethereal>
SMTP_PASS=<sua-senha-ethereal>
SMTP_FROM="TaskFlow <no-reply@taskflow.dev>"
```

3. Confira os emails capturados em https://ethereal.email/messages

O worker loga uma URL de preview para cada email:

```
[MailerService] Email preview (Ethereal): https://ethereal.email/message/abc123
```

#### Opção 2: Mailtrap

Serviço profissional que captura emails em uma inbox fake. Oferece plano gratuito:

1. Crie conta em https://mailtrap.io
2. Copie as credenciais SMTP da inbox de teste
3. Configure no `.env`:

```env
SMTP_HOST=sandbox.smtp.mailtrap.io
SMTP_PORT=2525
SMTP_USER=<seu-usuario-mailtrap>
SMTP_PASS=<sua-senha-mailtrap>
SMTP_FROM="TaskFlow <no-reply@taskflow.dev>"
```

4. Visualize emails no painel do Mailtrap

#### Opção 3: Gmail (Para Testes com Emails Reais)

Para enviar emails reais durante testes:

1. Ative a verificação em 2 etapas na sua conta Google
2. Gere uma senha de app em https://myaccount.google.com/apppasswords
3. Configure no `.env`:

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=<seu-email@gmail.com>
SMTP_PASS=<sua-senha-de-app>
SMTP_FROM="TaskFlow <seu-email@gmail.com>"
```

**⚠️ Atenção:** Gmail tem limite de 500 emails/dia para contas gratuitas. Use apenas para testes pontuais.

---

**Visualizar logs do worker em tempo real:**

```bash
# Se rodando via Docker
docker compose logs -f worker

# Se rodando localmente (cheque o terminal onde iniciou o worker)
```

---

## Arquitetura

### Estrutura de Pastas

```
taskflow/
├── apps/
│   ├── frontend/    # Next.js (porta 3000)
│   ├── backend/     # NestJS REST API (porta 3001)
│   └── worker/      # Processador BullMQ (Docker)
├── scripts/         # Scripts auxiliares (wait-for-postgres.js, wait-for-redis.js)
├── docker-compose.yml
├── .env.example
└── package.json     # npm workspaces
```

### Fluxo de Dados

```
Frontend → Backend → Fila Redis → Worker → Email Enviado
   │          │
   │          └─→ PostgreSQL (tarefas, usuários, histórico)
   │
   └─→ TanStack Query (cache + atualizações otimistas)
```

---

## Modelo de Colaboração

Você vê tarefas que **criou** OU tarefas **atribuídas a você**.

- Se você cria uma tarefa e atribui ao Bob, Bob consegue ver no quadro dele
- Bob pode atualizar a tarefa, mudar status, adicionar anexos, etc.
- Apenas o criador original pode deletar uma tarefa

### Por que essa Abordagem?

Essa foi a melhor opção considerando o tempo disponível para construir o app. Resolve o problema central de colaboração.

**O que seria o ideal:** Implementar quadros compartilháveis (workspaces) onde times colaboram em um quadro compartilhado. Isso inclui:

- Sistema de gerenciamento de quadros
- Modelo de permissões (dono/admin/membro)
- UI para compartilhar quadros
- Controle de acesso mais complexo

---

## Testes

### Rodar da Raiz (Todos os Workspaces)

```bash
# Testes unitários em todos os workspaces
npm run test --workspaces --if-present

# Testes E2E do backend
npm run test:e2e --workspace=apps/backend

# Testes com cobertura
npm run test:cov --workspaces --if-present
```

### Rodar por Workspace

```bash
# Backend (unit + e2e)
cd apps/backend
npm test              # Testes unitários
npm run test:e2e      # Testes E2E (auth, tasks, dashboard)
npm run test:cov      # Relatório de cobertura

# Worker (unit)
cd apps/worker
npm test
```

Cobertura atual: **~85%** nos serviços críticos (auth, tasks, notifications).

---

## Stack Técnica

### Frontend

- **Next.js 16** (App Router) — SSR/CSR híbrido
- **React 19** — Server + Client Components
- **TypeScript** — Type safety em todo lugar
- **TailwindCSS** — Estilização utility-first
- **shadcn/ui** — Componentes acessíveis (Radix UI)
- **TanStack Query** — Gerenciamento de estado servidor
- **React Hook Form + Zod** — Validação de formulários
- **dnd-kit** — Drag-and-drop acessível
- **Recharts** — Gráficos do dashboard

### Backend

- **NestJS** — Framework modular e testável
- **Prisma 7** — ORM type-safe
- **PostgreSQL 16** — Banco de dados relacional
- **Passport + JWT** — Autenticação stateless
- **BullMQ + Redis** — Fila de jobs assíncrona
- **Nodemailer** — Envio de emails
- **class-validator** — Validação de DTOs

---

## Estratégia de Renderização do Frontend

Este projeto usa uma **arquitetura híbrida SSR + CSR** para balancear performance inicial e interatividade.

### Como Funciona

Por padrão, todas as páginas são **Server Components** (renderizados no servidor). Componentes interativos marcados com `"use client"` são **Client Components** que hidratam no navegador.

| Página / Recurso   | Estratégia              | Razão                                                                   |
| ------------------ | ----------------------- | ----------------------------------------------------------------------- |
| **Login/Registro** | SSR shell → CSR forms   | Páginas públicas simples com formulários interativos                    |
| **Dashboard**      | SSR shell → CSR metrics | Shell renderizado no servidor, métricas/gráficos interativos no cliente |
| **Quadro Kanban**  | SSR shell → CSR board   | Shell no servidor, drag-and-drop totalmente no cliente para UX fluida   |

### Por que essa Abordagem?

**Kanban (CSR-heavy):**

- Drag-and-drop requer estado local complexo
- Atualizações otimistas para UX instantânea
- Interações são muito frequentes para SSR completo
- SEO não é relevante para páginas autenticadas

**Dashboard (SSR shell + CSR):**

- Shell SSR garante fast first paint
- Métricas hidratam rapidamente com TanStack Query
- Gráficos e filtros são interativos após hidratação

**Formulários de Auth (SSR + CSR):**

- Estrutura renderizada no servidor
- Validação e submit interativos no cliente
- React Hook Form + Zod para validação type-safe

Essa estratégia oferece:

- Fast initial page load (SSR)
- Interatividade instantânea após hidratação (CSR)
- SEO quando necessário (páginas públicas)
- Developer experience otimizado (separação clara)

---

## Por que essas Escolhas?

### httpOnly cookies em vez de localStorage?

**Segurança.** Ataques XSS não conseguem roubar cookies httpOnly. O proxy do Next.js lê cookies nativamente.

### Processo worker separado?

**Isolamento.** Falhas no envio de email não derrubam a API. Worker pode escalar independentemente.

### Atualizações otimistas no Kanban?

**UX.** Drag-and-drop precisa parecer instantâneo. TanStack Query atualiza localmente e reverte se a API falhar.

### Cron apenas às 9h e 15h?

**Eficiência.** Reduz de 24 queries/dia para 10 queries/semana. Usuários só precisam de lembretes no horário comercial.

### Monorepo?

**Compartilhamento de código.** Frontend e backend compartilham tipos TypeScript + DX.

### Tarefas compartilhadas em vez de workspaces compartilhados?

**Restrições de tempo.** Compartilhamento simples de tarefas.

---

## Trade-offs

| Decisão                | Benefício                  | Custo                                  |
| ---------------------- | -------------------------- | -------------------------------------- |
| httpOnly cookie        | Proteção XSS               | Precisa de `credentials: true`         |
| Worker separado        | Isolamento, escalabilidade | Mais um serviço Docker                 |
| Atualizações otimistas | UX instantâneo             | Lógica de rollback no erro             |
| Monorepo               | DX unificado               | Curva de aprendizado do npm workspaces |
| Debounce de email      | Menos spam                 | Até 5min de atraso                     |
| Tarefas compartilhadas | Rápido de construir        | Sem permissões granulares              |

---

## Próximos Passos

Melhorias que poderiam ser implementadas:

- Testes E2E com Playwright para fluxos críticos e regressão visual
- Refresh tokens, 2FA e OAuth (Google/GitHub) para autenticação
- Templates de email responsivos com MJML ou React Email
- Workspaces compartilhados com roles (Owner/Admin/Member/Viewer)
- Sistema de comentários com @mentions e Markdown
- Observabilidade com Sentry/DataDog e métricas de performance
- CI/CD com GitHub Actions, deploy preview e rollback automático
