'use client'

import { Bell } from 'lucide-react'
import { useSession } from 'next-auth/react'

export function TopBar({ title }: { title?: string }) {
  const { data: session } = useSession()

  return (
    <header className="h-14 bg-white border-b border-slate-200 flex items-center justify-between px-6 shrink-0">
      <h1 className="text-lg font-semibold text-slate-900">{title ?? 'Dashboard'}</h1>
      <div className="flex items-center gap-3">
        <button className="text-slate-400 hover:text-slate-600 transition-colors p-1.5 rounded-lg hover:bg-slate-100">
          <Bell className="w-5 h-5" />
        </button>
        <div className="text-sm text-slate-600">
          {session?.user?.email}
        </div>
      </div>
    </header>
  )
}
