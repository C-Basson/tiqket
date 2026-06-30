'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { STATUS_TRANSITIONS, TRANSITION_LABELS } from '@/lib/constants'
import { StatusBadge } from './StatusBadge'
import { Loader2 } from 'lucide-react'

const VARIANT_MAP: Record<string, string> = {
  IN_PROGRESS: 'default',
  RESOLVED: 'default',
  PENDING: 'outline',
  CLOSED: 'outline',
  OPEN: 'outline',
}

export function StatusWorkflow({ requestId, currentStatus, role }: {
  requestId: string
  currentStatus: string
  role: string
}) {
  const router = useRouter()
  const [loading, setLoading] = useState<string | null>(null)

  if (role === 'REQUESTER') return null

  const transitions = STATUS_TRANSITIONS[currentStatus] ?? []

  const handleTransition = async (newStatus: string) => {
    setLoading(newStatus)
    try {
      await fetch(`/api/requests/${requestId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      })
      router.refresh()
    } finally {
      setLoading(null)
    }
  }

  return (
    <div className="flex items-center gap-3 flex-wrap">
      <StatusBadge status={currentStatus} />
      {transitions.length > 0 && (
        <div className="flex gap-2 flex-wrap">
          {transitions.map((t) => (
            <Button
              key={t}
              size="sm"
              variant={VARIANT_MAP[t] === 'default' ? 'default' : 'outline'}
              onClick={() => handleTransition(t)}
              disabled={loading !== null}
            >
              {loading === t ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : null}
              {TRANSITION_LABELS[t] ?? t}
            </Button>
          ))}
        </div>
      )}
    </div>
  )
}
