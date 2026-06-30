'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Pencil, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { formatDuration } from '@/lib/utils'
import { CATEGORY_CONFIG, PRIORITY_CONFIG } from '@/lib/constants'
import { cn } from '@/lib/utils'

interface Policy {
  id: string
  name: string
  category: string | null
  priority: string | null
  responseTimeMin: number
  resolutionTimeMin: number
  isActive: boolean
  activeRequests: number
  breachedRequests: number
  compliancePercent: number
}

export function PolicyTable({ policies }: { policies: Policy[] }) {
  const router = useRouter()
  const [deleting, setDeleting] = useState<string | null>(null)

  const handleToggle = async (id: string, isActive: boolean) => {
    await fetch(`/api/sla/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive }),
    })
    router.refresh()
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Deactivate this SLA policy? Existing requests will keep their deadline.')) return
    setDeleting(id)
    await fetch(`/api/sla/${id}`, { method: 'DELETE' })
    setDeleting(null)
    router.refresh()
  }

  const thClass = 'px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider'

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <th className={thClass}>Name</th>
              <th className={thClass}>Category</th>
              <th className={thClass}>Priority</th>
              <th className={thClass}>Response</th>
              <th className={thClass}>Resolution</th>
              <th className={thClass}>Active Req.</th>
              <th className={thClass}>Compliance</th>
              <th className={thClass}>Status</th>
              <th className={thClass}>Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {policies.length === 0 ? (
              <tr>
                <td colSpan={9} className="text-center py-12 text-slate-500 text-sm">No SLA policies yet</td>
              </tr>
            ) : (
              policies.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3">
                    <span className="text-sm font-medium text-slate-800">{p.name}</span>
                  </td>
                  <td className="px-4 py-3 text-sm text-slate-600">
                    {p.category ? CATEGORY_CONFIG[p.category as keyof typeof CATEGORY_CONFIG]?.label ?? p.category : <span className="text-slate-400">All</span>}
                  </td>
                  <td className="px-4 py-3 text-sm text-slate-600">
                    {p.priority ? PRIORITY_CONFIG[p.priority as keyof typeof PRIORITY_CONFIG]?.label ?? p.priority : <span className="text-slate-400">All</span>}
                  </td>
                  <td className="px-4 py-3 text-sm text-slate-600">{formatDuration(p.responseTimeMin)}</td>
                  <td className="px-4 py-3 text-sm text-slate-600">{formatDuration(p.resolutionTimeMin)}</td>
                  <td className="px-4 py-3 text-sm text-slate-600">{p.activeRequests}</td>
                  <td className="px-4 py-3">
                    <span className={cn(
                      'px-2 py-1 rounded-full text-xs font-semibold',
                      p.compliancePercent >= 90 ? 'bg-green-100 text-green-700' :
                      p.compliancePercent >= 70 ? 'bg-amber-100 text-amber-700' :
                      'bg-red-100 text-red-700'
                    )}>
                      {p.compliancePercent}%
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={p.isActive}
                        onChange={(e) => handleToggle(p.id, e.target.checked)}
                        className="sr-only"
                      />
                      <div className={cn(
                        'w-9 h-5 rounded-full transition-colors',
                        p.isActive ? 'bg-green-500' : 'bg-slate-200'
                      )}>
                        <div className={cn(
                          'w-4 h-4 rounded-full bg-white shadow-sm transition-transform mt-0.5',
                          p.isActive ? 'translate-x-4 ml-0.5' : 'translate-x-0.5'
                        )} />
                      </div>
                    </label>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      <Link href={`/sla/${p.id}`}>
                        <Button size="sm" variant="ghost" className="h-7 w-7 p-0">
                          <Pencil className="w-3.5 h-3.5" />
                        </Button>
                      </Link>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 w-7 p-0 text-red-400 hover:text-red-600"
                        onClick={() => handleDelete(p.id)}
                        disabled={deleting === p.id}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
