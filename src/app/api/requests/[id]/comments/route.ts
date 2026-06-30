import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { createAuditLog } from '@/lib/audit'

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const where: Record<string, unknown> = { requestId: id }
  if (session.user.role === 'REQUESTER') where.isInternal = false

  const comments = await prisma.comment.findMany({
    where,
    include: { author: true },
    orderBy: { createdAt: 'asc' },
  })

  return NextResponse.json(comments)
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const { content, isInternal } = await req.json()

  if (!content?.trim()) return NextResponse.json({ error: 'Content required' }, { status: 400 })

  const comment = await prisma.comment.create({
    data: {
      content,
      isInternal: session.user.role === 'REQUESTER' ? false : Boolean(isInternal),
      requestId: id,
      authorId: session.user.id,
    },
    include: { author: true },
  })

  await createAuditLog({
    action: 'COMMENT_ADDED',
    entityType: 'Comment',
    entityId: comment.id,
    userId: session.user.id,
    requestId: id,
    newValue: { content: content.slice(0, 100), isInternal: comment.isInternal },
  })

  return NextResponse.json(comment, { status: 201 })
}
