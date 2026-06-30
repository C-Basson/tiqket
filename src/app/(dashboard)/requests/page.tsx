import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { RequestTable } from '@/components/requests/RequestTable'
import { RequestFilters } from '@/components/requests/RequestFilters'
import { TopBar } from '@/components/layout/TopBar'
import Link from 'next/link'
import { Plus } from 'lucide-react'
import { Suspense } from 'react'

interface SearchParams {
  status?: string
  priority?: string
  category?: string
  search?: string
  page?: string
  sortBy?: string
  sortDir?: string
}

export default async function RequestsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>
}) {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  const params = await searchParams
  const page = parseInt(params.page ?? '1')
  const limit = 20
  const sortBy = params.sortBy ?? 'createdAt'
  const sortDir = (params.sortDir ?? 'desc') as 'asc' | 'desc'

  const where: Record<string, unknown> = {}
  if (params.status) where.status = params.status
  if (params.priority) where.priority = params.priority
  if (params.category) where.category = params.category
  if (params.search) where.title = { contains: params.search }
  if (session.user.role === 'REQUESTER') where.createdById = session.user.id

  const [total, requests] = await Promise.all([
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

  const data = requests.map((r) => ({
    ...r,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
    resolvedAt: r.resolvedAt?.toISOString() ?? null,
    closedAt: r.closedAt?.toISOString() ?? null,
  }))

  return (
    <div className="flex flex-col">
      <TopBar title="Requests" />
      <div className="p-6">
        <div className="flex items-center justify-between mb-4">
          <p className="text-sm text-slate-500">{total} total requests</p>
          <Link
            href="/requests/new"
            className="flex items-center gap-1.5 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 px-4 py-2 rounded-lg transition-colors"
          >
            <Plus className="w-4 h-4" />
            New Request
          </Link>
        </div>

        <Suspense fallback={null}>
          <RequestFilters />
          <RequestTable
            data={data as Parameters<typeof RequestTable>[0]['data']}
            total={total}
            page={page}
            totalPages={Math.ceil(total / limit)}
          />
        </Suspense>
      </div>
    </div>
  )
}
