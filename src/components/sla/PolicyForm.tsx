'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { formatDuration } from '@/lib/utils'
import { Loader2 } from 'lucide-react'

const CATEGORIES = ['IT_SUPPORT', 'HR', 'FACILITIES', 'FINANCE', 'SECURITY', 'OTHER']
const PRIORITIES = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW']
const CATEGORY_LABELS: Record<string, string> = {
  IT_SUPPORT: 'IT Support', HR: 'HR', FACILITIES: 'Facilities',
  FINANCE: 'Finance', SECURITY: 'Security', OTHER: 'Other',
}

interface PolicyData {
  id?: string
  name?: string
  description?: string
  category?: string | null
  priority?: string | null
  responseTimeMin?: number
  resolutionTimeMin?: number
  isActive?: boolean
}

export function PolicyForm({ initial }: { initial?: PolicyData }) {
  const router = useRouter()
  const [name, setName] = useState(initial?.name ?? '')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [category, setCategory] = useState(initial?.category ?? '')
  const [priority, setPriority] = useState(initial?.priority ?? '')
  const [responseTime, setResponseTime] = useState(String(initial?.responseTimeMin ?? ''))
  const [resolutionTime, setResolutionTime] = useState(String(initial?.resolutionTimeMin ?? ''))
  const [isActive, setIsActive] = useState(initial?.isActive ?? true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const isEdit = Boolean(initial?.id)

  const handleSubmit = async () => {
    if (!name || !responseTime || !resolutionTime) {
      setError('Name, response time, and resolution time are required.')
      return
    }
    if (parseInt(responseTime) >= parseInt(resolutionTime)) {
      setError('Response time must be less than resolution time.')
      return
    }
    setSubmitting(true)
    setError('')
    try {
      const url = isEdit ? `/api/sla/${initial!.id}` : '/api/sla'
      const method = isEdit ? 'PATCH' : 'POST'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name, description, category: category || null, priority: priority || null,
          responseTimeMin: parseInt(responseTime), resolutionTimeMin: parseInt(resolutionTime),
          isActive,
        }),
      })
      if (!res.ok) throw new Error('Failed to save')
      router.push('/sla')
      router.refresh()
    } catch {
      setError('Something went wrong. Please try again.')
      setSubmitting(false)
    }
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-5">
        <div>
          <label className="text-sm font-medium text-slate-700 block mb-1.5">Name <span className="text-red-400">*</span></label>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. IT Support — High Priority" />
        </div>
        <div>
          <label className="text-sm font-medium text-slate-700 block mb-1.5">Description</label>
          <Textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Optional description of when this policy applies" rows={2} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium text-slate-700 block mb-1.5">Applies to Category</label>
            <select
              className="w-full h-9 rounded-md border border-slate-200 px-3 text-sm bg-white text-slate-700"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="">All Categories</option>
              {CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>)}
            </select>
          </div>
          <div>
            <label className="text-sm font-medium text-slate-700 block mb-1.5">Applies to Priority</label>
            <select
              className="w-full h-9 rounded-md border border-slate-200 px-3 text-sm bg-white text-slate-700"
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
            >
              <option value="">All Priorities</option>
              {PRIORITIES.map((p) => <option key={p} value={p}>{p.charAt(0) + p.slice(1).toLowerCase()}</option>)}
            </select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium text-slate-700 block mb-1.5">Response Time <span className="text-red-400">*</span></label>
            <div className="flex gap-2 items-center">
              <Input
                type="number"
                min="1"
                value={responseTime}
                onChange={(e) => setResponseTime(e.target.value)}
                placeholder="30"
              />
              <span className="text-sm text-slate-500 shrink-0">minutes</span>
            </div>
            {responseTime && <p className="text-xs text-slate-400 mt-1">{formatDuration(parseInt(responseTime))}</p>}
          </div>
          <div>
            <label className="text-sm font-medium text-slate-700 block mb-1.5">Resolution Time <span className="text-red-400">*</span></label>
            <div className="flex gap-2 items-center">
              <Input
                type="number"
                min="1"
                value={resolutionTime}
                onChange={(e) => setResolutionTime(e.target.value)}
                placeholder="480"
              />
              <span className="text-sm text-slate-500 shrink-0">minutes</span>
            </div>
            {resolutionTime && <p className="text-xs text-slate-400 mt-1">{formatDuration(parseInt(resolutionTime))}</p>}
          </div>
        </div>

        {isEdit && (
          <div className="flex items-center gap-3">
            <label className="text-sm font-medium text-slate-700">Active</label>
            <label className="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} className="sr-only" />
              <div className={`w-9 h-5 rounded-full transition-colors ${isActive ? 'bg-green-500' : 'bg-slate-200'}`}>
                <div className={`w-4 h-4 rounded-full bg-white shadow-sm transition-transform mt-0.5 ${isActive ? 'translate-x-4 ml-0.5' : 'translate-x-0.5'}`} />
              </div>
            </label>
          </div>
        )}

        {/* Live Preview */}
        {(responseTime || resolutionTime) && (
          <div className="bg-slate-50 rounded-lg border border-slate-200 p-4 text-sm text-slate-600 space-y-1">
            <p className="font-medium text-slate-700">Policy Preview</p>
            <p>First response required within: <strong>{responseTime ? formatDuration(parseInt(responseTime)) : '—'}</strong></p>
            <p>Resolution required within: <strong>{resolutionTime ? formatDuration(parseInt(resolutionTime)) : '—'}</strong></p>
            <p>
              Applies to:{' '}
              <strong>
                {category ? CATEGORY_LABELS[category] : 'all categories'} /{' '}
                {priority ? priority.toLowerCase() : 'all priorities'}
              </strong>
            </p>
          </div>
        )}

        {error && <p className="text-sm text-red-600">{error}</p>}

        <div className="flex justify-between pt-2">
          <Button variant="outline" onClick={() => router.push('/sla')}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={submitting}>
            {submitting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
            {isEdit ? 'Save Changes' : 'Create Policy'}
          </Button>
        </div>
      </div>
    </div>
  )
}
