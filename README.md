# Tiqket — IQ Suite Service Desk

Echo-aligned service desk with Audit Logs, Request Management, and SLA Management.

## Stack

| Layer | Technologies |
|---|---|
| Backend | Node.js 18, Express 4.18, Sequelize 6, PostgreSQL, Redis, Socket.IO |
| Frontend | React 18.2, TypeScript 5, Vite 5, Tailwind CSS, Axios |
| Auth | JWT bearer tokens, 7-level role system (aligned to Echo) |
| Realtime | Redis pub/sub → Socket.IO |

## Setup

```bash
# 1. Copy env files
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
# Edit backend/.env — set DATABASE_URL, REDIS_URL, JWT_SECRET

# 2. Run database migrations
psql $DATABASE_URL -f backend/sql/migrations/001_create_tiqket_schema.sql
# Optional — Row-Level Security (requires superuser):
# psql $DATABASE_URL -f backend/sql/migrations/002_rls_policies.sql

# 3. Seed demo data
node backend/scripts/seed.js

# 4. Start both services
npm run dev
# Frontend: http://localhost:5173
# Backend API: http://localhost:4000/api
```

## Demo credentials (after seed)

| Email | Password | Role |
|---|---|---|
| admin@tiqket.dev  | Admin123! | Admin (level 100) |
| agent@tiqket.dev  | Agent123! | Team Leader (level 300) |
| agent2@tiqket.dev | Agent123! | Team Leader (level 300) |
| user@tiqket.dev   | User123!  | EDC (level 500) |

## Echo alignment

- JWT auth matches Echo's `protect` / `authorize(level)` pattern
- All tables prefixed `tiqket_` for safe co-location in Echo's shared PostgreSQL DB
- `withAuditContext(userId, clientId, fn)` — sets PostgreSQL session vars for RLS + audit trail  
- Every model carries `client_id` for full multi-tenancy
- Socket.IO rooms: `client:{clientId}`, `user:{userId}` — same topology as Echo
- Email: Postmark fire-and-forget stubs in `backend/src/services/emailService.js` — set `POSTMARK_API_KEY` to activate
- When merging into Echo: drop `backend/routes/` contents into Echo's `backend/routes/`, models into `backend/models/`, and `frontend/src/` pages/components into Echo's frontend

## Dev commands

```bash
npm run dev            # start both backend (4000) + frontend (5173)
npm run dev:backend    # backend only
npm run dev:frontend   # frontend only
npm run build          # build frontend for production
npm run migrate        # apply SQL migrations (requires DATABASE_URL in env)
npm run seed           # re-seed demo data
```
