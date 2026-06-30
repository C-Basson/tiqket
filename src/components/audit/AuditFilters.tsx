'use client'

import { useRouter, usePathname, useSearchParams } from 'next/navigation'
import { useCallback } from 'react'
import { X } from 'lucide-react'

interface User {
  id: string
  name: string
}

const ENTITY_TYPES = ['Request', 'User', 'SLAPolicy', 'Comment']
const ACTIONS = [
  'REQUEST_CREATED', 'STATUS_CHANGED', 'COMMENT_ADDED', 'REQUEST_UPDATED',
  'REQUEST_ASSIGNED', 'SLA_POLICY_CREATED', 'SLA_POLICY_UPDATED', 'SLA_POLICY_DELETED',
]

export function AuditFilters({ users }: { users: User[] }) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const update = useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString())
      if (value) params.set(key, value)
      else params.delete(key)
      params.delete('page')
      router.push(`${pathname}?${params.toString()}`)
    },
    [router, pathname, searchParams]
  )

  const hasFilters = searchParams.toString() !== ''

  const selectClass = 'h-9 rounded-md border border-slate-200 px-3 text-sm bg-white text-slate-700 cursor-pointer'

  return (
    <div className="flex flex-wrap items-center gap-3 mb-4">
      <select
        className={selectClass}
        value={searchParams.get('entityType') ?? ''}
        onChange={(e) => update('entityType', e.target.value)}
      >
        <option value="">All Entity Types</option>
        {ENTITY_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
      </select>

      <select
        className={selectClass}
        value={searchParams.get('action') ?? ''}
        onChange={(e) => update('action', e.target.value)}
      >
        <option value="">All Actions</option>
        {ACTIONS.map((a) => <option key={a} value={a}>{a.replace(/_/g, ' ')}</option>)}
      </select>

      <select
        className={selectClass}
        value={searchParams.get('userId') ?? ''}
        onChange={(e) => update('userId', e.target.value)}
      >
        <option value="">All Users</option>
        {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
      </select>

      <input
        type="date"
        className={`${selectClass} w-36`}
        value={searchParams.get('dateFrom') ?? ''}
        onChange={(e) => update('dateFrom', e.target.value)}
      />
      <span className="text-slate-400 text-sm">→</span>
      <input
        type="date"
        className={`${selectClass} w-36`}
        value={searchParams.get('dateTo') ?? ''}
        onChange={(e) => update('dateTo', e.target.value)}
      />

      {hasFilters && (
        <button
          onClick={() => router.push(pathname)}
          className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700 px-2 py-1.5 rounded hover:bg-slate-100 transition-colors"
        >
          <X className="w-3.5 h-3.5" />
          Clear
        </button>
      )}
    </div>
  )
}
