import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { createAuditLog } from '@/lib/audit'
import { checkSLABreach } from '@/lib/sla'

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const policy = await prisma.sLAPolicy.findUnique({
    where: { id },
    include: {
      requests: {
        where: { status: { notIn: ['CLOSED'] } },
        select: { id: true, status: true, createdAt: true, slaPolicy: true },
      },
    },
  })

  if (!policy) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const breached = policy.requests.filter((r) =>
    checkSLABreach({ ...r, slaPolicy: policy })
  ).length

  return NextResponse.json({
    ...policy,
    activeRequests: policy.requests.length,
    breachedRequests: breached,
    compliancePercent:
      policy.requests.length === 0
        ? 100
        : Math.round(((policy.requests.length - breached) / policy.requests.length) * 100),
  })
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (session.user.role === 'REQUESTER') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { id } = await params
  const body = await req.json()

  const existing = await prisma.sLAPolicy.findUnique({ where: { id } })
  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const updated = await prisma.sLAPolicy.update({
    where: { id },
    data: {
      ...body,
      category: body.category || null,
      priority: body.priority || null,
      responseTimeMin: body.responseTimeMin ? parseInt(body.responseTimeMin) : undefined,
      resolutionTimeMin: body.resolutionTimeMin ? parseInt(body.resolutionTimeMin) : undefined,
    },
  })

  await createAuditLog({
    action: 'SLA_POLICY_UPDATED',
    entityType: 'SLAPolicy',
    entityId: id,
    userId: session.user.id,
    oldValue: { name: existing.name, responseTimeMin: existing.responseTimeMin, resolutionTimeMin: existing.resolutionTimeMin },
    newValue: { name: updated.name, responseTimeMin: updated.responseTimeMin, resolutionTimeMin: updated.resolutionTimeMin },
  })

  return NextResponse.json(updated)
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (session.user.role !== 'ADMIN') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { id } = await params

  const updated = await prisma.sLAPolicy.update({
    where: { id },
    data: { isActive: false },
  })

  await createAuditLog({
    action: 'SLA_POLICY_DELETED',
    entityType: 'SLAPolicy',
    entityId: id,
    userId: session.user.id,
    oldValue: { isActive: true },
    newValue: { isActive: false },
  })

  return NextResponse.json(updated)
}
