-- Tiqket service desk schema
-- All tables prefixed with tiqket_ to avoid conflicts in the shared Echo DB

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS tiqket_users (
  id          UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  client_id   UUID        NOT NULL,
  name        VARCHAR(255) NOT NULL,
  email       VARCHAR(255) NOT NULL UNIQUE,
  password    VARCHAR(255) NOT NULL,
  role_level  INTEGER     NOT NULL DEFAULT 500,
  avatar_url  TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tiqket_sla_policies (
  id                  UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  client_id           UUID        NOT NULL,
  name                VARCHAR(255) NOT NULL,
  description         TEXT,
  category            VARCHAR(50),
  priority            VARCHAR(20),
  response_time_min   INTEGER     NOT NULL,
  resolution_time_min INTEGER     NOT NULL,
  is_active           BOOLEAN     DEFAULT TRUE,
  created_at          TIMESTAMPTZ DEFAULT NOW(),
  updated_at          TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tiqket_requests (
  id              UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  client_id       UUID        NOT NULL,
  title           VARCHAR(255) NOT NULL,
  description     TEXT        NOT NULL,
  category        VARCHAR(50) NOT NULL,
  priority        VARCHAR(20) NOT NULL DEFAULT 'MEDIUM',
  status          VARCHAR(30) NOT NULL DEFAULT 'OPEN',
  created_by_id   UUID        NOT NULL REFERENCES tiqket_users(id),
  assigned_to_id  UUID        REFERENCES tiqket_users(id),
  sla_policy_id   UUID        REFERENCES tiqket_sla_policies(id),
  resolved_at     TIMESTAMPTZ,
  closed_at       TIMESTAMPTZ,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tiqket_comments (
  id          UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  client_id   UUID        NOT NULL,
  content     TEXT        NOT NULL,
  is_internal BOOLEAN     DEFAULT FALSE,
  request_id  UUID        NOT NULL REFERENCES tiqket_requests(id) ON DELETE CASCADE,
  author_id   UUID        NOT NULL REFERENCES tiqket_users(id),
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tiqket_audit_logs (
  id          UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  client_id   UUID        NOT NULL,
  action      VARCHAR(50) NOT NULL,
  entity_type VARCHAR(50) NOT NULL,
  entity_id   UUID        NOT NULL,
  old_value   JSONB,
  new_value   JSONB,
  ip_address  VARCHAR(50),
  user_id     UUID        REFERENCES tiqket_users(id),
  request_id  UUID        REFERENCES tiqket_requests(id),
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_tiqket_requests_client    ON tiqket_requests(client_id, status);
CREATE INDEX IF NOT EXISTS idx_tiqket_requests_assigned  ON tiqket_requests(assigned_to_id);
CREATE INDEX IF NOT EXISTS idx_tiqket_requests_sla       ON tiqket_requests(sla_policy_id);
CREATE INDEX IF NOT EXISTS idx_tiqket_comments_request   ON tiqket_comments(request_id);
CREATE INDEX IF NOT EXISTS idx_tiqket_audit_entity       ON tiqket_audit_logs(entity_id, entity_type);
CREATE INDEX IF NOT EXISTS idx_tiqket_audit_client_date  ON tiqket_audit_logs(client_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_tiqket_audit_request      ON tiqket_audit_logs(request_id);
