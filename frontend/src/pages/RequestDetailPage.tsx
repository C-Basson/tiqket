import { useEffect, useRef, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import api from '@/services/api'
import { StatusBadge } from '@/components/requests/StatusBadge'
import { PriorityChip } from '@/components/requests/PriorityChip'
import { SLACountdown } from '@/components/requests/SLACountdown'
import { getSLAConsumedPercent, getSLADeadline } from '@/lib/sla'
import { formatDateTime, formatRelative, formatFileSize, initials } from '@/lib/utils'
import { ACTION_LABELS, STATUS_TRANSITIONS, TRANSITION_LABELS, MAX_ATTACHMENT_SIZE, PRIORITY_CONFIG } from '@/lib/constants'
import { useAuth } from '@/contexts/AuthContext'
import { useSocket } from '@/hooks/useSocket'
import { ArrowLeft, Lock, Paperclip, Image, FileText, FileSpreadsheet, Archive, Download, Trash2, Loader2 } from 'lucide-react'

function fileIconFor(mime: string) {
  if (mime.startsWith('image/')) return Image
  if (mime.includes('spreadsheet') || mime === 'application/vnd.ms-excel') return FileSpreadsheet
  if (mime === 'application/zip') return Archive
  return FileText
}

export function RequestDetailPage() {
  const { id } = useParams()
  const { user, canAccess } = useAuth()
  const [request, setRequest] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [comment, setComment] = useState('')
  const [isInternal, setIsInternal] = useState(false)
  const [transitioning, setTransitioning] = useState<string | null>(null)
  const [statusError, setStatusError] = useState<string | null>(null)
  const [updatingPriority, setUpdatingPriority] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const isAgent = canAccess(300)

  function load() {
    return api.get(`/requests/${id}`)
      .then((res: any) => setRequest(res.data))
      .catch((err: any) => console.error('Failed to load request', err))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [id])
  useSocket((event, data: any) => {
    if (['ticket:updated', 'ticket:status_changed', 'ticket:comment_added', 'ticket:attachment_added', 'ticket:attachment_deleted'].includes(event) && data?.request_id === id) load()
  })

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (file.size > MAX_ATTACHMENT_SIZE) {
      setUploadError(`File exceeds the ${MAX_ATTACHMENT_SIZE / (1024 * 1024)}MB limit`)
      return
    }
    setUploadError(null)
    setUploading(true)
    const form = new FormData()
    form.append('file', file)
    try {
      await api.post(`/requests/${id}/attachments`, form)
      load()
    } catch (err: any) {
      setUploadError(err?.error || 'Upload failed')
    } finally {
      setUploading(false)
    }
  }

  async function downloadAttachment(att: any) {
    const blob: Blob = await api.get(`/requests/${id}/attachments/${att.id}`, { responseType: 'blob' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = att.original_name
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  async function deleteAttachment(attId: string) {
    if (!confirm('Delete this attachment?')) return
    await api.delete(`/requests/${id}/attachments/${attId}`)
    load()
  }

  async function changeStatus(newStatus: string) {
    setTransitioning(newStatus); setStatusError(null)
    try {
      await api.patch(`/requests/${id}/status`, { status: newStatus })
    } catch (err: any) {
      setStatusError(err?.error || 'Failed to change status')
    } finally {
      await load() // resync with the server either way — a failure here often means our local status was stale
      setTransitioning(null)
    }
  }

  async function changePriority(newPriority: string) {
    setUpdatingPriority(true); setStatusError(null)
    try {
      await api.patch(`/requests/${id}`, { priority: newPriority })
    } catch (err: any) {
      setStatusError(err?.error || 'Failed to update priority')
    } finally {
      await load()
      setUpdatingPriority(false)
    }
  }

  async function submitComment(e: React.FormEvent) {
    e.preventDefault()
    if (!comment.trim()) return
    await api.post(`/requests/${id}/comments`, { content: comment, is_internal: isInternal })
    setComment(''); load()
  }

  if (loading) return <div className="text-slate-500 text-sm">Loading…</div>
  if (!request) return <div className="text-red-500 text-sm">Request not found</div>

  const slaConsumed = getSLAConsumedPercent(request)
  const { resolutionDeadline } = getSLADeadline(request)
  const allowedTransitions = STATUS_TRANSITIONS[request.status] || []

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <Link to="/requests" className="text-slate-400 hover:text-slate-600"><ArrowLeft className="w-4 h-4" /></Link>
        <h1 className="text-xl font-bold text-slate-900 flex-1 truncate">{request.title}</h1>
        <SLACountdown request={request} />
      </div>

      <div className="flex gap-5 items-start">
        <div className="flex-1 space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-soft divide-y divide-slate-100">
            {request.slaPolicy && (
              <div className="p-5">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-slate-500 uppercase tracking-wide">SLA — {request.slaPolicy.name}</span>
                  {resolutionDeadline && <span className="text-xs text-slate-400">Resolve by {formatDateTime(resolutionDeadline)}</span>}
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2">
                  <div className={`h-2 rounded-full transition-all ${slaConsumed >= 100 ? 'bg-red-500' : slaConsumed >= 80 ? 'bg-amber-500' : 'bg-green-500'}`}
                    style={{ width: `${slaConsumed}%` }} />
                </div>
              </div>
            )}

            <div className="p-5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                  <Paperclip className="w-4 h-4 text-slate-400" />
                  Attachments {request.attachments?.length > 0 && `(${request.attachments.length})`}
                </h3>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="text-xs font-medium text-teal-600 hover:text-teal-700 disabled:opacity-50 flex items-center gap-1.5"
                >
                  {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Paperclip className="w-3.5 h-3.5" />}
                  {uploading ? 'Uploading…' : 'Add file'}
                </button>
                <input ref={fileInputRef} type="file" className="hidden" onChange={handleFileChange} />
              </div>

              {uploadError && <p className="text-xs text-red-600 mt-2">{uploadError}</p>}

              {request.attachments?.length > 0 && (
                <div className="divide-y divide-slate-50 -mx-5 mt-3">
                  {request.attachments.map((att: any) => {
                    const FileIcon = fileIconFor(att.mime_type)
                    const canDelete = isAgent || att.uploaded_by_id === user?.id
                    return (
                      <div key={att.id} className="px-5 py-3 flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-teal-50 text-teal-600 flex items-center justify-center shrink-0">
                          <FileIcon className="w-4 h-4" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-slate-700 truncate">{att.original_name}</p>
                          <p className="text-xs text-slate-400">
                            {formatFileSize(att.size_bytes)} · {att.uploadedBy?.name ?? 'Unknown'} · {formatRelative(att.createdAt)}
                          </p>
                        </div>
                        <button onClick={() => downloadAttachment(att)} title="Download" className="text-slate-400 hover:text-teal-600 transition-colors shrink-0 p-1">
                          <Download className="w-4 h-4" />
                        </button>
                        {canDelete && (
                          <button onClick={() => deleteAttachment(att.id)} title="Delete" className="text-slate-400 hover:text-red-600 transition-colors shrink-0 p-1">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            {isAgent && allowedTransitions.length > 0 && (
              <div className="p-5">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-medium text-slate-500 mr-1">Change status:</span>
                  <span className="mr-1"><StatusBadge status={request.status} /></span>
                  <span className="text-slate-300">→</span>
                  {allowedTransitions.map(s => (
                    <button key={s} onClick={() => changeStatus(s)} disabled={!!transitioning}
                      className="px-3 py-1.5 text-xs font-medium border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 transition-colors">
                      {transitioning === s ? '…' : TRANSITION_LABELS[s] || s}
                    </button>
                  ))}
                </div>
                {statusError && <p className="text-xs text-red-600 mt-2">{statusError}</p>}
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl shadow-soft overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100">
              <h3 className="text-sm font-semibold text-slate-700">Conversation</h3>
            </div>

            <div className="divide-y divide-slate-50">
              {/* The original request is the first message in the thread — everything after it is a reply */}
              <div className="px-5 py-4 flex gap-3">
                <div className="avatar-chip w-7 h-7 rounded-full text-xs">
                  {initials(request.createdBy?.name || '?')}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-slate-700">{request.createdBy?.name}</span>
                    <span className="text-xs bg-teal-50 text-teal-700 px-1.5 py-0.5 rounded font-medium">Request</span>
                    <span className="text-xs text-slate-400">{formatRelative(request.createdAt)}</span>
                  </div>
                  <p className="text-sm text-slate-600 mt-1 whitespace-pre-wrap">{request.description}</p>
                </div>
              </div>

              {(request.comments || []).map((c: any) => (
                <div key={c.id} className={`px-5 py-4 flex gap-3 ${c.is_internal ? 'bg-amber-50/40 border-l-2 border-amber-300' : ''}`}>
                  <div className="avatar-chip w-7 h-7 rounded-full text-xs">
                    {initials(c.author?.name || '?')}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-slate-700">{c.author?.name}</span>
                      {c.is_internal && (
                        <span className="inline-flex items-center gap-1 text-xs bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded font-medium">
                          <Lock className="w-2.5 h-2.5" /> Internal — only agents see this
                        </span>
                      )}
                      <span className="text-xs text-slate-400">{formatRelative(c.createdAt)}</span>
                    </div>
                    <p className="text-sm text-slate-600 mt-1 whitespace-pre-wrap">{c.content}</p>
                  </div>
                </div>
              ))}
            </div>

            <form onSubmit={submitComment} className="px-5 py-4 border-t border-slate-100 space-y-3">
              <textarea value={comment} onChange={e => setComment(e.target.value)}
                rows={3} placeholder="Add a comment…"
                className="input-field w-full text-sm rounded-lg px-3 py-2 resize-none" />
              <div className="flex items-center justify-between">
                {isAgent && (
                  <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                    <input type="checkbox" checked={isInternal} onChange={e => setIsInternal(e.target.checked)} className="rounded" />
                    Only visible to agents (the requester won't see this reply)
                  </label>
                )}
                <button type="submit" disabled={!comment.trim()}
                  className="btn-primary ml-auto px-4 py-1.5 text-sm rounded-lg">
                  Post
                </button>
              </div>
            </form>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl shadow-soft">
            <div className="px-5 py-4 border-b border-slate-100">
              <h3 className="text-sm font-semibold text-slate-700">Activity Timeline</h3>
            </div>
            <div className="px-5 py-3 space-y-3">
              {(request.auditLogs || []).map((log: any) => (
                <div key={log.id} className="flex items-start gap-3">
                  <div className="w-5 h-5 rounded-full bg-slate-200 flex items-center justify-center text-xs text-slate-600 shrink-0 mt-0.5">
                    {log.user?.name?.[0] ?? '?'}
                  </div>
                  <div className="flex-1">
                    <p className="text-xs text-slate-600">
                      <span className="font-medium">{log.user?.name ?? 'System'}</span>
                      {' '}{ACTION_LABELS[log.action] ?? log.action}
                    </p>
                    <p className="text-xs text-slate-400">{formatRelative(log.createdAt)}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="w-64 shrink-0 space-y-3">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-soft space-y-3 text-sm">
            <div><span className="text-slate-400 text-xs block">ID</span><span className="font-mono text-xs text-slate-600 bg-slate-50 px-1.5 py-0.5 rounded">{request.id.slice(0,12)}…</span></div>
            <div><span className="text-slate-400 text-xs block mb-1">Status</span><StatusBadge status={request.status} /></div>
            <div>
              <span className="text-slate-400 text-xs block mb-1">Priority</span>
              {isAgent ? (
                <select value={request.priority} disabled={updatingPriority} onChange={e => changePriority(e.target.value)}
                  className="input-field rounded-lg px-2 py-1.5 text-xs font-medium">
                  {Object.keys(PRIORITY_CONFIG).map(p => <option key={p} value={p}>{PRIORITY_CONFIG[p as keyof typeof PRIORITY_CONFIG].label}</option>)}
                </select>
              ) : (
                <PriorityChip priority={request.priority} />
              )}
              {isAgent && statusError && <p className="text-xs text-red-600 mt-1">{statusError}</p>}
            </div>
            <div><span className="text-slate-400 text-xs block">Category</span><span className="text-slate-700">{request.category.replace('_',' ')}</span></div>
            <div><span className="text-slate-400 text-xs block">Requester</span><span className="text-slate-700">{request.createdBy?.name}</span></div>
            <div><span className="text-slate-400 text-xs block">Assigned To</span><span className="text-slate-700">{request.assignedTo?.name ?? <span className="text-slate-300">Unassigned</span>}</span></div>
            {request.slaPolicy && <div><span className="text-slate-400 text-xs block">SLA Policy</span><Link to={`/sla/${request.slaPolicy.id}`} className="text-teal-600 hover:underline text-xs">{request.slaPolicy.name}</Link></div>}
            <div><span className="text-slate-400 text-xs block">Created</span><span className="text-slate-700 text-xs">{formatDateTime(request.createdAt)}</span></div>
            {request.resolved_at && <div><span className="text-slate-400 text-xs block">Resolved</span><span className="text-slate-700 text-xs">{formatDateTime(request.resolved_at)}</span></div>}
          </div>
        </div>
      </div>
    </div>
  )
}
