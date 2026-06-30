'use client'

import { useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Loader2 } from 'lucide-react'

export function CommentInput({ requestId }: { requestId: string }) {
  const { data: session } = useSession()
  const router = useRouter()
  const [content, setContent] = useState('')
  const [isInternal, setIsInternal] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const canMarkInternal = session?.user?.role === 'AGENT' || session?.user?.role === 'ADMIN'

  const handleSubmit = async () => {
    if (!content.trim()) return
    setSubmitting(true)
    try {
      await fetch(`/api/requests/${requestId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content, isInternal }),
      })
      setContent('')
      setIsInternal(false)
      router.refresh()
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-3">
      <Textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder="Write a comment..."
        rows={3}
      />
      <div className="flex items-center justify-between">
        {canMarkInternal ? (
          <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer">
            <input
              type="checkbox"
              checked={isInternal}
              onChange={(e) => setIsInternal(e.target.checked)}
              className="rounded border-slate-300"
            />
            <span>Internal note (not visible to requester)</span>
          </label>
        ) : (
          <span />
        )}
        <Button size="sm" onClick={handleSubmit} disabled={!content.trim() || submitting}>
          {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Post'}
        </Button>
      </div>
    </div>
  )
}
