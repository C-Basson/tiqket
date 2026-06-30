import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { createAuditLog } from '@/lib/audit'
import { checkSLABreach } from '@/lib/sla'

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const policies = await prisma.sLAPolicy.findMany({
    include: {
      requests: {
        where: { status: { notIn: ['CLOSED'] } },
        select: {
          id: true,
          status: true,
          createdAt: true,
          slaPolicy: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  })

  const withCompliance = policies.map((policy) => {
    const activeRequests = policy.requests
    const breached = activeRequests.filter((r) =>
      checkSLABreach({ ...r, slaPolicy: policy })
    ).length
    const compliancePercent =
      activeRequests.length === 0
        ? 100
        : Math.round(((activeRequests.length - breached) / activeRequests.length) * 100)

    return {
      ...policy,
      activeRequests: activeRequests.length,
      breachedRequests: breached,
      compliancePercent,
    }
  })

  return NextResponse.json(withCompliance)
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (session.user.role === 'REQUESTER') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const body = await req.json()
  const { name, description, category, priority, responseTimeMin, resolutionTimeMin } = body

  if (!name || !responseTimeMin || !resolutionTimeMin) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
  }

  const policy = await prisma.sLAPolicy.create({
    data: {
      name,
      description,
      category: category || null,
      priority: priority || null,
      responseTimeMin: parseInt(responseTimeMin),
      resolutionTimeMin: parseInt(resolutionTimeMin),
    },
  })

  await createAuditLog({
    action: 'SLA_POLICY_CREATED',
    entityType: 'SLAPolicy',
    entityId: policy.id,
    userId: session.user.id,
    newValue: { name, responseTimeMin, resolutionTimeMin, category, priority },
  })

  return NextResponse.json(policy, { status: 201 })
}
