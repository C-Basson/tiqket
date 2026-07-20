# Ticket System — Stack & Alignment Handover

**Purpose:** reference for building a ticket/support system aligned to the Echo platform.
**Last updated:** 2026-06-30

---

## Technology Stack

| Layer | Technologies |
|-------|--------------|
| **Backend** | Node.js 18+, Express 4.18, Sequelize 6, PostgreSQL, Redis, Socket.IO |
| **Frontend** | React 18.2, TypeScript 5, Vite 5, Tailwind CSS, Axios |
| **Integration** | AMQP (RabbitMQ), Redis pub/sub, Navic ALPR API; mapping via Leaflet and the Google Maps JS API |
| **Mobile** | React Native 0.81, Expo SDK 54, React 19.1 |
| **Patrol** (vehicle ANPR) | Kotlin, TensorFlow Lite, ExoPlayer (PIQ Nano) |
| **Deployment** | PM2, NGINX, Ubuntu Server |

Tenant isolation is enforced with PostgreSQL **Row-Level Security (RLS)** — every query is
scoped by `client_id` at the database layer.

---

## Repository layout

Multi-component monorepo; each module is independent with its own `package.json` and `.nvmrc`.
**Never run `npm install` at the repository root.**

| Directory | Stack | Purpose |
|-----------|-------|---------|
| `backend/` | Express, Sequelize, PostgreSQL | REST API + Socket.IO |
| `frontend/` | React 18, TypeScript, Vite 5, Tailwind | SPA |
| `native/` | Expo SDK 54, React Native 0.81 | Mobile app |
| `patrol/` | Kotlin, TFLite, ExoPlayer | Vehicle-mounted ANPR |
| `integration/` | AMQP, Redis | ALPR feed consumer |

---

## Alignment notes for a ticket-system build

- **Auth** — JWT bearer tokens. Route guards: `protect` (authenticated) and `authorize(level)`
  (role-level gate). Seven role levels: 50 SYS_ROOT → 100 admins → 200 queue manager →
  300 team leader → 400 tracer → 450 patrol → 500 EDC. Lower number = more access.
- **Multi-tenancy** — every query is tenant-scoped by `client_id`; RLS enforces it at the DB.
  Any ticket tables must carry tenant scope and respect the same isolation.
- **Realtime** — Redis pub/sub → Socket.IO → web/mobile, room-targeted (by account, user, role,
  client, team, queue). Reuse this for live ticket updates rather than polling.
- **Transactional email** — Postmark via `backend/services/emailService.js` and
  `emailWorkflowService.js` (always fire-and-forget; never `await` from a request handler).
  Use for ticket notifications.
- **API docs** — REST, described in `backend/openapi.yaml` (OpenAPI 3.0.3). Serve Swagger UI
  locally with `cd backend && node swagger-server.js`.
- **DB writes with audit context** — wrap mutations in `withAuditContext(sequelize, userId, fn)`
  (`backend/utils/sqlSessionContext.js`) so the RLS session context + audit trail are set.

## If the ticket system lives inside Echo

The cleanest alignment:

1. **Backend** — an Express route module under `backend/routes/`, Sequelize models under
   `backend/models/`, and a PostgreSQL migration in `backend/sql/migrations/` (applied in order,
   never `sequelize.sync({ force: true })` in production). Reuse the JWT/role middleware.
2. **Frontend** — a React page under `frontend/src/components/`, calling the API via the shared
   `frontend/src/services/api.ts` (`api.post()` returns `response.data` directly).
3. **Realtime** — emit ticket events over the existing Socket.IO + Redis plumbing.

## Local dev commands

```bash
# Backend
cd backend && npm ci && npm run dev

# Frontend
cd frontend && npm ci && npm run dev
```

See each component's `README.md` for full build/deploy detail.
