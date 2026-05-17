# TaskFlow Backend (NestJS)

Backend API for TaskFlow, implemented as a NestJS modular monolith with Prisma, PostgreSQL, JWT cookie auth, Swagger docs, throttling, Kanban tasks, dashboard metrics, tags.

## Environment Variables

The backend validates required env vars at startup and fails fast if they are missing or invalid.

```env
DATABASE_URL="postgresql://user:password@localhost:5432/taskflow"
JWT_SECRET="your-secret"
JWT_EXPIRES_IN="7d"
FRONTEND_ORIGIN="http://localhost:3000"
```

## Install

From this folder:

```bash
npm install
```

## Run

```bash
# development
npm run start:dev

# production build + run
npm run build
npm run start:prod
```

Default API base URL: `http://localhost:3001/api`

## Swagger / OpenAPI

Swagger UI is available at:

`http://localhost:3001/api/docs`

The API uses cookie JWT auth. In Swagger, authenticate with the `token` cookie scheme.

## Endpoint Summary

### Auth

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `POST /api/auth/logout`

### Tasks (all protected)

- `GET /api/tasks`
- `POST /api/tasks`
- `PATCH /api/tasks/:id`
- `PATCH /api/tasks/:id/status`
- `DELETE /api/tasks/:id`
- `GET /api/tasks/:id/history`
- `POST /api/tasks/:id/attachments`
- `GET /api/tasks/:id/attachments`
- `GET /api/tasks/:id/attachments/:attachmentId/download`
- `DELETE /api/tasks/:id/attachments/:attachmentId`

Tasks support tags on create/update (`tags: string[]`) and list filtering by `tag`.

### Users (protected)

- `GET /api/users?search=&page=&limit=`

### Dashboard (protected)

- `GET /api/dashboard/metrics?from=&to=`

Single endpoint by design for low latency and consistent snapshots. If metrics grow significantly, consider splitting into separate endpoints.

### Health

- `GET /api/health`

## Tests

```bash
# unit tests
npm run test

# e2e tests
npm run test:e2e
```

## Quality Gate

Before considering the backend done, run:

```bash
npm run lint
npm run test
npm run test:e2e
```
