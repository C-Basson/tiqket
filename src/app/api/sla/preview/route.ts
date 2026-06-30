import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const category = searchParams.get('category')
  const priority = searchParams.get('priority')

  if (!category || !priority) return NextResponse.json(null)

  const policies = await prisma.sLAPolicy.findMany({ where: { isActive: true } })

  const exact = policies.find((p) => p.category === category && p.priority === priority)
  if (exact) return NextResponse.json(exact)

  const catMatch = policies.find((p) => p.category === category && !p.priority)
  if (catMatch) return NextResponse.json(catMatch)

  const priMatch = policies.find((p) => !p.category && p.priority === priority)
  if (priMatch) return NextResponse.json(priMatch)

  const catchAll = policies.find((p) => !p.category && !p.priority)
  return NextResponse.json(catchAll ?? null)
}
