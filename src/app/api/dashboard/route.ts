import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { checkSLABreach } from '@/lib/sla'
import { subDays, format, startOfDay } from 'date-fns'

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const [allActiveRequests, resolvedThisMonth, recentActivity] = await Promise.all([
    prisma.request.findMany({
      where: { status: { notIn: ['CLOSED'] } },
      include: { slaPolicy: true, createdBy: true, assignedTo: true },
    }),
    prisma.request.findMany({
      where: {
        status: 'RESOLVED',
        resolvedAt: { gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1) },
      },
    }),
    prisma.auditLog.findMany({
      take: 10,
      orderBy: { createdAt: 'desc' },
      include: { user: true, request: true },
    }),
  ])

  const openCount = allActiveRequests.filter((r) => r.status === 'OPEN').length
  const inProgressCount = allActiveRequests.filter((r) => r.status === 'IN_PROGRESS').length
  const breachedRequests = allActiveRequests.filter((r) => checkSLABreach(r))
  const withSLA = allActiveRequests.filter((r) => r.slaPolicy)
  const slaHealthPercent =
    withSLA.length === 0
      ? 100
      : Math.round(((withSLA.length - breachedRequests.length) / withSLA.length) * 100)

  const avgResolutionMinutes =
    resolvedThisMonth.length === 0
      ? 0
      : Math.round(
          resolvedThisMonth.reduce((sum, r) => {
            if (!r.resolvedAt) return sum
            return sum + (new Date(r.resolvedAt).getTime() - new Date(r.createdAt).getTime())
          }, 0) /
            resolvedThisMonth.length /
            60000
        )

  // Chart data: last 7 days
  const chartData = []
  for (let i = 6; i >= 0; i--) {
    const day = subDays(new Date(), i)
    const dayStart = startOfDay(day)
    const dayEnd = new Date(dayStart.getTime() + 86400000)
    const [created, resolved] = await Promise.all([
      prisma.request.count({ where: { createdAt: { gte: dayStart, lt: dayEnd } } }),
      prisma.request.count({
        where: { resolvedAt: { gte: dayStart, lt: dayEnd } },
      }),
    ])
    chartData.push({ date: format(day, 'EEE'), created, resolved })
  }

  return NextResponse.json({
    openCount,
    inProgressCount,
    breachedCount: breachedRequests.length,
    slaHealthPercent,
    avgResolutionMinutes,
    chartData,
    breachedRequests: breachedRequests.slice(0, 10).map((r) => ({
      id: r.id,
      title: r.title,
      priority: r.priority,
      createdAt: r.createdAt,
      slaPolicy: r.slaPolicy,
    })),
    recentActivity: recentActivity.map((log) => ({
      ...log,
      oldValue: log.oldValue ? JSON.parse(log.oldValue) : null,
      newValue: log.newValue ? JSON.parse(log.newValue) : null,
    })),
  })
}
