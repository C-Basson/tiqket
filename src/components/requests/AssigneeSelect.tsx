'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { getInitials } from '@/lib/utils'

interface Agent {
  id: string
  name: string
  role: string
}

export function AssigneeSelect({ requestId, currentAssigneeId }: {
  requestId: string
  currentAssigneeId?: string | null
}) {
  const router = useRouter()
  const [agents, setAgents] = useState<Agent[]>([])
  const [selected, setSelected] = useState(currentAssigneeId ?? '')

  useEffect(() => {
    fetch('/api/users').then((r) => r.json()).then(setAgents)
  }, [])

  const handleChange = async (newId: string) => {
    setSelected(newId)
    await fetch(`/api/requests/${requestId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ assignedToId: newId || null }),
    })
    router.refresh()
  }

  const currentAgent = agents.find((a) => a.id === selected)

  return (
    <div className="space-y-1">
      {currentAgent && (
        <div className="flex items-center gap-2 mb-2">
          <div className="w-6 h-6 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 text-xs font-medium">
            {getInitials(currentAgent.name)}
          </div>
          <span className="text-sm text-slate-700">{currentAgent.name}</span>
        </div>
      )}
      <select
        value={selected}
        onChange={(e) => handleChange(e.target.value)}
        className="w-full h-9 rounded-md border border-slate-200 px-3 text-sm bg-white text-slate-700 cursor-pointer"
      >
        <option value="">Unassigned</option>
        {agents.map((a) => (
          <option key={a.id} value={a.id}>{a.name} ({a.role})</option>
        ))}
      </select>
    </div>
  )
}
