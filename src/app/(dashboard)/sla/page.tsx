import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { checkSLABreach } from '@/lib/sla'
import { ComplianceMeter } from '@/components/sla/ComplianceMeter'
import { PolicyTable } from '@/components/sla/PolicyTable'
import { TopBar } from '@/components/layout/TopBar'
import Link from 'next/link'
import { Plus } from 'lucide-react'

export default async function SLAPage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')
  if (session.user.role === 'REQUESTER') redirect('/')

  const policies = await prisma.sLAPolicy.findMany({
    include: {
      requests: {
        where: { status: { notIn: ['CLOSED'] } },
        select: { id: true, status: true, createdAt: true, slaPolicy: true },
      },
    },
    orderBy: { createdAt: 'desc' },
  })

  const withCompliance = policies.map((policy) => {
    const active = policy.requests
    const breached = active.filter((r) => checkSLABreach({ ...r, slaPolicy: policy })).length
    return {
      ...policy,
      activeRequests: active.length,
      breachedRequests: breached,
      compliancePercent:
        active.length === 0 ? 100 : Math.round(((active.length - breached) / active.length) * 100),
    }
  })

  const allActive = withCompliance.reduce((sum, p) => sum + p.activeRequests, 0)
  const allBreached = withCompliance.reduce((sum, p) => sum + p.breachedRequests, 0)
  const overallCompliance =
    allActive === 0 ? 100 : Math.round(((allActive - allBreached) / allActive) * 100)

  return (
    <div className="flex flex-col">
      <TopBar title="SLA Policies" />
      <div className="p-6 space-y-6">
        <div className="flex items-start justify-between gap-6">
          <ComplianceMeter percent={overallCompliance} />
          <div className="flex-1 grid grid-cols-3 gap-4">
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
              <p className="text-sm text-slate-500">Active Policies</p>
              <p className="text-3xl font-bold text-slate-900 mt-1">{policies.filter((p) => p.isActive).length}</p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
              <p className="text-sm text-slate-500">Active Requests</p>
              <p className="text-3xl font-bold text-slate-900 mt-1">{allActive}</p>
            </div>
            <div className={`rounded-xl border shadow-sm p-5 ${allBreached > 0 ? 'bg-red-50 border-red-200' : 'bg-white border-slate-200'}`}>
              <p className="text-sm text-slate-500">Breached</p>
              <p className={`text-3xl font-bold mt-1 ${allBreached > 0 ? 'text-red-700' : 'text-slate-900'}`}>{allBreached}</p>
            </div>
          </div>
          {session.user.role !== 'REQUESTER' && (
            <Link
              href="/sla/new"
              className="flex items-center gap-1.5 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 px-4 py-2 rounded-lg transition-colors shrink-0 h-fit"
            >
              <Plus className="w-4 h-4" />
              New Policy
            </Link>
          )}
        </div>

        <PolicyTable policies={withCompliance} />
      </div>
    </div>
  )
}
