# Tiqket — Service Desk

ServiceNow-inspired service desk built to merge into the Echo monorepo. Three modules: **Request Management**, **SLA Management**, **Audit Logs**.

## Repo layout

```
tiqket/
├── backend/          Express 4 API
│   ├── src/
│   │   ├── config/       database.js, redis.js
│   │   ├── controllers/  audit, auth, dashboard, requests, sla
│   │   ├── middleware/   auth.js (protect + authorize), errorHandler.js, upload.js (multer, disk storage)
│   │   ├── models/       User, Request, SLAPolicy, Comment, AuditLog, Attachment (Sequelize)
│   │   ├── routes/       one file per resource + index.js
│   │   ├── services/     emailService, realtimeService, slaService
│   │   └── utils/        response.js, sqlSessionContext.js
│   ├── scripts/seed.js
│   ├── uploads/          local disk storage for request attachments (gitignored)
│   └── sql/migrations/   001_create_tiqket_schema.sql, 002_rls_policies.sql, 003_create_tiqket_attachments.sql
└── frontend/         React 18 + Vite + TypeScript
    └── src/
        ├── components/   layout/, requests/
        ├── contexts/     AuthContext.tsx
        ├── hooks/        useSocket.ts
        ├── lib/          constants.ts, sla.ts, utils.ts
        ├── pages/        Dashboard, Login, Requests, RequestDetail, NewRequest, SLA, SLAForm, Audit
        └── services/     api.ts (Axios)
```

## Dev commands

```bash
# Backend (port 4000)
cd backend && npm run dev        # nodemon watches src/

# Frontend (port 5174, pinned via strictPort in vite.config.ts)
cd frontend && npm run dev       # Vite HMR

# Seed demo data (clears + re-seeds CLIENT_ID rows only)
cd backend && node scripts/seed.js

# TypeScript check
cd frontend && npx tsc --noEmit
```

## Environment

**`backend/.env`** — copy from `_env` at repo root (not committed):
- `DATABASE_URL` — PostgreSQL on Echo dev VM at `172.16.0.1:5432` (WireGuard required)
- `REDIS_URL` — Redis optional; server starts fine without it (pub/sub disabled gracefully)
- `JWT_SECRET` — shared with Echo so tokens are interoperable
- `POSTMARK_API_KEY` — fire-and-forget email stubs; never `await` from a request handler
- `FRONTEND_URL` — must match the port Vite actually runs on (`5174`); used for both Express CORS and the Socket.IO CORS origin. If this drifts from the frontend's real port, the browser console shows a CORS preflight error on login.

**`frontend/.env`**: `VITE_API_URL=http://localhost:4000/api`

## Database

All tables prefixed `tiqket_` — safe to co-locate in Echo's `piq_dev_db`.

Run migrations manually (requires a PostgreSQL superuser):
```bash
psql $DATABASE_URL -f backend/sql/migrations/001_create_tiqket_schema.sql
psql $DATABASE_URL -f backend/sql/migrations/002_rls_policies.sql
psql $DATABASE_URL -f backend/sql/migrations/003_create_tiqket_attachments.sql
```

After migration, grant DML to the API user:
```sql
GRANT SELECT, INSERT, UPDATE, DELETE
  ON tiqket_users, tiqket_sla_policies, tiqket_requests, tiqket_comments, tiqket_audit_logs, tiqket_attachments
  TO echo_api;
```

Never call `sequelize.sync({ force: true })` — tables are owned by the migration user, not `echo_api`.

**As of the last check, only migration 003 (attachments) has actually been applied to the shared dev DB — migration 002 (RLS on requests/comments/sla_policies/users/audit_logs) has not.** Verify before assuming either way: `SELECT relname, relrowsecurity FROM pg_class WHERE relname LIKE 'tiqket_%'`. This matters — see the `withTenantContext` gotcha below, which was only actually *triggered* by `tiqket_attachments`' RLS policy (via `getOne`'s join to it), not by requests/comments/etc, precisely because 002 isn't live yet.

## Auth

`backend/src/middleware/auth.js` — Echo role levels (lower = more access):

| Level | Name |
|---|---|
| 100 | ADMIN |
| 300 | TEAM_LEADER |
| 500 | EDC (basic user) |

- `protect` — validates Bearer JWT, sets `req.user` and `req.clientId`
- `authorize(maxLevel)` — rejects if `req.user.role_level > maxLevel`

## Multi-tenancy

Every table has `client_id`. All queries are scoped by `req.clientId` from the JWT. Demo client: `00000000-0000-0000-0000-000000000001`.

## Audit context

`backend/src/utils/sqlSessionContext.js` exports two helpers, both of which must be used for **any** query against an RLS-protected table (currently just `tiqket_attachments`; more tables will need this once migration 002 lands — see the Database section):
- `withAuditContext(userId, clientId, fn)` — for writes. Wraps in a transaction, sets `app.current_user_id`, `app.current_client_id`, `app.audit_enabled`.
- `withTenantContext(clientId, fn)` — for reads. Same idea, no user/audit vars, no audit-log side effects.

