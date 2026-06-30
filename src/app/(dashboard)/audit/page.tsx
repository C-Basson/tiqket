import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { TopBar } from '@/components/layout/TopBar'
import { AuditFilters } from '@/components/audit/AuditFilters'
import { AuditTable } from '@/components/audit/AuditTable'
import { Suspense } from 'react'

interface SearchParams {
  entityType?: string
  action?: string
  userId?: string
  dateFrom?: string
  dateTo?: string
  page?: string
}

export default async function AuditPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>
}) {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')
  if (session.user.role !== 'ADMIN') redirect('/')

  const params = await searchParams
  const page = parseInt(params.page ?? '1')
  const limit = 50

  const where: Record<string, unknown> = {}
  if (params.entityType) where.entityType = params.entityType
  if (params.action) where.action = { contains: params.action }
  if (params.userId) where.userId = params.userId
  if (params.dateFrom || params.dateTo) {
    where.createdAt = {
      ...(params.dateFrom ? { gte: new Date(params.dateFrom) } : {}),
      ...(params.dateTo ? { lte: new Date(params.dateTo) } : {}),
    }
  }

  const [total, logs, allUsers] = await Promise.all([
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({
      where,
      include: { user: true, request: true },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.user.findMany({ select: { id: true, name: true }, orderBy: { name: 'asc' } }),
  ])

  const data = logs.map((log) => ({
    ...log,
    createdAt: log.createdAt.toISOString(),
    oldValue: log.oldValue ? JSON.parse(log.oldValue) : null,
    newValue: log.newValue ? JSON.parse(log.newValue) : null,
  }))

  return (
    <div className="flex flex-col">
      <TopBar title="Audit Log" />
      <div className="p-6">
        <div className="mb-4 flex items-center justify-between">
          <p className="text-sm text-slate-500">{total} events total</p>
        </div>
        <Suspense fallback={null}>
          <AuditFilters users={allUsers} />
          <AuditTable
            data={data as Parameters<typeof AuditTable>[0]['data']}
            total={total}
            page={page}
            totalPages={Math.ceil(total / limit)}
          />
        </Suspense>
      </div>
    </div>
  )
}
