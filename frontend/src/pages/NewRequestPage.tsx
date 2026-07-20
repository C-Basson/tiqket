import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { ArrowLeft, Paperclip, X, Tag, Zap, FileText, Clock, CheckCircle2 } from 'lucide-react'
import api from '@/services/api'
import { useAuth } from '@/contexts/AuthContext'
import { MAX_ATTACHMENT_SIZE, ATTACHMENT_ACCEPT } from '@/lib/constants'
import { formatFileSize, formatDuration } from '@/lib/utils'
import { matchSLAPolicy } from '@/lib/sla'

const HELP_OPTIONS = [
  { value: 'BUG',             label: "Something isn't working (bug or error)" },
  { value: 'FEATURE_REQUEST', label: "I'd like to request a new feature" },
  { value: 'QUESTION',        label: 'I have a question about how something works' },
  { value: 'BILLING',         label: 'Something about my account or billing' },
  { value: 'INTEGRATION',     label: 'I need help with API access or integration' },
  { value: 'OTHER',           label: 'Something else / general question' },
]
const HELP_LABELS: Record<string, string> = Object.fromEntries(HELP_OPTIONS.map(o => [o.value, o.label]))

// Framed around observable impact rather than a self-assessed "urgency" label —
// asking people to rate their own urgency just teaches everyone to say "critical".
// Defaults to the neutral middle option so escalating takes a deliberate choice.
const PRIORITIES = [
  { value: 'CRITICAL', label: "I'm completely blocked and can't work" },
  { value: 'HIGH',     label: 'A key feature is broken, but I have a workaround' },
  { value: 'MEDIUM',   label: "It's a problem, but I can keep working" },
  { value: 'LOW',      label: "It's a minor issue or a suggestion" },
]

function StubRow({ icon: Icon, label, value, right }: { icon: any; label: string; value?: string; right?: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2.5 py-2.5 border-b border-dashed border-slate-200 last:border-b-0">
      <Icon className="w-3.5 h-3.5 text-slate-300 mt-0.5 shrink-0" />
      <span className="text-xs font-medium text-slate-400 w-[72px] shrink-0 pt-px">{label}</span>
      {right ?? <span className="text-sm font-medium text-slate-700 text-right ml-auto">{value}</span>}
    </div>
  )
}

