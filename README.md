# TaskFlow

Aplicação fullstack de gerenciamento de tarefas no estilo Kanban. Permite criar, organizar e acompanhar tarefas em um quadro com colunas de status, histórico de movimentações, dashboard de métricas e notificações por email via fila assíncrona.

---

## Pré-requisitos

- [nvm](https://github.com/nvm-sh/nvm)
- Node.js `lts/krypton` (v24) — gerenciado via `.nvmrc`
- npm 10+

---

## Instalação

```bash
git clone <url-do-repositorio>
cd taskflow

nvm install     # instala a versão do .nvmrc
nvm use

npm install     # instala dependências de todos os workspaces
```

---

## Como rodar o frontend

```bash
cd apps/frontend
npm run dev
```

Acesse: [http://localhost:3000](http://localhost:3000)

---

## Estrutura do projeto

```
taskflow/
│
├── apps/
│   └── frontend/          # Next.js (App Router)
│
├── .editorconfig
├── .gitignore
├── .nvmrc
├── .prettierrc
├── .prettierignore
├── package.json
└── README.md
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

---
