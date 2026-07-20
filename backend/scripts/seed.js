require('dotenv').config()
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const { subHours, subDays, subMinutes } = require('date-fns')
const { sequelize, User, SLAPolicy, Request, Comment, AuditLog } = require('../src/models')

const CLIENT_ID = '00000000-0000-0000-0000-000000000001'

async function seed() {
  try {
    await sequelize.authenticate()
    // Clear existing seed data in dependency order (never DROP — tables owned by migration user)
    console.log('Clearing existing data...')
    await AuditLog.destroy({ where: { client_id: CLIENT_ID } })
    await Comment.destroy({ where: { client_id: CLIENT_ID } })
    await Request.destroy({ where: { client_id: CLIENT_ID } })
    await SLAPolicy.destroy({ where: { client_id: CLIENT_ID } })
    await User.destroy({ where: { client_id: CLIENT_ID } })
    console.log('Seeding database...\n')

    // Users
    const hash = (p) => bcrypt.hashSync(p, 12)
    const [admin, agent, agent2, user] = await User.bulkCreate([
      { name: 'Alex Admin',    email: 'admin@tiqket.dev',  password: hash('Admin123!'), role_level: 100, client_id: CLIENT_ID },
      { name: 'Sarah Chen',    email: 'agent@tiqket.dev',  password: hash('Agent123!'), role_level: 300, client_id: CLIENT_ID },
      { name: 'Mike Torres',   email: 'agent2@tiqket.dev', password: hash('Agent123!'), role_level: 300, client_id: CLIENT_ID },
      { name: 'John Martinez', email: 'user@tiqket.dev',   password: hash('User123!'),  role_level: 500, client_id: CLIENT_ID },
    ], { returning: true })

    // SLA Policies
    const [slaCritical, slaHigh, slaStandard, slaBilling, slaDefault] = await SLAPolicy.bulkCreate([
      { name: 'Bug Critical',    category: 'BUG',     priority: 'CRITICAL', response_time_min: 15,   resolution_time_min: 240,   client_id: CLIENT_ID },
      { name: 'Bug High',        category: 'BUG',     priority: 'HIGH',     response_time_min: 30,   resolution_time_min: 480,   client_id: CLIENT_ID },
      { name: 'Bug Standard',    category: 'BUG',     priority: null,        response_time_min: 120,  resolution_time_min: 1440,  client_id: CLIENT_ID },
      { name: 'Billing Requests', category: 'BILLING', priority: null,        response_time_min: 240,  resolution_time_min: 4320,  client_id: CLIENT_ID },
      { name: 'Default',         category: null,       priority: null,        response_time_min: 480,  resolution_time_min: 10080, client_id: CLIENT_ID },
    ], { returning: true })

    // Requests — mix of statuses, some backdated to create interesting SLA states
    const requests = await Request.bulkCreate([
      // BREACHED — critical bugs, created 5+ hours ago
      { title: 'ALPR cameras at Lot 4 not returning any plate reads', description: 'The north gate cameras stopped returning read results around 6am — every vehicle is logging as unread.', category: 'BUG', priority: 'CRITICAL', status: 'OPEN', created_by_id: user.id, assigned_to_id: agent.id, sla_policy_id: slaCritical.id, client_id: CLIENT_ID, createdAt: subHours(new Date(), 6) },
      { title: 'Plate Lookup API returning 500 for every request', description: 'Every call to /v1/plates/lookup has failed since this morning. Our integration is completely down.', category: 'BUG', priority: 'CRITICAL', status: 'IN_PROGRESS', created_by_id: user.id, assigned_to_id: agent.id, sla_policy_id: slaCritical.id, client_id: CLIENT_ID, createdAt: subHours(new Date(), 5) },

      // WARNING — high-priority bugs, ~80% SLA consumed
      { title: 'Live map view stuck loading — vehicle positions not updating', description: 'The fleet map spins indefinitely and vehicle markers have not moved since ~9am.', category: 'BUG', priority: 'HIGH', status: 'IN_PROGRESS', created_by_id: user.id, assigned_to_id: agent2.id, sla_policy_id: slaHigh.id, client_id: CLIENT_ID, createdAt: subMinutes(new Date(), 400) },
      { title: 'Webhook events delayed by 2+ hours — event queue backed up', description: 'Read-event webhooks are arriving over two hours late. Queue depth shows 3000+ pending.', category: 'BUG', priority: 'HIGH', status: 'OPEN', created_by_id: admin.id, sla_policy_id: slaHigh.id, client_id: CLIENT_ID, createdAt: subMinutes(new Date(), 420) },

      // HEALTHY — recent
      { title: 'How do I export historical plate-read data to CSV?', description: 'Need to pull three months of read history for a compliance audit. Is there a bulk export option?', category: 'QUESTION', priority: 'MEDIUM', status: 'OPEN', created_by_id: user.id, sla_policy_id: slaDefault.id, client_id: CLIENT_ID, createdAt: subHours(new Date(), 2) },
      { title: 'Need to add 3 more camera seats to our plan', description: 'We are deploying at a new lot and need to upsize from 10 to 13 camera seats. Please send an updated quote.', category: 'BILLING', priority: 'MEDIUM', status: 'PENDING', created_by_id: agent.id, assigned_to_id: admin.id, sla_policy_id: slaBilling.id, client_id: CLIENT_ID, createdAt: subHours(new Date(), 3) },
      { title: 'Minor UI glitch — timestamp column misaligned in read history', description: 'On the read history table the timestamp column overlaps the plate number column at narrower browser widths.', category: 'BUG', priority: 'LOW', status: 'OPEN', created_by_id: user.id, sla_policy_id: slaStandard.id, client_id: CLIENT_ID, createdAt: subHours(new Date(), 1) },
      { title: 'Request: bulk CSV upload for known-plate allowlist', description: 'Adding allowlisted plates one at a time is slow for large sites. Would love a CSV bulk-import option.', category: 'FEATURE_REQUEST', priority: 'MEDIUM', status: 'IN_PROGRESS', created_by_id: user.id, assigned_to_id: agent2.id, sla_policy_id: slaDefault.id, client_id: CLIENT_ID, createdAt: subHours(new Date(), 4) },
      { title: "What's the retention policy for plate-read images?", description: 'Trying to understand how long captured plate images are stored before they age out, for a data-privacy review.', category: 'QUESTION', priority: 'LOW', status: 'PENDING', created_by_id: agent2.id, sla_policy_id: slaDefault.id, client_id: CLIENT_ID, createdAt: subDays(new Date(), 1) },
      { title: 'OAuth token keeps expiring every hour on our webhook integration', description: 'Our integration has to re-authenticate every ~60 minutes even though the docs say tokens last 24h.', category: 'INTEGRATION', priority: 'HIGH', status: 'OPEN', created_by_id: user.id, sla_policy_id: slaDefault.id, client_id: CLIENT_ID, createdAt: subHours(new Date(), 2) },

      // RESOLVED
      { title: 'Dashboard export button returns a blank PDF', description: 'Clicking "Export PDF" on the read summary dashboard downloads a file with no content.', category: 'BUG', priority: 'LOW', status: 'RESOLVED', created_by_id: user.id, assigned_to_id: agent.id, sla_policy_id: slaStandard.id, client_id: CLIENT_ID, createdAt: subDays(new Date(), 2), resolved_at: subDays(new Date(), 1) },
      { title: "How do we whitelist a new camera's IP for API access?", description: 'Adding a fourth camera to the lot and need its IP added to the API allowlist.', category: 'QUESTION', priority: 'MEDIUM', status: 'RESOLVED', created_by_id: admin.id, assigned_to_id: agent2.id, sla_policy_id: slaDefault.id, client_id: CLIENT_ID, createdAt: subDays(new Date(), 3), resolved_at: subDays(new Date(), 2) },
      { title: 'Nightly data sync job failing with timeout error', description: 'The overnight sync to our data warehouse has been timing out for the past two nights.', category: 'INTEGRATION', priority: 'HIGH', status: 'RESOLVED', created_by_id: user.id, assigned_to_id: agent.id, sla_policy_id: slaHigh.id, client_id: CLIENT_ID, createdAt: subDays(new Date(), 2), resolved_at: subHours(new Date(), 18) },
      { title: 'Invoice charged incorrect camera count — need urgent correction', description: 'This month\'s invoice bills us for 18 camera seats but we only have 13 active. Please correct and refund the difference.', category: 'BILLING', priority: 'CRITICAL', status: 'RESOLVED', created_by_id: agent2.id, assigned_to_id: agent.id, sla_policy_id: slaCritical.id, client_id: CLIENT_ID, createdAt: subDays(new Date(), 1), resolved_at: subHours(new Date(), 6) },

      // CLOSED
      { title: 'False-positive plate reads on out-of-state vehicles', description: 'Several out-of-state plates are being misread as in-state plates and flagged incorrectly.', category: 'BUG', priority: 'MEDIUM', status: 'CLOSED', created_by_id: user.id, assigned_to_id: agent2.id, sla_policy_id: slaStandard.id, client_id: CLIENT_ID, createdAt: subDays(new Date(), 5), resolved_at: subDays(new Date(), 4), closed_at: subDays(new Date(), 3) },
      { title: 'Requesting a demo account for our sales team eval', description: 'Our sales engineering team would like a sandbox account to evaluate the platform ahead of renewal.', category: 'OTHER', priority: 'LOW', status: 'CLOSED', created_by_id: admin.id, sla_policy_id: slaDefault.id, client_id: CLIENT_ID, createdAt: subDays(new Date(), 7), closed_at: subDays(new Date(), 5) },
      { title: 'Add dark mode to the operator dashboard', description: 'Our night-shift operators would appreciate a dark theme for the live monitoring dashboard.', category: 'FEATURE_REQUEST', priority: 'LOW', status: 'CLOSED', created_by_id: admin.id, assigned_to_id: agent.id, sla_policy_id: slaDefault.id, client_id: CLIENT_ID, createdAt: subDays(new Date(), 10), closed_at: subDays(new Date(), 6) },
      { title: 'Redis connection drops during nightly camera sync', description: 'The nightly camera-config sync intermittently drops its Redis connection and has to be re-run manually.', category: 'INTEGRATION', priority: 'MEDIUM', status: 'CLOSED', created_by_id: user.id, assigned_to_id: agent2.id, sla_policy_id: slaStandard.id, client_id: CLIENT_ID, createdAt: subDays(new Date(), 8), closed_at: subDays(new Date(), 5) },
    ], { returning: true })

    // Comments
    await Comment.bulkCreate([
      { content: 'Investigating now — checking camera health logs for Lot 4.', is_internal: false, request_id: requests[0].id, author_id: agent.id, client_id: CLIENT_ID },
      { content: "Root cause looks like a firmware crash loop on the edge units after last night's OTA update. Escalating to hardware team.", is_internal: true, request_id: requests[0].id, author_id: agent.id, client_id: CLIENT_ID },
      { content: 'Restart attempted on the lookup service — still throwing 500s. Spinning up the failover cluster now.', is_internal: true, request_id: requests[1].id, author_id: agent.id, client_id: CLIENT_ID },
      { content: "We're aware of the outage and actively working a fix. ETA 30 minutes.", is_internal: false, request_id: requests[1].id, author_id: agent.id, client_id: CLIENT_ID },
      { content: 'Found it — a stale WebSocket subscription is blocking new position updates past ~400 concurrent vehicles. Patching now.', is_internal: true, request_id: requests[2].id, author_id: agent2.id, client_id: CLIENT_ID },
      { content: 'Can you refresh and confirm positions are updating again?', is_internal: false, request_id: requests[2].id, author_id: agent2.id, client_id: CLIENT_ID },
      { content: 'Webhook dispatch queue backed up after a config change pushed yesterday. Rolling it back.', is_internal: true, request_id: requests[3].id, author_id: admin.id, client_id: CLIENT_ID },
      { content: 'Quote approved — provisioning the 3 additional camera seats now.', is_internal: false, request_id: requests[5].id, author_id: admin.id, client_id: CLIENT_ID },
      { content: 'Added to the roadmap — building a CSV importer for the allowlist page.', is_internal: false, request_id: requests[7].id, author_id: agent2.id, client_id: CLIENT_ID },
      { content: 'Export template had a broken image reference causing the render to fail silently. Fixed and redeployed.', is_internal: true, request_id: requests[10].id, author_id: agent.id, client_id: CLIENT_ID },
      { content: 'Confirmed — export works now, thanks!', is_internal: false, request_id: requests[10].id, author_id: user.id, client_id: CLIENT_ID },
      { content: "Added your camera's IP to the allowlist — should be live within 5 minutes.", is_internal: false, request_id: requests[11].id, author_id: agent2.id, client_id: CLIENT_ID },
      { content: 'Timeout traced to a missing index on the reads table, causing the sync query to time out at scale. Index added and job re-run successfully.', is_internal: true, request_id: requests[12].id, author_id: agent.id, client_id: CLIENT_ID },
      { content: "Confirmed — last night's sync completed on schedule.", is_internal: false, request_id: requests[12].id, author_id: agent.id, client_id: CLIENT_ID },
    ])

    // Audit logs
    const auditEntries = requests.flatMap((r) => {
      const createdAt = new Date(r.createdAt)
      const entries = [{
        client_id: CLIENT_ID, action: 'REQUEST_CREATED', entity_type: 'Request', entity_id: r.id,
        user_id: r.created_by_id, request_id: r.id,
        new_value: { title: r.title, status: 'OPEN', category: r.category, priority: r.priority },
        createdAt: createdAt,
      }]
      if (r.assigned_to_id) entries.push({
        client_id: CLIENT_ID, action: 'REQUEST_ASSIGNED', entity_type: 'Request', entity_id: r.id,
        user_id: admin.id, request_id: r.id,
        old_value: { assigned_to_id: null }, new_value: { assigned_to_id: r.assigned_to_id },
        createdAt: new Date(createdAt.getTime() + 60000),
      })
      if (r.status !== 'OPEN') entries.push({
        client_id: CLIENT_ID, action: 'STATUS_CHANGED', entity_type: 'Request', entity_id: r.id,
        user_id: r.assigned_to_id || admin.id, request_id: r.id,
        old_value: { status: 'OPEN' }, new_value: { status: r.status },
        createdAt: new Date(createdAt.getTime() + 120000),
      })
      return entries
    })

    await AuditLog.bulkCreate(auditEntries)

    // Print tokens for API testing
    const makeToken = (u) => jwt.sign(
      { id: u.id, email: u.email, name: u.name, role_level: u.role_level, client_id: CLIENT_ID },
      process.env.JWT_SECRET || 'dev-secret', { expiresIn: '24h' }
    )

    console.log('✅ Seed complete\n')
    console.log('Login credentials:')
    console.log('  admin@tiqket.dev  / Admin123!  (role_level: 100 — ADMIN)')
    console.log('  agent@tiqket.dev  / Agent123!  (role_level: 300 — TEAM_LEADER)')
    console.log('  agent2@tiqket.dev / Agent123!  (role_level: 300 — TEAM_LEADER)')
    console.log('  user@tiqket.dev   / User123!   (role_level: 500 — EDC)')
    console.log('\nTest JWT tokens (24h):')
    console.log('  Admin:', makeToken(admin).substring(0, 40) + '...')
    console.log('  Agent:', makeToken(agent).substring(0, 40) + '...')
    console.log('\nData created:')
    console.log(`  ${await User.count()} users, ${await SLAPolicy.count()} SLA policies`)
    console.log(`  ${await Request.count()} requests, ${await Comment.count()} comments`)
    console.log(`  ${await AuditLog.count()} audit logs`)

    await sequelize.close()
  } catch (err) {
    console.error('Seed failed:', err)
    process.exit(1)
  }
}

seed()
