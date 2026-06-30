'use client'

import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import { useCallback, useState } from 'react'
import { Input } from '@/components/ui/input'
import { Search, X } from 'lucide-react'

const statuses = ['OPEN', 'IN_PROGRESS', 'PENDING', 'RESOLVED', 'CLOSED']
const priorities = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW']
const categories = ['IT_SUPPORT', 'HR', 'FACILITIES', 'FINANCE', 'SECURITY', 'OTHER']

const STATUS_LABELS: Record<string, string> = {
  OPEN: 'Open', IN_PROGRESS: 'In Progress', PENDING: 'Pending', RESOLVED: 'Resolved', CLOSED: 'Closed',
}
const CATEGORY_LABELS: Record<string, string> = {
  IT_SUPPORT: 'IT Support', HR: 'HR', FACILITIES: 'Facilities', FINANCE: 'Finance', SECURITY: 'Security', OTHER: 'Other',
}

export function RequestFilters() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const [search, setSearch] = useState(searchParams.get('search') ?? '')

  const updateParams = useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString())
      if (value) {
        params.set(key, value)
      } else {
        params.delete(key)
      }
      params.delete('page')
      router.push(`${pathname}?${params.toString()}`)
    },
    [router, pathname, searchParams]
  )

  const clearAll = () => {
    setSearch('')
    router.push(pathname)
  }

  const hasFilters = searchParams.toString() !== ''

  return (
    <div className="flex flex-wrap items-center gap-3 mb-4">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <Input
          className="pl-9 w-60"
          placeholder="Search requests..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value)
            clearTimeout((window as unknown as { _searchTimer?: number })._searchTimer)
            ;(window as unknown as { _searchTimer?: number })._searchTimer = window.setTimeout(() => {
              updateParams('search', e.target.value)
            }, 300)
          }}
        />
      </div>

      <select
        className="h-9 rounded-md border border-slate-200 px-3 text-sm bg-white text-slate-700 cursor-pointer"
        value={searchParams.get('status') ?? ''}
        onChange={(e) => updateParams('status', e.target.value)}
      >
        <option value="">All Statuses</option>
        {statuses.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
      </select>

      <select
        className="h-9 rounded-md border border-slate-200 px-3 text-sm bg-white text-slate-700 cursor-pointer"
        value={searchParams.get('priority') ?? ''}
        onChange={(e) => updateParams('priority', e.target.value)}
      >
        <option value="">All Priorities</option>
        {priorities.map((p) => <option key={p} value={p}>{p.charAt(0) + p.slice(1).toLowerCase()}</option>)}
      </select>

      <select
        className="h-9 rounded-md border border-slate-200 px-3 text-sm bg-white text-slate-700 cursor-pointer"
        value={searchParams.get('category') ?? ''}
        onChange={(e) => updateParams('category', e.target.value)}
      >
        <option value="">All Categories</option>
        {categories.map((c) => <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>)}
      </select>

      {hasFilters && (
        <button
          onClick={clearAll}
          className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700 px-2 py-1.5 rounded hover:bg-slate-100 transition-colors"
        >
          <X className="w-3.5 h-3.5" />
          Clear
        </button>
      )}
    </div>
  )
}