export function NewRequestPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('')
  const [priority, setPriority] = useState('MEDIUM')
  const [description, setDescription] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [fileError, setFileError] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)
  const isImage = file?.type.startsWith('image/') ?? false
  const fileUrl = useMemo(() => (file && isImage ? URL.createObjectURL(file) : null), [file, isImage])
  useEffect(() => () => { if (fileUrl) URL.revokeObjectURL(fileUrl) }, [fileUrl])
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [policies, setPolicies] = useState<any[]>([])
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => { api.get('/sla').then((res: any) => setPolicies(res.data)) }, [])

  // Pre-fill from the logged-in account — these fields are just a confirmation
  // of who's submitting; the account (via the auth token) is still the source
  // of truth for created_by_id, nothing here is sent to the backend separately.
  useEffect(() => {
    if (!user) return
    const [first, ...rest] = user.name.trim().split(' ')
    setFirstName(first ?? '')
    setLastName(rest.join(' '))
    setEmail(user.email ?? '')
  }, [user])

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = e.target.files?.[0]
    e.target.value = ''
    if (!picked) return
    if (picked.size > MAX_ATTACHMENT_SIZE) {
      setFileError(`File exceeds the ${MAX_ATTACHMENT_SIZE / (1024 * 1024)}MB limit`)
      return
    }
    setFileError('')
    setFile(picked)
  }

  const canSubmit = title.trim() && category && priority && description.length >= 20
  const matchedPolicy = category && priority ? matchSLAPolicy(policies, category, priority) : null

  async function submit() {
    if (!canSubmit) return
    setSubmitting(true); setError('')
    try {
      const res: any = await api.post('/requests', { title, description, category, priority })
      if (file) {
        const form = new FormData()
        form.append('file', file)
        try { await api.post(`/requests/${res.data.id}/attachments`, form) }
        catch { /* request already created — user can retry the attachment from the request page */ }
      }
      navigate(`/requests/${res.data.id}`)
    } catch (err: any) {
      setError(err.error || 'Failed to submit')
      setSubmitting(false)
    }
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Link to="/requests" className="text-slate-400 hover:text-slate-600"><ArrowLeft className="w-4 h-4" /></Link>
        <h1 className="text-xl font-bold text-slate-900">New Request</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1.6fr_1fr] gap-6 items-start">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-soft space-y-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-800">Need a hand with something?</h2>
            <p className="text-sm text-slate-500 mt-0.5">Tell us what's going on — an agent will pick it up from here.</p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Name</label>
              <input value={firstName} onChange={e => setFirstName(e.target.value)}
                className="input-field w-full rounded-lg px-3 py-2.5 text-sm"
                placeholder="First name" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Surname</label>
              <input value={lastName} onChange={e => setLastName(e.target.value)}
                className="input-field w-full rounded-lg px-3 py-2.5 text-sm"
                placeholder="Last name" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Email</label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)}
              className="input-field w-full rounded-lg px-3 py-2.5 text-sm"
              placeholder="you@example.com" />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Title <span className="text-red-500">*</span></label>
            <input value={title} onChange={e => setTitle(e.target.value)} maxLength={200}
              className="input-field w-full rounded-lg px-3 py-2.5 text-sm"
              placeholder="Brief summary of the issue" />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">What do you need help with? <span className="text-red-500">*</span></label>
            <select value={category} onChange={e => setCategory(e.target.value)}
              className="input-field w-full rounded-lg px-3 py-2.5 text-sm">
              <option value="">Select…</option>
              {HELP_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>

          {category && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">How is this affecting you?</label>
              <select value={priority} onChange={e => setPriority(e.target.value)}
                className="input-field w-full rounded-lg px-3 py-2.5 text-sm">
                {PRIORITIES.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
              </select>
              <p className="text-xs text-slate-400 mt-1">Our team reviews every request and may adjust this after triage.</p>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Details <span className="text-red-500">*</span></label>
            <textarea value={description} onChange={e => setDescription(e.target.value)} rows={5} maxLength={2000}
              className="input-field w-full rounded-lg px-3 py-2.5 text-sm resize-none"
              placeholder="Describe what's happening, what you expected, and anything else useful…" />
            <div className="flex items-center justify-between mt-1">
              <p className={`text-xs ${description.length < 20 ? 'text-amber-600' : 'text-slate-400'}`}>
                {description.length < 20 ? `${20 - description.length} more characters needed` : 'Looks good'}
              </p>
              <p className="text-xs text-slate-400">{description.length}/2000</p>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Screenshot (optional)</label>
            {!file ? (
              <button type="button" onClick={() => fileInputRef.current?.click()}
                className="w-full flex items-center justify-center gap-2 border border-dashed border-slate-300 rounded-lg px-3 py-3 text-sm text-slate-500 hover:border-teal-400 hover:text-teal-600 transition-colors">
                <Paperclip className="w-4 h-4" /> Attach a screenshot or file
              </button>
            ) : (
              <div className="flex items-center gap-3 border border-slate-200 rounded-lg px-3 py-2.5">
                {fileUrl ? (
                  <button type="button" onClick={() => setLightboxOpen(true)} className="shrink-0" title="Open full size">
                    <img src={fileUrl} alt={file.name} className="w-10 h-10 rounded-md object-cover border border-slate-200 hover:opacity-80 transition-opacity" />
                  </button>
                ) : (
                  <Paperclip className="w-4 h-4 text-slate-400 shrink-0" />
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-slate-700 truncate">{file.name}</p>
                  <p className="text-xs text-slate-400">{formatFileSize(file.size)}</p>
                </div>
                <button type="button" onClick={() => setFile(null)} className="text-slate-400 hover:text-red-600 shrink-0">
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}
            <input ref={fileInputRef} type="file" className="hidden" accept={ATTACHMENT_ACCEPT} onChange={handleFileChange} />
            {fileError && <p className="text-xs text-red-600 mt-1">{fileError}</p>}
          </div>

          {error && <p className="text-red-500 text-sm">{error}</p>}

          <button onClick={submit} disabled={!canSubmit || submitting}
            className="btn-primary w-full py-2.5 rounded-lg text-sm">
            {submitting ? 'Submitting…' : 'Log Request'}
          </button>
        </div>

        <div className="lg:sticky lg:top-6">
          <div className="ticket-stub bg-white border border-slate-200 rounded-2xl shadow-soft p-6 pt-7">
            <div className="flex items-center justify-between mb-2">
              <p className="text-[11px] font-semibold text-slate-400 tracking-widest uppercase">What to expect</p>
              {category && (
                <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-full bg-teal-50 text-teal-700">
                  <span className="w-1.5 h-1.5 rounded-full bg-teal-500" />
                  New
                </span>
              )}
            </div>
            <p className="text-lg font-bold text-slate-900 mb-4 truncate">{title.trim() || 'Not yet submitted'}</p>

            {!category && !title.trim() && !description.trim() ? (
              <p className="text-sm text-slate-400">Fill in the form and we'll show what to expect here.</p>
            ) : (
              <>
                <div>
                  {category && <StubRow icon={Tag} label="Category" value={HELP_LABELS[category]} />}
                  {category && priority && (
                    <StubRow icon={Zap} label="Impact" value={PRIORITIES.find(p => p.value === priority)?.label ?? ''} />
                  )}
                  {description.trim() && (
                    <StubRow icon={FileText} label="Details" value={description.length > 80 ? description.slice(0, 80) + '…' : description} />
                  )}
                  {file && (
                    <StubRow icon={Paperclip} label="Screenshot" right={
                      <div className="flex items-center gap-2 min-w-0 ml-auto">
                        <span className="text-sm font-medium text-slate-700 text-right truncate">{file.name}</span>
                        {fileUrl && (
                          <button type="button" onClick={() => setLightboxOpen(true)} className="shrink-0" title="Open full size">
                            <img src={fileUrl} alt={file.name} className="w-9 h-9 rounded-md object-cover border border-slate-200 hover:opacity-80 transition-opacity" />
                          </button>
                        )}
                      </div>
                    } />
                  )}
                </div>

                {matchedPolicy && (
                  <div className="grid grid-cols-2 gap-3 mt-4 pt-4 border-t border-slate-100">
                    <div className="bg-teal-50/70 rounded-xl p-3">
                      <div className="flex items-center gap-1.5 text-teal-700 mb-1">
                        <Clock className="w-3.5 h-3.5" />
                        <span className="text-[10px] font-semibold uppercase tracking-wide">First response</span>
                      </div>
                      <p className="text-lg font-bold text-teal-800">{formatDuration(matchedPolicy.response_time_min)}</p>
                    </div>
                    <div className="bg-green-50/70 rounded-xl p-3">
                      <div className="flex items-center gap-1.5 text-green-700 mb-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span className="text-[10px] font-semibold uppercase tracking-wide">Resolution</span>
                      </div>
                      <p className="text-lg font-bold text-green-800">{formatDuration(matchedPolicy.resolution_time_min)}</p>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {lightboxOpen && fileUrl && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-6" onClick={() => setLightboxOpen(false)}>
          <button onClick={() => setLightboxOpen(false)} title="Close" className="absolute top-5 right-5 text-white/70 hover:text-white transition-colors">
            <X className="w-7 h-7" />
          </button>
          <img src={fileUrl} alt={file?.name} className="max-w-full max-h-full rounded-lg shadow-2xl" onClick={e => e.stopPropagation()} />
        </div>
      )}
    </div>
  )
}
