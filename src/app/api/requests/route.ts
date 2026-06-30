import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { createAuditLog } from '@/lib/audit'

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const status = searchParams.get('status')
  const priority = searchParams.get('priority')
  const category = searchParams.get('category')
  const search = searchParams.get('search')
  const page = parseInt(searchParams.get('page') ?? '1')
  const limit = parseInt(searchParams.get('limit') ?? '20')
  const sortBy = searchParams.get('sortBy') ?? 'createdAt'
  const sortDir = (searchParams.get('sortDir') ?? 'desc') as 'asc' | 'desc'

  const where: Record<string, unknown> = {}
  if (status) where.status = status
  if (priority) where.priority = priority
  if (category) where.category = category
  if (search) where.title = { contains: search }

  // REQUESTER only sees their own requests
  if (session.user.role === 'REQUESTER') {
    where.createdById = session.user.id
  }

  const [total, data] = await Promise.all([
    prisma.request.count({ where }),
    prisma.request.findMany({
      where,
      include: {
        createdBy: true,
        assignedTo: true,
        slaPolicy: true,
        _count: { select: { comments: true } },
      },
      orderBy: { [sortBy]: sortDir },
      skip: (page - 1) * limit,
      take: limit,
    }),
  ])

  return NextResponse.json({ data, total, page, totalPages: Math.ceil(total / limit) })
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const { title, description, category, priority } = body

  if (!title || !description || !category || !priority) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
  }

  // Auto-assign SLA policy by specificity
  const slaPolicy = await findBestSLAPolicy(category, priority)

  const request = await prisma.request.create({
    data: {
      title,
      description,
      category,
      priority,
      createdById: session.user.id,
      slaPolicyId: slaPolicy?.id ?? null,
    },
  })

  await createAuditLog({
    action: 'REQUEST_CREATED',
    entityType: 'Request',
    entityId: request.id,
    userId: session.user.id,
    requestId: request.id,
    newValue: { title, category, priority, status: 'OPEN' },
  })

  return NextResponse.json(request, { status: 201 })
}

async function findBestSLAPolicy(category: string, priority: string) {
  const policies = await prisma.sLAPolicy.findMany({
    where: { isActive: true },
  })

  // Exact match: both category and priority
  const exact = policies.find((p) => p.category === category && p.priority === priority)
  if (exact) return exact

  // Category match only
  const catMatch = policies.find((p) => p.category === category && !p.priority)
  if (catMatch) return catMatch

  // Priority match only
  const priMatch = policies.find((p) => !p.category && p.priority === priority)
  if (priMatch) return priMatch

  // Catch-all (both null)
  const catchAll = policies.find((p) => !p.category && !p.priority)
  return catchAll ?? null
}
