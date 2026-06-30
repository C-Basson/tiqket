'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Monitor, Users, Building2, DollarSign, Shield, HelpCircle, Flame, ArrowUp, Minus, ArrowDown, ChevronRight, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { cn, formatDuration } from '@/lib/utils'

const CATEGORIES = [
  { value: 'IT_SUPPORT', label: 'IT Support', desc: 'Hardware, software, connectivity', icon: Monitor, color: 'text-blue-500' },
  { value: 'HR', label: 'HR', desc: 'HR processes, payroll, policies', icon: Users, color: 'text-purple-500' },
  { value: 'FACILITIES', label: 'Facilities', desc: 'Office, maintenance, equipment', icon: Building2, color: 'text-orange-500' },
  { value: 'FINANCE', label: 'Finance', desc: 'Expenses, billing, procurement', icon: DollarSign, color: 'text-green-500' },
  { value: 'SECURITY', label: 'Security', desc: 'Access, incidents, compliance', icon: Shield, color: 'text-red-500' },
  { value: 'OTHER', label: 'Other', desc: 'Anything else', icon: HelpCircle, color: 'text-slate-400' },
]

const PRIORITIES = [
  { value: 'CRITICAL', label: 'Critical', desc: 'System down, blocking all work. Immediate response needed.', icon: Flame, color: 'border-red-200 bg-red-50', selected: 'border-red-400 bg-red-50 ring-2 ring-red-200' },
  { value: 'HIGH', label: 'High', desc: 'Significant impact. Needs attention today.', icon: ArrowUp, color: 'border-orange-200 bg-orange-50', selected: 'border-orange-400 bg-orange-50 ring-2 ring-orange-200' },
  { value: 'MEDIUM', label: 'Medium', desc: 'Moderate impact. Within a few days is acceptable.', icon: Minus, color: 'border-yellow-200 bg-yellow-50', selected: 'border-yellow-400 bg-yellow-50 ring-2 ring-yellow-200' },
  { value: 'LOW', label: 'Low', desc: 'Minor inconvenience. Handle when convenient.', icon: ArrowDown, color: 'border-teal-200 bg-teal-50', selected: 'border-teal-400 bg-teal-50 ring-2 ring-teal-200' },
]

interface SLAPreview {
  name: string
  responseTimeMin: number
  resolutionTimeMin: number
}

