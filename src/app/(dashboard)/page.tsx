import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { checkSLABreach } from '@/lib/sla'
import { subDays, format, startOfDay } from 'date-fns'
import { StatsCard } from '@/components/dashboard/StatsCard'
import { SLABreachAlert } from '@/components/dashboard/SLABreachAlert'
import { ActivityFeed } from '@/components/dashboard/ActivityFeed'
import { RequestsChart } from '@/components/dashboard/RequestsChart'
import { Ticket, Shield, Clock, AlertTriangle } from 'lucide-react'
import { formatDuration } from '@/lib/utils'
import Link from 'next/link'
import { TopBar } from '@/components/layout/TopBar'

export default async function DashboardPage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  const [activeRequests, resolvedThisMonth, recentLogs] = await Promise.all([
    prisma.request.findMany({
      where: { status: { notIn: ['CLOSED'] } },
      include: { slaPolicy: true },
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

  const openCount = activeRequests.filter((r) => r.status === 'OPEN').length
  const inProgressCount = activeRequests.filter((r) => r.status === 'IN_PROGRESS').length
  const breachedRequests = activeRequests.filter((r) => checkSLABreach(r))
  const withSLA = activeRequests.filter((r) => r.slaPolicy)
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

  // Chart data
  const chartData = await Promise.all(
    Array.from({ length: 7 }, async (_, i) => {
      const day = subDays(new Date(), 6 - i)
      const dayStart = startOfDay(day)
      const dayEnd = new Date(dayStart.getTime() + 86400000)
      const [created, resolved] = await Promise.all([
        prisma.request.count({ where: { createdAt: { gte: dayStart, lt: dayEnd } } }),
        prisma.request.count({ where: { resolvedAt: { gte: dayStart, lt: dayEnd } } }),
      ])
      return { date: format(day, 'EEE'), created, resolved }
    })
  )

  const allRequests = await prisma.request.findMany({
    where: { id: { in: breachedRequests.map((r) => r.id) } },
    select: { id: true, title: true, priority: true, createdAt: true },
    take: 10,
  })

  return (
    <div className="flex flex-col">
      <TopBar title="Dashboard" />
      <div className="p-6 space-y-6">
        {/* Stats cards */}
        <div className="grid grid-cols-4 gap-4">
          <StatsCard
            title="Open Requests"
            value={openCount + inProgressCount}
            icon={Ticket}
            iconColor="text-blue-600"
            iconBg="bg-blue-50"
            subtitle={`${openCount} open · ${inProgressCount} in progress`}
          />
          <StatsCard
            title="SLA Health"
            value={`${slaHealthPercent}%`}
            icon={Shield}
            iconColor={slaHealthPercent >= 90 ? 'text-green-600' : slaHealthPercent >= 70 ? 'text-amber-600' : 'text-red-600'}
            iconBg={slaHealthPercent >= 90 ? 'bg-green-50' : slaHealthPercent >= 70 ? 'bg-amber-50' : 'bg-red-50'}
            subtitle="of active requests within SLA"
          />
          <StatsCard
            title="Avg. Resolution"
            value={avgResolutionMinutes === 0 ? '—' : formatDuration(avgResolutionMinutes)}
            icon={Clock}
            iconColor="text-purple-600"
            iconBg="bg-purple-50"
            subtitle="this calendar month"
          />
          <StatsCard
            title="Active Breaches"
            value={breachedRequests.length}
            icon={AlertTriangle}
            iconColor={breachedRequests.length > 0 ? 'text-red-600' : 'text-gray-400'}
            iconBg={breachedRequests.length > 0 ? 'bg-red-50' : 'bg-gray-50'}
            alert={breachedRequests.length > 0}
            subtitle={breachedRequests.length > 0 ? 'SLA deadline exceeded' : 'All within SLA'}
          />
        </div>

        {/* Chart + Breach panel */}
        <div className="grid grid-cols-5 gap-4">
          <div className="col-span-3">
            <RequestsChart data={chartData} />
          </div>
          <div className="col-span-2">
            <SLABreachAlert requests={allRequests.map((r) => ({
              ...r,
              createdAt: r.createdAt.toISOString(),
            }))} />
          </div>
        </div>

        {/* Activity feed */}
        <ActivityFeed logs={recentLogs.map((l) => ({
          ...l,
          createdAt: l.createdAt.toISOString(),
          oldValue: l.oldValue ? JSON.parse(l.oldValue) : null,
          newValue: l.newValue ? JSON.parse(l.newValue) : null,
        }))} />

        {/* Quick actions */}
        <div className="flex gap-3">
          <Link
            href="/requests/new"
            className="text-sm text-blue-600 hover:text-blue-700 font-medium px-4 py-2 bg-blue-50 rounded-lg border border-blue-200 hover:bg-blue-100 transition-colors"
          >
            + New Request
          </Link>
          <Link
            href="/requests"
            className="text-sm text-slate-600 hover:text-slate-700 font-medium px-4 py-2 bg-white rounded-lg border border-slate-200 hover:bg-slate-50 transition-colors"
          >
            View All Requests →
          </Link>
        </div>
      </div>
    </div>
  )
}
