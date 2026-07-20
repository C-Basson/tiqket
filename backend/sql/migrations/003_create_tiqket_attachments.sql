-- File attachments on requests

CREATE TABLE IF NOT EXISTS tiqket_attachments (
  id              UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  client_id       UUID        NOT NULL,
  request_id      UUID        NOT NULL REFERENCES tiqket_requests(id) ON DELETE CASCADE,
  uploaded_by_id  UUID        NOT NULL REFERENCES tiqket_users(id),
  file_name       VARCHAR(255) NOT NULL,
  original_name   VARCHAR(255) NOT NULL,
  mime_type       VARCHAR(150) NOT NULL,
  size_bytes      INTEGER     NOT NULL,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tiqket_attachments_request ON tiqket_attachments(request_id);
CREATE INDEX IF NOT EXISTS idx_tiqket_attachments_client  ON tiqket_attachments(client_id);

ALTER TABLE tiqket_attachments ENABLE ROW LEVEL SECURITY;
CREATE POLICY tiqket_attachments_tenant ON tiqket_attachments USING (client_id = current_setting('app.current_client_id', TRUE)::UUID);
