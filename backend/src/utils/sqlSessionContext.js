const sequelize = require('../config/database')

// Sets PostgreSQL session variables for RLS + audit trail, then runs fn inside a transaction
async function withAuditContext(userId, clientId, fn) {
  return sequelize.transaction(async (t) => {
    await sequelize.query(
      `SET LOCAL app.current_user_id = '${userId}';
       SET LOCAL app.current_client_id = '${clientId}';
       SET LOCAL app.audit_enabled = 'true';`,
      { transaction: t }
    )
    return fn(t)
  })
}

// Read-only counterpart of withAuditContext, for queries against RLS-protected tables that
// don't write anything (so no audit trail / user context needed — just tenant scoping).
//
// Why this exists: `SET LOCAL app.current_client_id` only lives for the transaction it's set
// in — once that transaction commits, Postgres reverts the session var, but for a *custom*
// (non-builtin) GUC like this one, "revert" lands on `''` (empty string), not NULL, once the
// var has ever been touched on that pooled connection. RLS policies here compare
// `client_id = current_setting('app.current_client_id', TRUE)::UUID`, so a plain read that
// lands on a connection previously used for a write (i.e. most of them, most of the time)
// throws `invalid input syntax for type uuid: ""` instead of just returning no rows. Any read
// hitting an RLS-protected table (tiqket_requests/comments/sla_policies/audit_logs/users) must
// go through this wrapper — not just writes — or it will intermittently 500 depending on which
// pooled connection it happens to get.
async function withTenantContext(clientId, fn) {
  return sequelize.transaction(async (t) => {
    await sequelize.query(`SET LOCAL app.current_client_id = '${clientId}';`, { transaction: t })
    return fn(t)
  })
}

module.exports = { withAuditContext, withTenantContext }
