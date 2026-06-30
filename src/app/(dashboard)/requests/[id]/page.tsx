import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { redirect, notFound } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { TopBar } from '@/components/layout/TopBar'
import { StatusBadge } from '@/components/requests/StatusBadge'
import { PriorityChip } from '@/components/requests/PriorityChip'
import { CategoryBadge } from '@/components/requests/CategoryBadge'
import { SLAProgressBar } from '@/components/requests/SLAProgressBar'
import { StatusWorkflow } from '@/components/requests/StatusWorkflow'
import { CommentThread } from '@/components/requests/CommentThread'
import { CommentInput } from '@/components/requests/CommentInput'
import { RequestTimeline } from '@/components/requests/RequestTimeline'
import { AssigneeSelect } from '@/components/requests/AssigneeSelect'
import { formatDateTime, getInitials } from '@/lib/utils'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

export default async function RequestDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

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
        orderBy: { createdAt: 'asc' },
      },
    },
  })

  if (!request) notFound()

  const visibleComments =
    session.user.role === 'REQUESTER'
      ? request.comments.filter((c) => !c.isInternal)
      : request.comments

  const serialized = {
    ...request,
    createdAt: request.createdAt.toISOString(),
    updatedAt: request.updatedAt.toISOString(),
    resolvedAt: request.resolvedAt?.toISOString() ?? null,
    closedAt: request.closedAt?.toISOString() ?? null,
  }

  const auditLogs = request.auditLogs.map((log) => ({
    ...log,
    createdAt: log.createdAt.toISOString(),
    oldValue: log.oldValue ? JSON.parse(log.oldValue) : null,
    newValue: log.newValue ? JSON.parse(log.newValue) : null,
  }))

  const comments = visibleComments.map((c) => ({
    ...c,
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
  }))

  const canEdit = session.user.role !== 'REQUESTER'

  return (
    <div className="flex flex-col">
      <TopBar title={request.title} />
      <div className="p-6">
        {/* Back link */}
        <Link
          href="/requests"
          className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700 mb-5 w-fit"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Requests
        </Link>

        <div className="flex gap-6">
          {/* Left column */}
          <div className="flex-1 min-w-0 space-y-4">
            {/* SLA Progress */}
            {request.slaPolicy && (
              <SLAProgressBar request={{
                ...serialized,
                slaPolicy: request.slaPolicy,
              }} />
            )}

            {/* Request details */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
              <h1 className="text-xl font-bold text-slate-900 mb-3">{request.title}</h1>
              <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">{request.description}</p>
              <p className="text-xs text-slate-400 mt-4">
                Created by {request.createdBy.name} · {formatDateTime(request.createdAt)}
              </p>
            </div>

            {/* Status workflow */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-3">Status</p>
              <StatusWorkflow
                requestId={id}
                currentStatus={request.status}
                role={session.user.role}
              />
            </div>

            {/* Comments */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
              <p className="text-sm font-semibold text-slate-900 mb-4">
                Comments ({comments.length})
              </p>
              <CommentThread comments={comments} />
              <div className="mt-4 pt-4 border-t border-slate-100">
                <CommentInput requestId={id} />
              </div>
            </div>

            {/* Timeline */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
              <RequestTimeline logs={auditLogs} />
            </div>
          </div>

          {/* Right sidebar */}
          <div className="w-72 shrink-0 space-y-4">
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4">
              <div>
                <p className="text-xs font-medium text-slate-500 uppercase mb-1.5">Request ID</p>
                <span className="font-mono text-xs text-slate-600 bg-slate-100 px-2 py-1 rounded">
                  {id.slice(0, 16)}
                </span>
              </div>

              <div>
                <p className="text-xs font-medium text-slate-500 uppercase mb-1.5">Status</p>
                <StatusBadge status={request.status} />
              </div>

              <div>
                <p className="text-xs font-medium text-slate-500 uppercase mb-1.5">Priority</p>
                <PriorityChip priority={request.priority} />
              </div>

              <div>
                <p className="text-xs font-medium text-slate-500 uppercase mb-1.5">Category</p>
                <CategoryBadge category={request.category} />
              </div>

              <div>
                <p className="text-xs font-medium text-slate-500 uppercase mb-1.5">Requester</p>
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-slate-200 flex items-center justify-center text-slate-600 text-xs font-medium">
                    {getInitials(request.createdBy.name)}
                  </div>
                  <div>
                    <p className="text-sm text-slate-700 font-medium">{request.createdBy.name}</p>
                    <p className="text-xs text-slate-400">{request.createdBy.email}</p>
                  </div>
                </div>
              </div>

              <div>
                <p className="text-xs font-medium text-slate-500 uppercase mb-1.5">Assigned To</p>
                {canEdit ? (
                  <AssigneeSelect
                    requestId={id}
                    currentAssigneeId={request.assignedToId}
                  />
                ) : request.assignedTo ? (
                  <p className="text-sm text-slate-700">{request.assignedTo.name}</p>
                ) : (
                  <p className="text-sm text-slate-400">Unassigned</p>
                )}
              </div>

              {request.slaPolicy && (
                <div>
                  <p className="text-xs font-medium text-slate-500 uppercase mb-1.5">SLA Policy</p>
                  <Link href={`/sla/${request.slaPolicyId}`} className="text-sm text-blue-600 hover:underline">
                    {request.slaPolicy.name}
                  </Link>
                </div>
              )}

              <div className="pt-2 border-t border-slate-100 space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500">Created</span>
                  <span className="text-slate-700">{formatDateTime(request.createdAt)}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-500">Updated</span>
                  <span className="text-slate-700">{formatDateTime(request.updatedAt)}</span>
                </div>
                {request.resolvedAt && (
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-500">Resolved</span>
                    <span className="text-green-600">{formatDateTime(request.resolvedAt)}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
