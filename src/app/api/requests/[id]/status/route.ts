import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { createAuditLog } from '@/lib/audit'
import { STATUS_TRANSITIONS } from '@/lib/constants'

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (session.user.role === 'REQUESTER') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { id } = await params
  const { status: newStatus } = await req.json()

  const request = await prisma.request.findUnique({ where: { id } })
  if (!request) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const allowed = STATUS_TRANSITIONS[request.status] ?? []
  if (!allowed.includes(newStatus)) {
    return NextResponse.json(
      { error: `Cannot transition from ${request.status} to ${newStatus}` },
      { status: 400 }
    )
  }

  const updateData: Record<string, unknown> = { status: newStatus }
  if (newStatus === 'RESOLVED') updateData.resolvedAt = new Date()
  if (newStatus === 'CLOSED') updateData.closedAt = new Date()

  const updated = await prisma.request.update({ where: { id }, data: updateData })

  await createAuditLog({
    action: 'STATUS_CHANGED',
    entityType: 'Request',
    entityId: id,
    userId: session.user.id,
    requestId: id,
    oldValue: { status: request.status },
    newValue: { status: newStatus },
  })

  return NextResponse.json(updated)
}
