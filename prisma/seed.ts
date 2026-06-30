import { PrismaClient } from '@prisma/client'
import { hash } from 'bcryptjs'
import { subHours, subDays, subMinutes } from 'date-fns'

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding database...')

  // Clear existing data
  await prisma.auditLog.deleteMany()
  await prisma.comment.deleteMany()
  await prisma.request.deleteMany()
  await prisma.sLAPolicy.deleteMany()
  await prisma.user.deleteMany()

  // ── Users ──────────────────────────────────────────────────────────────────
  const [adminUser, agent1, agent2, requester] = await Promise.all([
    prisma.user.create({
      data: {
        name: 'Alex Admin',
        email: 'admin@tiqket.dev',
        password: await hash('Admin123!', 12),
        role: 'ADMIN',
      },
    }),
    prisma.user.create({
      data: {
        name: 'Sarah Chen',
        email: 'agent@tiqket.dev',
        password: await hash('Agent123!', 12),
        role: 'AGENT',
      },
    }),
    prisma.user.create({
      data: {
        name: 'Mike Torres',
        email: 'agent2@tiqket.dev',
        password: await hash('Agent123!', 12),
        role: 'AGENT',
      },
    }),
    prisma.user.create({
      data: {
        name: 'John Martinez',
        email: 'user@tiqket.dev',
        password: await hash('User123!', 12),
        role: 'REQUESTER',
      },
    }),
  ])

  // ── SLA Policies ───────────────────────────────────────────────────────────
  const [slaItCritical, slaItHigh, slaItStandard, slaHR, slaDefault] = await Promise.all([
    prisma.sLAPolicy.create({
      data: {
        name: 'IT Critical',
        description: 'For critical IT issues causing complete work stoppage',
        category: 'IT_SUPPORT',
        priority: 'CRITICAL',
        responseTimeMin: 15,
        resolutionTimeMin: 240,
      },
    }),
    prisma.sLAPolicy.create({
      data: {
        name: 'IT High Priority',
        description: 'For high priority IT support requests',
        category: 'IT_SUPPORT',
        priority: 'HIGH',
        responseTimeMin: 30,
        resolutionTimeMin: 480,
      },
    }),
    prisma.sLAPolicy.create({
      data: {
        name: 'IT Standard',
        description: 'Standard IT support requests',
        category: 'IT_SUPPORT',
        priority: null,
        responseTimeMin: 120,
        resolutionTimeMin: 1440,
      },
    }),
    prisma.sLAPolicy.create({
      data: {
        name: 'HR Requests',
        description: 'All HR-related service requests',
        category: 'HR',
        priority: null,
        responseTimeMin: 240,
        resolutionTimeMin: 4320,
      },
    }),
    prisma.sLAPolicy.create({
      data: {
        name: 'Default',
        description: 'Catch-all policy for uncategorized requests',
        category: null,
        priority: null,
        responseTimeMin: 480,
        resolutionTimeMin: 10080,
      },
    }),
  ])

  // ── Helper to create request + audit log ───────────────────────────────────
  async function createRequest(data: {
    title: string
    description: string
    category: string
    priority: string
    status: string
    createdById: string
    assignedToId?: string
    slaPolicyId?: string
    resolvedAt?: Date
    closedAt?: Date
    createdAt: Date
  }) {
    const req = await prisma.request.create({
      data: {
        ...data,
        updatedAt: data.resolvedAt ?? data.createdAt,
      },
    })
    await prisma.auditLog.create({
      data: {
        action: 'REQUEST_CREATED',
        entityType: 'Request',
        entityId: req.id,
        userId: data.createdById,
        requestId: req.id,
        newValue: JSON.stringify({ title: data.title, category: data.category, priority: data.priority, status: 'OPEN' }),
        createdAt: data.createdAt,
      },
    })
    return req
  }

  // ── Requests ───────────────────────────────────────────────────────────────
  // BREACHED: Critical IT created >4h ago
  const r1 = await createRequest({
    title: 'Production database server is down',
    description: 'The main production database server has crashed. All services are unavailable. Users cannot log in or access any data. This needs immediate attention.',
    category: 'IT_SUPPORT',
    priority: 'CRITICAL',
    status: 'OPEN',
    createdById: requester.id,
    assignedToId: agent1.id,
    slaPolicyId: slaItCritical.id,
    createdAt: subHours(new Date(), 6),
  })

  const r2 = await createRequest({
    title: 'Email server not sending external messages',
    description: 'No outgoing emails are being delivered to external recipients since this morning. Internal emails work fine. This is affecting client communications.',
    category: 'IT_SUPPORT',
    priority: 'CRITICAL',
    status: 'IN_PROGRESS',
    createdById: requester.id,
    assignedToId: agent2.id,
    slaPolicyId: slaItCritical.id,
    createdAt: subHours(new Date(), 8),
  })

  const r3 = await createRequest({
    title: 'VPN access completely broken for all users',
    description: 'No one in the organization can connect to the VPN. Remote workers are completely unable to work. Error: connection timeout on all endpoints.',
    category: 'IT_SUPPORT',
    priority: 'CRITICAL',
    status: 'OPEN',
    createdById: requester.id,
    slaPolicyId: slaItCritical.id,
    createdAt: subHours(new Date(), 5),
  })

  // WARNING: High priority IT within ~80% of 8h window
  const r4 = await createRequest({
    title: 'SharePoint site inaccessible for marketing team',
    description: 'The marketing team SharePoint site is throwing 403 errors for all team members. Files and documents are inaccessible.',
    category: 'IT_SUPPORT',
    priority: 'HIGH',
    status: 'IN_PROGRESS',
    createdById: requester.id,
    assignedToId: agent1.id,
    slaPolicyId: slaItHigh.id,
    createdAt: subMinutes(new Date(), 400),
  })

  const r5 = await createRequest({
    title: 'Zoom audio not working on conference room PC',
    description: 'The conference room PC microphone and speakers are not working in Zoom meetings. External meetings are affected.',
    category: 'IT_SUPPORT',
    priority: 'HIGH',
    status: 'PENDING',
    createdById: requester.id,
    assignedToId: agent2.id,
    slaPolicyId: slaItHigh.id,
    createdAt: subMinutes(new Date(), 390),
  })

  // OPEN: normal requests
  const r6 = await createRequest({
    title: 'New laptop setup required for onboarding',
    description: 'New hire starting Monday needs a laptop configured with standard software and VPN access. Name: Jane Doe. Department: Sales.',
    category: 'IT_SUPPORT',
    priority: 'MEDIUM',
    status: 'OPEN',
    createdById: requester.id,
    slaPolicyId: slaItStandard.id,
    createdAt: subHours(new Date(), 3),
  })

  const r7 = await createRequest({
    title: 'Update payroll bank account details',
    description: 'I need to update my direct deposit bank account. The current details are outdated and I want to switch to a new bank.',
    category: 'HR',
    priority: 'MEDIUM',
    status: 'OPEN',
    createdById: requester.id,
    slaPolicyId: slaHR.id,
    createdAt: subHours(new Date(), 2),
  })

  const r8 = await createRequest({
    title: 'Office printer on floor 3 is jammed',
    description: 'The HP LaserJet printer near the east wing on floor 3 has a paper jam that cannot be cleared. Multiple pages are stuck.',
    category: 'FACILITIES',
    priority: 'LOW',
    status: 'OPEN',
    createdById: requester.id,
    slaPolicyId: slaDefault.id,
    createdAt: subHours(new Date(), 1),
  })

  // IN_PROGRESS
  const r9 = await createRequest({
    title: 'Software license for Adobe Creative Cloud',
    description: 'The design team needs 3 additional Adobe Creative Cloud licenses for new designers joining next week.',
    category: 'FINANCE',
    priority: 'MEDIUM',
    status: 'IN_PROGRESS',
    createdById: requester.id,
    assignedToId: agent1.id,
    slaPolicyId: slaDefault.id,
    createdAt: subHours(new Date(), 12),
  })

  const r10 = await createRequest({
    title: 'Suspicious login attempts on admin account',
    description: 'The security monitoring system detected multiple failed login attempts on the admin@company.com account from an unknown IP address.',
    category: 'SECURITY',
    priority: 'HIGH',
    status: 'IN_PROGRESS',
    createdById: requester.id,
    assignedToId: adminUser.id,
    slaPolicyId: slaDefault.id,
    createdAt: subHours(new Date(), 4),
  })

  // PENDING
  const r11 = await createRequest({
    title: 'Request for standing desk',
    description: 'My doctor has recommended I use a standing desk due to back problems. I would like to request one for my workstation.',
    category: 'FACILITIES',
    priority: 'LOW',
    status: 'PENDING',
    createdById: requester.id,
    assignedToId: agent2.id,
    slaPolicyId: slaDefault.id,
    createdAt: subDays(new Date(), 2),
  })

  const r12 = await createRequest({
    title: 'Performance review process questions',
    description: 'I have several questions about the upcoming annual performance review process and the new rating system.',
    category: 'HR',
    priority: 'LOW',
    status: 'PENDING',
    createdById: requester.id,
    slaPolicyId: slaHR.id,
    createdAt: subDays(new Date(), 1),
  })

  // RESOLVED
  const r13 = await createRequest({
    title: 'Cannot access internal wiki',
    description: 'Getting 502 Bad Gateway when trying to access the internal wiki at wiki.company.com',
    category: 'IT_SUPPORT',
    priority: 'MEDIUM',
    status: 'RESOLVED',
    createdById: requester.id,
    assignedToId: agent1.id,
    slaPolicyId: slaItStandard.id,
    resolvedAt: subHours(new Date(), 2),
    createdAt: subHours(new Date(), 10),
  })

  const r14 = await createRequest({
    title: 'Password reset for shared finance account',
    description: 'The shared finance@company.com account is locked out. Password reset needed urgently for month-end reporting.',
    category: 'IT_SUPPORT',
    priority: 'HIGH',
    status: 'RESOLVED',
    createdById: requester.id,
    assignedToId: agent2.id,
    slaPolicyId: slaItHigh.id,
    resolvedAt: subHours(new Date(), 6),
    createdAt: subHours(new Date(), 10),
  })

  const r15 = await createRequest({
    title: 'Onboarding documentation missing',
    description: 'The onboarding portal is missing several required compliance documents for the engineering department.',
    category: 'HR',
    priority: 'MEDIUM',
    status: 'RESOLVED',
    createdById: requester.id,
    assignedToId: agent1.id,
    slaPolicyId: slaHR.id,
    resolvedAt: subDays(new Date(), 1),
    createdAt: subDays(new Date(), 2),
  })

  const r16 = await createRequest({
    title: 'Monitor flickering on workstation',
    description: 'The secondary monitor on my desk has been flickering intermittently since yesterday. It makes it hard to work.',
    category: 'IT_SUPPORT',
    priority: 'MEDIUM',
    status: 'RESOLVED',
    createdById: requester.id,
    assignedToId: agent2.id,
    slaPolicyId: slaItStandard.id,
    resolvedAt: subHours(new Date(), 1),
    createdAt: subHours(new Date(), 8),
  })

  // CLOSED
  const r17 = await createRequest({
    title: 'Office kitchen microwave broken',
    description: 'The microwave in the 2nd floor kitchen is not turning on. Buttons are unresponsive.',
    category: 'FACILITIES',
    priority: 'LOW',
    status: 'CLOSED',
    createdById: requester.id,
    slaPolicyId: slaDefault.id,
    resolvedAt: subDays(new Date(), 2),
    closedAt: subDays(new Date(), 1),
    createdAt: subDays(new Date(), 5),
  })

  const r18 = await createRequest({
    title: 'Request for additional monitor',
    description: 'I would like an additional monitor for my workstation to improve productivity.',
    category: 'IT_SUPPORT',
    priority: 'LOW',
    status: 'CLOSED',
    createdById: requester.id,
    assignedToId: agent1.id,
    slaPolicyId: slaItStandard.id,
    resolvedAt: subDays(new Date(), 3),
    closedAt: subDays(new Date(), 2),
    createdAt: subDays(new Date(), 7),
  })

  const requests = [r1, r2, r3, r4, r5, r6, r7, r8, r9, r10, r11, r12, r13, r14, r15, r16, r17, r18]

  // ── Status change audit logs ────────────────────────────────────────────────
  await prisma.auditLog.create({
    data: {
      action: 'STATUS_CHANGED',
      entityType: 'Request',
      entityId: r2.id,
      userId: agent2.id,
      requestId: r2.id,
      oldValue: JSON.stringify({ status: 'OPEN' }),
      newValue: JSON.stringify({ status: 'IN_PROGRESS' }),
      createdAt: subHours(new Date(), 7),
    },
  })

  await prisma.auditLog.create({
    data: {
      action: 'REQUEST_ASSIGNED',
      entityType: 'Request',
      entityId: r2.id,
      userId: adminUser.id,
      requestId: r2.id,
      oldValue: JSON.stringify({ assignedToId: null }),
      newValue: JSON.stringify({ assignedToId: agent2.id }),
      createdAt: subHours(new Date(), 7.5),
    },
  })

  await prisma.auditLog.create({
    data: {
      action: 'STATUS_CHANGED',
      entityType: 'Request',
      entityId: r4.id,
      userId: agent1.id,
      requestId: r4.id,
      oldValue: JSON.stringify({ status: 'OPEN' }),
      newValue: JSON.stringify({ status: 'IN_PROGRESS' }),
      createdAt: subMinutes(new Date(), 350),
    },
  })

  await prisma.auditLog.create({
    data: {
      action: 'STATUS_CHANGED',
      entityType: 'Request',
      entityId: r5.id,
      userId: agent2.id,
      requestId: r5.id,
      oldValue: JSON.stringify({ status: 'IN_PROGRESS' }),
      newValue: JSON.stringify({ status: 'PENDING' }),
      createdAt: subMinutes(new Date(), 300),
    },
  })

  await prisma.auditLog.create({
    data: {
      action: 'STATUS_CHANGED',
      entityType: 'Request',
      entityId: r13.id,
      userId: agent1.id,
      requestId: r13.id,
      oldValue: JSON.stringify({ status: 'OPEN' }),
      newValue: JSON.stringify({ status: 'IN_PROGRESS' }),
      createdAt: subHours(new Date(), 9),
    },
  })

  await prisma.auditLog.create({
    data: {
      action: 'STATUS_CHANGED',
      entityType: 'Request',
      entityId: r13.id,
      userId: agent1.id,
      requestId: r13.id,
      oldValue: JSON.stringify({ status: 'IN_PROGRESS' }),
      newValue: JSON.stringify({ status: 'RESOLVED' }),
      createdAt: subHours(new Date(), 2),
    },
  })

  // ── SLA Policy audit logs ──────────────────────────────────────────────────
  for (const [policy, name] of [
    [slaItCritical, 'IT Critical'],
    [slaItHigh, 'IT High Priority'],
    [slaItStandard, 'IT Standard'],
    [slaHR, 'HR Requests'],
    [slaDefault, 'Default'],
  ] as const) {
    await prisma.auditLog.create({
      data: {
        action: 'SLA_POLICY_CREATED',
        entityType: 'SLAPolicy',
        entityId: policy.id,
        userId: adminUser.id,
        newValue: JSON.stringify({ name }),
        createdAt: subDays(new Date(), 30),
      },
    })
  }

  // ── Comments ───────────────────────────────────────────────────────────────
  const commentsData = [
    // r1 - production DB down
    { requestId: r1.id, authorId: agent1.id, content: 'I\'m on this now. Checking database logs and connection pool.', isInternal: false, hoursAgo: 5.5 },
    { requestId: r1.id, authorId: agent1.id, content: 'Root cause identified: disk space 100% full. Clearing old logs and temp files now.', isInternal: true, hoursAgo: 5 },
    { requestId: r1.id, authorId: requester.id, content: 'Any update? Our customers are waiting.', isInternal: false, hoursAgo: 4.5 },

    // r2 - email server
    { requestId: r2.id, authorId: agent2.id, content: 'Investigating SMTP relay configuration. The external relay seems to be blocking our IP.', isInternal: true, hoursAgo: 7 },
    { requestId: r2.id, authorId: adminUser.id, content: 'I\'ve contacted our email provider. They say there\'s a known issue on their end.', isInternal: true, hoursAgo: 6 },
    { requestId: r2.id, authorId: agent2.id, content: 'Update: the email provider is working on a fix. Estimated 2-3 hours.', isInternal: false, hoursAgo: 5 },

    // r4 - SharePoint
    { requestId: r4.id, authorId: agent1.id, content: 'Checking SharePoint admin console. The site permissions may have been reset.', isInternal: true, hoursAgo: 6 },
    { requestId: r4.id, authorId: requester.id, content: 'This is blocking our campaign deadline. Please prioritize.', isInternal: false, hoursAgo: 5 },

    // r9 - Adobe licenses
    { requestId: r9.id, authorId: agent1.id, content: 'Submitted purchase request to finance for approval.', isInternal: true, hoursAgo: 11 },
    { requestId: r9.id, authorId: agent1.id, content: 'Finance has approved the purchase. Licenses will be provisioned within 24 hours.', isInternal: false, hoursAgo: 6 },

    // r10 - security
    { requestId: r10.id, authorId: adminUser.id, content: 'IP has been blocked and account password reset as precaution. Investigating source.', isInternal: true, hoursAgo: 3.5 },
    { requestId: r10.id, authorId: adminUser.id, content: 'Confirmed: the login attempts were from a known threat actor IP. No breach occurred. Account secured.', isInternal: false, hoursAgo: 2 },

    // r13 - wiki (resolved)
    { requestId: r13.id, authorId: agent1.id, content: 'Restarted the wiki server process. The 502 errors should be gone now.', isInternal: false, hoursAgo: 2 },

    // r14 - password reset (resolved)
    { requestId: r14.id, authorId: agent2.id, content: 'Password has been reset and sent to the finance manager via secure channel.', isInternal: false, hoursAgo: 6 },

    // r11 - standing desk
    { requestId: r11.id, authorId: agent2.id, content: 'Waiting on approval from facilities manager before we can order.', isInternal: true, hoursAgo: 40 },
    { requestId: r11.id, authorId: agent2.id, content: 'Your request is pending facilities manager approval. We\'ll update you soon.', isInternal: false, hoursAgo: 39 },

    // r17 - microwave (closed)
    { requestId: r17.id, authorId: adminUser.id, content: 'Facilities team has ordered a replacement microwave. ETA 3 days.', isInternal: false, hoursAgo: 100 },

    // r16 - monitor
    { requestId: r16.id, authorId: agent2.id, content: 'Replaced the DisplayPort cable. This was the cause of the flickering.', isInternal: false, hoursAgo: 1 },
  ]

  for (const comment of commentsData) {
    const createdAt = subMinutes(new Date(), comment.hoursAgo * 60)
    const created = await prisma.comment.create({
      data: {
        requestId: comment.requestId,
        authorId: comment.authorId,
        content: comment.content,
        isInternal: comment.isInternal,
        createdAt,
        updatedAt: createdAt,
      },
    })
    await prisma.auditLog.create({
      data: {
        action: 'COMMENT_ADDED',
        entityType: 'Comment',
        entityId: created.id,
        userId: comment.authorId,
        requestId: comment.requestId,
        newValue: JSON.stringify({ content: comment.content.slice(0, 100), isInternal: comment.isInternal }),
        createdAt,
      },
    })
  }

  const counts = await Promise.all([
    prisma.user.count(),
    prisma.sLAPolicy.count(),
    prisma.request.count(),
    prisma.comment.count(),
    prisma.auditLog.count(),
  ])

  console.log(`✅ Seeded: ${counts[0]} users, ${counts[1]} SLA policies, ${counts[2]} requests, ${counts[3]} comments, ${counts[4]} audit logs`)
  console.log('')
  console.log('Login credentials:')
  console.log('  admin@tiqket.dev  / Admin123!  (ADMIN)')
  console.log('  agent@tiqket.dev  / Agent123!  (AGENT)')
  console.log('  agent2@tiqket.dev / Agent123!  (AGENT)')
  console.log('  user@tiqket.dev   / User123!   (REQUESTER)')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