Pass `{ transaction: t }` (the `t` handed into your callback) to every Sequelize call made inside either wrapper's `fn` — the tenant context is transaction-scoped, so a query issued without the transaction option won't see it. Do not run RLS-protected reads or writes as bare `Model.findOne(...)` / `Model.findAll(...)` outside one of these wrappers — see the pooled-connection gotcha below for why that silently breaks.

## SLA logic

`backend/src/services/slaService.js`:
- `getSLAStatus(request)` → `'ok' | 'warning' | 'breached' | 'none'`  
  warning = ≤20% resolution time remaining; breached = past deadline; resolved/closed = ok
- `assignSLAPolicy(SLAPolicy, category, priority, clientId)` — specificity order: exact (category+priority) > category-only > priority-only > catch-all

## Realtime

Redis pub/sub → Socket.IO. Rooms: `client:{clientId}` and `user:{userId}`. Redis is optional — if unavailable the server starts without it and logs a warning. Do not make Redis connection failures fatal.

`backend/src/services/realtimeService.js` exports two ways to push:
- `emit(event, data)` — broadcasts to everyone in `client:{clientId}` (data must include `client_id`). Used for `ticket:*` events that any viewer of that client's data might care about (list/dashboard auto-refresh, or `RequestDetailPage`'s live reload — which filters further by `data.request_id`, so always include that field too, not just `id`).
- `notifyUser(userId, payload)` — targeted push to one user's `user:{userId}` room, emitted as a `notification` event. Used by `addComment` to tell the request's requester (unless the reply is an internal note, which they can't see) and whoever it's assigned to that someone replied — everyone except whoever just posted it. Frontend listens for this globally in `NotificationToasts.tsx` (mounted once in `App.tsx`'s `DashboardLayout`, not per-page like the other `useSocket` calls, so it fires no matter what page you're on) and renders a dismissible toast top-right, suppressed only if you're already looking at that exact ticket. The toast does **not** auto-dismiss on a timer — it stays until the recipient either dismisses it, clicks through, or actually posts their own reply on that ticket (detected by listening for the broadcast `ticket:comment_added` event and matching `comment.author_id` against the logged-in user). This is the pattern to extend if more targeted (as opposed to broadcast) notifications are needed later — no new DB table required, it's pure realtime push.

## Attachments

Files upload to local disk at `backend/uploads/` (gitignored) via `backend/src/middleware/upload.js` (multer). Stored filenames are always a fresh `crypto.randomUUID()` + extension — never derived from the user-supplied original filename — to rule out path traversal; `original_name` is kept separately in the DB for display/download. 15MB limit, allowlisted MIME types only (images, PDF, txt/csv, zip, Word/Excel). Routes are nested under `/api/requests/:id/attachments`; download streams through an authenticated route (`res.download`) rather than static file serving, since access must be checked against `req.clientId`. Delete is allowed for the uploader or any TEAM_LEADER+ (role_level ≤ 300).

## Frontend design system

The UI is branded for **PlateIQ** (an ALPR/parking-enforcement SaaS product) — Tiqket is its support desk, not a generic internal IT helpdesk. Keep copy and demo data in that voice (see `backend/scripts/seed.js` for the tone: camera/API/billing tickets, not "printer offline").

- **Brand color is teal** (`teal-600`/`cyan-600` gradient), not blue — matches PlateIQ's actual product palette. Font is Inter (loaded via Google Fonts link in `frontend/index.html`).
- Reuse the shared component classes in `frontend/src/index.css` instead of writing ad-hoc button/input Tailwind strings: `.btn-primary`, `.btn-secondary`, `.input-field`, `.avatar-chip`, `.ticket-stub` (the perforated-edge card look on the New Request preview).
- Logo lives at `frontend/public/logo.png`, referenced via the `LOGO_URL` constant in `frontend/src/lib/constants.ts` — **not** a bare `/logo.png` string. Browsers cache static assets by URL, so swapping the file alone won't show up for users with a cached copy; `LOGO_URL` has a `?v=N` cache-buster that must be bumped whenever the file changes.
- Request categories are SaaS support categories — `BUG`, `FEATURE_REQUEST`, `QUESTION`, `BILLING`, `INTEGRATION`, `OTHER` (see `HELP_OPTIONS` in `NewRequestPage.tsx`) — not the original generic IT_SUPPORT/HR/FACILITIES/FINANCE/SECURITY set. SLA policies in seed data key off these.
- Priority is framed as "how is this affecting you" (impact-based options: blocked / workaround exists / manageable / minor), not a raw self-reported urgency label — asking people to rate their own urgency just teaches everyone to say "critical". Defaults to `MEDIUM` rather than forcing a blank choice.
- `NewRequestPage.tsx` is a single-page form with a live "what to expect" preview panel (not a multi-step wizard) that computes a real SLA target preview client-side via `matchSLAPolicy()` in `frontend/src/lib/sla.ts` — this mirrors the specificity order of the backend's `assignSLAPolicy` and must be kept in sync if that logic changes.
- `RequestDetailPage.tsx` shows one unified, chronological "Conversation" thread — not separate Public Comments / Internal Notes tabs (that was the original design; users found switching tabs to figure out where a reply landed confusing). The original request description is rendered as the first message in the thread (tagged with a small "Request" badge), and internal-only replies are flagged inline with an amber tint + lock badge rather than hidden behind a tab. The backend already scopes this correctly — `getOne`'s `comments` include filters out internal notes server-side for non-agents (`role_level > 300`) — so the frontend never needs its own internal/public filtering logic, just render whatever comes back.

## Seed credentials

| Email | Password | Role |
|---|---|---|
| admin@tiqket.dev | Admin123! | ADMIN (100) |
| agent@tiqket.dev | Agent123! | TEAM_LEADER (300) |
| agent2@tiqket.dev | Agent123! | TEAM_LEADER (300) |
| user@tiqket.dev | User123! | EDC (500) |

## Known patterns / gotchas

- `bulkCreate` with `returning: true` returns `created_at` as a **string** from PostgreSQL — wrap in `new Date()` before calling date methods
- All models use `underscored: true`. Auto-managed timestamps (`createdAt`/`updatedAt`) map to `created_at`/`updated_at` DB columns but stay **camelCase** on the JS side and in every JSON API response — never read `.created_at` in frontend code, use `.createdAt`. Explicitly-defined model fields (`resolved_at`, `closed_at`, `sla_policy_id`, etc.) are the opposite — they stay snake_case on both sides since that's the literal attribute name declared in the model. This mismatch has caused real bugs (SLA countdown math, dashboard avg-resolution stat, "Created" columns silently rendering `'—'`) — when adding a new timestamp/date field to the API, double check which case it actually serializes as before wiring up the frontend. This bites in `bulkCreate` calls too: `backend/scripts/seed.js` passing `created_at:` (snake_case) instead of `createdAt:` silently no-ops (Sequelize just stamps `NOW()`), which broke every backdated SLA/demo scenario until it was caught.
- `formatDateTime` and `formatRelative` in `frontend/src/lib/utils.ts` guard against null/invalid dates and return `'—'` — extend this pattern to any new date formatting
- Never call `navigate()` during render in React — use `<Navigate to="…" replace />` instead
- Postmark email calls must be fire-and-forget: call without `await` from request handlers
- `withAuditContext` uses string interpolation for session variables — userId and clientId come from verified JWTs so injection risk is controlled, but do not pass raw user input into that function
- Socket.IO payloads emitted from `requests.controller.js` must include a `request_id` field, not just `id` — `RequestDetailPage.tsx`'s socket listener filters on `data?.request_id === id` to only reload for the ticket currently being viewed. `ticket:updated` and `ticket:status_changed` used to emit only `id`, which meant status/priority changes never triggered a live refresh for anyone watching that ticket (same tab included, if it came in over the socket rather than the direct API response). Keep this field on every new `ticket:*` emit.
- After any mutation, always resync local state in a `finally` (not just on success) — a `changeStatus`/`changePriority` that only calls `load()` after a successful PATCH leaves the UI showing stale buttons/status forever the first time a request fails, which then makes the *next* click fail too in a confusing way (e.g. "Cannot transition from CLOSED to CLOSED" after silently already having closed).
- **Never run a bare `Model.findOne`/`findAll` against an RLS-protected table outside `withAuditContext`/`withTenantContext`.** `SET LOCAL app.current_client_id = '<uuid>'` only lives for the transaction it's set in — but for a *custom* (non-builtin) Postgres GUC, once it's ever been set on a pooled connection, committing the transaction reverts it to `''` (empty string), not `NULL`. A read on that same pooled connection that never sets the var itself then inherits `''`, and any RLS policy doing `client_id = current_setting('app.current_client_id', TRUE)::UUID` throws `invalid input syntax for type uuid: ""` — intermittently, depending purely on which pooled connection the request happens to land on (confirmed empirically: fresh connection → `NULL`, same connection after one `SET LOCAL` + commit → permanently `''`, no way to reset it back to `NULL` even via `set_config(..., NULL, false)`). This is exactly what broke `GET /api/requests/:id` right after posting a comment or changing status — `getOne` joins `tiqket_attachments` (RLS-enabled), and `addComment`/`changeStatus` had just poisoned the connection via `withAuditContext`. Fixed by wrapping every read in `withTenantContext` too, not just writes.
- `frontend/src/hooks/useSocket.ts`'s connection effect intentionally only runs once per mount (`useEffect(..., [])`, so the socket isn't torn down and reconnected on every render) — but that means a naively-passed `onEvent` callback gets bound to the socket's `onAny` listener exactly once too, permanently frozen to whatever closure existed on the *first* render. Any component state the callback reads (current route, current user, etc.) then never updates for the life of that socket connection, even though the component itself re-renders normally. Fixed by keeping the latest callback in a ref (`onEventRef.current = onEvent`, reassigned every render, called from inside `onAny`) — do the same for any other hook that binds a long-lived callback in a mount-once effect.
