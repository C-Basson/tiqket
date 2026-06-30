import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { createAuditLog } from '@/lib/audit'

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params

  const request = await prisma.request.findUnique({
    where: { id },
    include: {
      createdBy: true,
      assignedTo: true,
      slaPolicy: true,
      comments: {
        include: { author: true },
        orderBy: { createdAt: 'asc' },
      },
      auditLogs: {
        include: { user: true },
        orderBy: { createdAt: 'desc' },
      },
    },
  })

  if (!request) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  // REQUESTER: filter internal comments
  const filteredComments =
    session.user.role === 'REQUESTER'
      ? request.comments.filter((c) => !c.isInternal)
      : request.comments

  return NextResponse.json({
    ...request,
    comments: filteredComments,
    auditLogs: request.auditLogs.map((log) => ({
      ...log,
      oldValue: log.oldValue ? JSON.parse(log.oldValue) : null,
      newValue: log.newValue ? JSON.parse(log.newValue) : null,
    })),
  })
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (session.user.role === 'REQUESTER') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { id } = await params
  const body = await req.json()

  const existing = await prisma.request.findUnique({ where: { id } })
  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const updated = await prisma.request.update({
    where: { id },
    data: body,
  })

  const action = body.assignedToId !== undefined && body.assignedToId !== existing.assignedToId
    ? 'REQUEST_ASSIGNED'
    : 'REQUEST_UPDATED'

  await createAuditLog({
    action,
    entityType: 'Request',
    entityId: id,
    userId: session.user.id,
    requestId: id,
    oldValue: { title: existing.title, priority: existing.priority, assignedToId: existing.assignedToId },
    newValue: { title: updated.title, priority: updated.priority, assignedToId: updated.assignedToId },
  })

  return NextResponse.json(updated)
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (session.user.role !== 'ADMIN') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { id } = await params

  const updated = await prisma.request.update({
    where: { id },
    data: { status: 'CLOSED', closedAt: new Date() },
  })

  await createAuditLog({
    action: 'STATUS_CHANGED',
    entityType: 'Request',
    entityId: id,
    userId: session.user.id,
    requestId: id,
    oldValue: { status: 'OPEN' },
    newValue: { status: 'CLOSED' },
  })

  return NextResponse.json(updated)
}