export function RequestForm() {
  const router = useRouter()
  const [step, setStep] = useState(1)
  const [category, setCategory] = useState('')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState('')
  const [slaPreview, setSlaPreview] = useState<SLAPreview | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const loadSLAPreview = async (cat: string, pri: string) => {
    if (!cat || !pri) return
    const res = await fetch(`/api/sla/preview?category=${cat}&priority=${pri}`)
    const data = await res.json()
    setSlaPreview(data)
  }

  const handleCategorySelect = (val: string) => {
    setCategory(val)
    if (priority) loadSLAPreview(val, priority)
  }

  const handlePrioritySelect = (val: string) => {
    setPriority(val)
    if (category) loadSLAPreview(category, val)
  }

  const handleSubmit = async () => {
    setSubmitting(true)
    setError('')
    try {
      const res = await fetch('/api/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, description, category, priority }),
      })
      if (!res.ok) throw new Error('Failed to create request')
      const data = await res.json()
      router.push(`/requests/${data.id}`)
    } catch {
      setError('Something went wrong. Please try again.')
      setSubmitting(false)
    }
  }

  const steps = ['Category', 'Details', 'Priority', 'Review']

  return (
    <div className="max-w-2xl mx-auto">
      {/* Step progress */}
      <div className="flex items-center mb-8">
        {steps.map((s, i) => (
          <div key={s} className="flex items-center flex-1">
            <div className="flex items-center gap-2">
              <div
                className={cn(
                  'w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold border-2',
                  i + 1 < step && 'bg-blue-500 border-blue-500 text-white',
                  i + 1 === step && 'border-blue-500 text-blue-500 bg-white',
                  i + 1 > step && 'border-slate-200 text-slate-400 bg-white'
                )}
              >
                {i + 1 < step ? '✓' : i + 1}
              </div>
              <span className={cn('text-sm', i + 1 === step ? 'font-medium text-slate-800' : 'text-slate-400')}>{s}</span>
            </div>
            {i < steps.length - 1 && (
              <div className={cn('flex-1 h-0.5 mx-3', i + 1 < step ? 'bg-blue-500' : 'bg-slate-200')} />
            )}
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
        {/* Step 1: Category */}
        {step === 1 && (
          <div>
            <h2 className="text-xl font-semibold text-slate-900 mb-1">What type of help do you need?</h2>
            <p className="text-sm text-slate-500 mb-6">Select the category that best describes your request</p>
            <div className="grid grid-cols-3 gap-3">
              {CATEGORIES.map((cat) => {
                const Icon = cat.icon
                return (
                  <button
                    key={cat.value}
                    onClick={() => handleCategorySelect(cat.value)}
                    className={cn(
                      'flex flex-col items-center gap-2.5 p-4 rounded-xl border-2 text-center transition-all hover:scale-105',
                      category === cat.value
                        ? 'border-blue-400 bg-blue-50 ring-2 ring-blue-200'
                        : 'border-slate-200 hover:border-slate-300'
                    )}
                  >
                    <Icon className={cn('w-8 h-8', cat.color)} />
                    <div>
                      <p className="text-sm font-semibold text-slate-800">{cat.label}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{cat.desc}</p>
                    </div>
                  </button>
                )
              })}
            </div>
            <div className="mt-6 flex justify-end">
              <Button disabled={!category} onClick={() => setStep(2)}>
                Next <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
          </div>
        )}

        {/* Step 2: Details */}
        {step === 2 && (
          <div>
            <h2 className="text-xl font-semibold text-slate-900 mb-1">Describe your request</h2>
            <p className="text-sm text-slate-500 mb-6">Provide as much detail as possible to help us assist you faster</p>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-slate-700 block mb-1.5">
                  Title <span className="text-red-400">*</span>
                </label>
                <div className="relative">
                  <Input
                    value={title}
                    onChange={(e) => setTitle(e.target.value.slice(0, 200))}
                    placeholder="Brief summary of your request"
                    maxLength={200}
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">
                    {title.length}/200
                  </span>
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 block mb-1.5">
                  Description <span className="text-red-400">*</span>
                </label>
                <div className="relative">
                  <Textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value.slice(0, 2000))}
                    placeholder="Explain what's happening, what you've tried, and what you need..."
                    rows={6}
                    maxLength={2000}
                  />
                  <span className="absolute right-3 bottom-3 text-xs text-slate-400">
                    {description.length}/2000
                  </span>
                </div>
              </div>
            </div>
            <div className="mt-6 flex justify-between">
              <Button variant="outline" onClick={() => setStep(1)}>Back</Button>
              <Button
                disabled={!title.trim() || description.trim().length < 20}
                onClick={() => setStep(3)}
              >
                Next <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
          </div>
        )}

        {/* Step 3: Priority */}
        {step === 3 && (
          <div>
            <h2 className="text-xl font-semibold text-slate-900 mb-1">How urgent is this?</h2>
            <p className="text-sm text-slate-500 mb-6">Choose the priority level that best matches your situation</p>
            <div className="space-y-3">
              {PRIORITIES.map((pri) => {
                const Icon = pri.icon
                return (
                  <button
                    key={pri.value}
                    onClick={() => handlePrioritySelect(pri.value)}
                    className={cn(
                      'w-full flex items-center gap-4 p-4 rounded-xl border-2 text-left transition-all',
                      priority === pri.value ? pri.selected : `${pri.color} hover:opacity-80`
                    )}
                  >
                    <Icon className="w-5 h-5 shrink-0 text-slate-600" />
                    <div>
                      <p className="text-sm font-semibold text-slate-800">{pri.label}</p>
                      <p className="text-xs text-slate-600 mt-0.5">{pri.desc}</p>
                    </div>
                  </button>
                )
              })}
            </div>

            {slaPreview && (
              <div className="mt-4 p-3 bg-slate-50 rounded-lg border border-slate-200 flex items-start gap-2">
                <span className="text-slate-400 text-sm">ℹ</span>
                <div className="text-sm text-slate-600">
                  <strong>Matched SLA: {slaPreview.name}</strong>
                  <br />
                  Response within {formatDuration(slaPreview.responseTimeMin)} · Resolved within {formatDuration(slaPreview.resolutionTimeMin)}
                </div>
              </div>
            )}

            <div className="mt-6 flex justify-between">
              <Button variant="outline" onClick={() => setStep(2)}>Back</Button>
              <Button disabled={!priority} onClick={() => setStep(4)}>
                Next <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
          </div>
        )}

        {/* Step 4: Review */}
        {step === 4 && (
          <div>
            <h2 className="text-xl font-semibold text-slate-900 mb-1">Review your request</h2>
            <p className="text-sm text-slate-500 mb-6">Check the details before submitting</p>
            <div className="space-y-3 bg-slate-50 rounded-xl p-4 text-sm">
              <div className="flex gap-3">
                <span className="text-slate-500 w-24 shrink-0">Category</span>
                <span className="font-medium text-slate-800">{CATEGORIES.find((c) => c.value === category)?.label}</span>
              </div>
              <div className="flex gap-3">
                <span className="text-slate-500 w-24 shrink-0">Priority</span>
                <span className="font-medium text-slate-800">{PRIORITIES.find((p) => p.value === priority)?.label}</span>
              </div>
              <div className="flex gap-3">
                <span className="text-slate-500 w-24 shrink-0">Title</span>
                <span className="font-medium text-slate-800">{title}</span>
              </div>
              <div className="flex gap-3">
                <span className="text-slate-500 w-24 shrink-0">Description</span>
                <span className="text-slate-700 whitespace-pre-wrap">{description}</span>
              </div>
              {slaPreview && (
                <div className="flex gap-3">
                  <span className="text-slate-500 w-24 shrink-0">SLA</span>
                  <span className="text-slate-700">{slaPreview.name} — resolve within {formatDuration(slaPreview.resolutionTimeMin)}</span>
                </div>
              )}
            </div>
            {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
            <div className="mt-6 flex justify-between">
              <Button variant="outline" onClick={() => setStep(3)}>Back</Button>
              <Button onClick={handleSubmit} disabled={submitting}>
                {submitting ? <><Loader2 className="w-4 h-4 animate-spin mr-2" />Submitting...</> : 'Submit Request'}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
