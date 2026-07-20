import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { X, Lock } from 'lucide-react'
import { useSocket } from '@/hooks/useSocket'
import { useAuth } from '@/contexts/AuthContext'
import { initials } from '@/lib/utils'

interface Toast {
  id: number
  request_id: string
  request_title: string
  author_name: string
  preview: string
  is_internal: boolean
}

let nextId = 1

export function NotificationToasts() {
  const [toasts, setToasts] = useState<Toast[]>([])
  const navigate = useNavigate()
  const location = useLocation()
  const { user } = useAuth()

  useSocket((event, data: any) => {
    if (event === 'notification' && data?.type === 'comment') {
      // Already looking at this ticket — its own live thread already shows the reply, no need to also toast it
      if (location.pathname === `/requests/${data.request_id}`) return

      setToasts(t => [...t, {
        id: nextId++,
        request_id: data.request_id,
        request_title: data.request_title,
        author_name: data.author_name,
        preview: data.preview,
        is_internal: data.is_internal,
      }])
      return
    }

    // Once you actually reply on a ticket, clear any toast still waiting for that one
    if (event === 'ticket:comment_added' && data?.comment?.author_id === user?.id) {
      setToasts(t => t.filter(x => x.request_id !== data.request_id))
    }
  })

  function dismiss(id: number) {
    setToasts(t => t.filter(x => x.id !== id))
  }

  function open(toast: Toast) {
    dismiss(toast.id)
    navigate(`/requests/${toast.request_id}`)
  }

  if (toasts.length === 0) return null

  return (
    <div className="fixed top-5 right-5 z-50 space-y-2.5 w-80">
      {toasts.map(toast => (
        <div key={toast.id}
          onClick={() => open(toast)}
          className="bg-white border border-slate-200 rounded-2xl shadow-lg p-4 flex gap-3 cursor-pointer hover:border-teal-300 transition-colors">
          <div className="avatar-chip w-9 h-9 rounded-full text-xs shrink-0">
            {initials(toast.author_name)}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm text-slate-700">
              <span className="font-semibold">{toast.author_name}</span> replied
              {toast.is_internal && <span className="inline-flex items-center gap-1 ml-1.5 text-[10px] font-semibold uppercase tracking-wide bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded"><Lock className="w-2.5 h-2.5" /> Internal</span>}
            </p>
            <p className="text-xs text-slate-400 truncate mt-0.5">{toast.request_title}</p>
            <p className="text-sm text-slate-600 mt-1 line-clamp-2">{toast.preview}</p>
          </div>
          <button onClick={e => { e.stopPropagation(); dismiss(toast.id) }} className="text-slate-300 hover:text-slate-500 shrink-0">
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  )
}
