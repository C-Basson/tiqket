-- Row-Level Security for Tiqket tables
-- Run as superuser. The app sets app.current_client_id via withAuditContext.

ALTER TABLE tiqket_requests    ENABLE ROW LEVEL SECURITY;
ALTER TABLE tiqket_comments    ENABLE ROW LEVEL SECURITY;
ALTER TABLE tiqket_audit_logs  ENABLE ROW LEVEL SECURITY;
ALTER TABLE tiqket_sla_policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE tiqket_users       ENABLE ROW LEVEL SECURITY;

-- Policies: each row is visible only when client_id matches the session variable
CREATE POLICY tiqket_requests_tenant    ON tiqket_requests    USING (client_id = current_setting('app.current_client_id', TRUE)::UUID);
CREATE POLICY tiqket_comments_tenant    ON tiqket_comments    USING (client_id = current_setting('app.current_client_id', TRUE)::UUID);
CREATE POLICY tiqket_sla_tenant         ON tiqket_sla_policies USING (client_id = current_setting('app.current_client_id', TRUE)::UUID);
CREATE POLICY tiqket_users_tenant       ON tiqket_users       USING (client_id = current_setting('app.current_client_id', TRUE)::UUID);
CREATE POLICY tiqket_audit_tenant       ON tiqket_audit_logs  USING (client_id = current_setting('app.current_client_id', TRUE)::UUID);
