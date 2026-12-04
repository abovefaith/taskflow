# TaskFlow

[![CI](https://github.com/abovefaith/taskflow/actions/workflows/ci.yml/badge.svg)](https://github.com/abovefaith/taskflow/actions/workflows/ci.yml)
![Angular 21](https://img.shields.io/badge/Angular-21-dd0031)
![Node 24](https://img.shields.io/badge/Node.js-24-339933)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-336791)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6)

A full-stack task manager: an **Angular 21** single-page app on a **Node.js + Express 5 REST API**, backed by **PostgreSQL**. It has accounts, per-user data and server-side search, filtering and pagination. It ships as one container that can run on Cloud Run, Fly.io or any Docker host.

![TaskFlow dashboard](docs/screenshots/dashboard-light.png)

<details>
<summary>Dark mode and sign-in screen</summary>

![Dark mode](docs/screenshots/dashboard-dark.png)
![Sign in](docs/screenshots/login.png)

</details>

## Features

- **Accounts.** Register, sign in and sign out. Sessions are kept in an `httpOnly` cookie, so no token is ever stored where JavaScript can read it.
- **Tasks.** Create, edit, complete and delete tasks. Each task has a priority, a due date and notes. Overdue tasks are highlighted.
- **Search, filter, sort and paginate.** All of this runs in SQL on the server, so it stays fast as the data grows.
- **Live stats.** Total, in progress, overdue and completion rate, computed by one aggregate SQL query.
- **Optimistic UI.** Changes show up instantly and roll back if the server rejects them. Responses that arrive out of order are discarded.
- **Accessible and responsive.** Semantic HTML, ARIA labels, keyboard focus styles, a mobile layout and automatic dark mode.

## Tech stack

| Layer        | Choices                                                                                                                       |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| **Frontend** | Angular 21 (standalone components, signals, zoneless change detection, lazy routes, typed reactive forms)                     |
| **Backend**  | Node.js 24, Express 5, TypeScript (strict), Zod validation, `jose` JWT, bcrypt, Helmet, rate limiting, Pino                   |
| **Database** | PostgreSQL 17 through Drizzle ORM with versioned SQL migrations. PGlite (Postgres compiled to WASM) for local dev and tests   |
| **Testing**  | Vitest + Supertest API integration tests against a real Postgres engine. Angular unit tests with `HttpTestingController`      |
| **Delivery** | Multi-stage Dockerfile (non-root), docker-compose, GitHub Actions CI (tests on PGlite and PostgreSQL 17, then a Docker build) |

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    UI[Angular SPA<br/>signals store]
  end
  subgraph Container["Single container (Cloud Run / Docker)"]
    direction TB
    MW[Express 5<br/>helmet · pino · rate limit]
    AUTH[Auth module<br/>bcrypt · JWT cookie]
    TASKS[Tasks module<br/>Zod · service · SQL]
    STATIC[Static Angular build]
  end
  DB[(PostgreSQL)]

  UI -- "/api/* (JSON, httpOnly cookie)" --> MW
  UI -- "/*" --> STATIC
  MW --> AUTH & TASKS
  AUTH & TASKS -- Drizzle ORM --> DB
```

The API serves the compiled Angular app from the same origin. That removes the need for CORS and lets the session cookie use `SameSite=Lax`, which protects against CSRF.

```
taskflow/
├── client/                 Angular 21 SPA
│   └── src/app/
│       ├── core/           auth service, guards, interceptor, API client, signal store
│       ├── components/     stats bar, filters, add-task form, task list
│       ├── pages/          tasks, login, register (lazy-loaded)
│       ├── directives/     overdue/done highlighting
│       └── pipes/
├── server/                 Express 5 REST API
│   ├── src/
│   │   ├── modules/auth/   routes → service → DB, Zod schemas
│   │   ├── modules/tasks/  routes → service → DB, Zod schemas
│   │   ├── middleware/     auth guard, central error handler
│   │   ├── db/             Drizzle schema + driver-agnostic connection
│   │   └── app.ts          app factory (no I/O, so it is easy to test)
│   ├── drizzle/            generated SQL migrations
│   └── test/               integration tests
├── Dockerfile
├── docker-compose.yml
└── .github/workflows/ci.yml
```

## Getting started

**Requirements:** Node.js 22 or newer. No database install is needed for local development.

```bash
git clone https://github.com/abovefaith/taskflow.git
cd taskflow
npm install
npm run dev
```

Open http://localhost:4200. `npm run dev` starts the API on `:3000` and the Angular dev server on `:4200`, which proxies `/api` to the API. With no `DATABASE_URL` set, the API runs an embedded Postgres (PGlite) and stores its data in `server/.data/`.

### Run the production stack with Docker

```bash
docker compose up --build
```

Then open http://localhost:8080. This runs PostgreSQL 17 and the production container, which serves both the API and the Angular build.

### Scripts

| Command                         | What it does                                    |
| ------------------------------- | ----------------------------------------------- |
| `npm run dev`                   | API (watch mode) and Angular dev server         |
| `npm test`                      | All API and client tests                        |
| `npm run build`                 | Production builds of the client and the API     |
| `npm run typecheck`             | Strict type-check of the API                    |
| `npm run format:check`          | Prettier check (enforced in CI)                 |
| `npm run db:generate -w server` | Generate a migration after changing `schema.ts` |

## API

All endpoints are under `/api` and use JSON. Errors have a consistent shape:
`{ "error": { "code": "VALIDATION_ERROR", "message": "...", "details": [{ "path": "title", "message": "..." }] } }`

| Method   | Endpoint             | Description                                                                       |
| -------- | -------------------- | --------------------------------------------------------------------------------- |
| `POST`   | `/api/auth/register` | Create an account and start a session. `{ name, email, password }`                |
| `POST`   | `/api/auth/login`    | Start a session. Rate limited.                                                    |
| `POST`   | `/api/auth/logout`   | End the session.                                                                  |
| `GET`    | `/api/auth/me`       | `{ user }`, or `{ user: null }` when signed out                                   |
| `GET`    | `/api/tasks`         | List tasks. Query: `status`, `priority`, `q`, `sort`, `order`, `page`, `pageSize` |
| `POST`   | `/api/tasks`         | Create a task. `{ title, description?, status?, priority?, dueDate? }`            |
| `GET`    | `/api/tasks/stats`   | `{ total, todo, inProgress, done, overdue, completionRate }`                      |
| `GET`    | `/api/tasks/:id`     | Get one task                                                                      |
| `PATCH`  | `/api/tasks/:id`     | Partial update. Unknown fields are rejected.                                      |
| `DELETE` | `/api/tasks/:id`     | Delete a task                                                                     |
| `GET`    | `/api/health`        | Liveness and database check, for load balancers                                   |

```bash
# Example session with curl
curl -c jar -H 'Content-Type: application/json' \
  -d '{"name":"Ada","email":"ada@example.com","password":"analytical"}' localhost:3000/api/auth/register
curl -b jar -H 'Content-Type: application/json' \
  -d '{"title":"Ship v1","priority":"high","dueDate":"2026-12-31"}' localhost:3000/api/tasks
curl -b jar 'localhost:3000/api/tasks?sort=dueDate&order=asc&status=todo'
```

## Engineering decisions

- **Real database in tests, no mocks.** Every API test boots the app against a freshly migrated Postgres. Locally that is PGlite in memory, and CI also runs against PostgreSQL 17. This catches SQL, constraint and migration bugs that mocks would hide.
- **Users can't see each other's tasks.** Every query is scoped by `user_id`. Asking for another user's task returns `404`, never `403`, so IDs can't be probed. Tests cover this.
- **Authentication hardening.**
  - bcrypt with cost 12.
  - Passwords over 72 bytes are rejected instead of silently truncated.
  - Login takes the same time whether or not the account exists, and returns the same error, so emails can't be enumerated.
  - Emails are unique case-insensitively, using a database index rather than a check-then-insert that could race.
  - Credential endpoints are rate limited.
  - JWTs are pinned to an algorithm, issuer and audience.
- **Strict CSP.** Helmet's default Content-Security-Policy stays on. The Angular build turns off critical-CSS inlining, because inlining injects an inline `onload` handler that the CSP would block.
- **Validation at the edge.** Zod schemas parse every body, query string and path parameter. Bad input returns a structured `400` before reaching business logic, and malformed IDs never reach SQL.
- **Correct pagination.** Sorting always includes a unique tie-breaker (`id`), so pages never repeat or skip rows. Tasks without a due date sort last. Search escapes `%` and `_`.
- **Operability.**
  - Structured JSON logs with Cloud Logging `severity`; cookies and passwords are redacted.
  - Graceful shutdown on `SIGTERM`.
  - A health endpoint that checks the database.
  - Configuration from environment variables, validated at startup, so a bad deploy fails fast.
- **Frontend state.** A small signal-based store. The server is the source of truth, edits are optimistic with rollback, and stale responses are ignored, so fast typing in search never shows old results.

## Deploying to Google Cloud Run

The image listens on `$PORT` (8080 by default) and shuts down gracefully when Cloud Run stops it.

```bash
# One-time: create a Cloud SQL for PostgreSQL instance (or use Neon, Supabase, etc.)
gcloud run deploy taskflow \
  --source . \
  --region us-central1 \
  --allow-unauthenticated \
  --set-env-vars "DATABASE_URL=postgres://USER:PASSWORD@HOST:5432/taskflow" \
  --set-secrets "JWT_SECRET=taskflow-jwt-secret:latest"
```

Migrations run automatically at startup. For multi-instance rollouts, run `npm run db:migrate -w server` as a separate release step instead.

## Roadmap

- Drag-and-drop Kanban view
- Shared projects and team members, with role-based access
- Email verification and password reset
- OpenAPI spec generated from the Zod schemas
- Playwright end-to-end tests in CI

## License

MIT
