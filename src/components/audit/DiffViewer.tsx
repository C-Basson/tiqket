'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { X } from 'lucide-react'

interface DiffViewerProps {
  oldValue?: Record<string, unknown> | null
  newValue?: Record<string, unknown> | null
}

export function DiffViewer({ oldValue, newValue }: DiffViewerProps) {
  const [open, setOpen] = useState(false)

  if (!oldValue && !newValue) return null

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="text-xs text-blue-600 hover:underline"
      >
        View Diff
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
              <h3 className="font-semibold text-slate-900">Change Details</h3>
              <button onClick={() => setOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase mb-2">
                    {oldValue ? 'Before' : '—'}
                  </p>
                  {oldValue ? (
                    <pre className="text-xs bg-red-50 border border-red-100 rounded-lg p-3 text-slate-700 overflow-auto whitespace-pre-wrap">
                      {JSON.stringify(oldValue, null, 2)}
                    </pre>
                  ) : (
                    <p className="text-xs text-slate-400 italic">New record (no previous state)</p>
                  )}
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase mb-2">
                    {newValue ? 'After' : '—'}
                  </p>
                  {newValue ? (
                    <pre className="text-xs bg-green-50 border border-green-100 rounded-lg p-3 text-slate-700 overflow-auto whitespace-pre-wrap">
                      {JSON.stringify(newValue, null, 2)}
                    </pre>
                  ) : (
                    <p className="text-xs text-slate-400 italic">Record deleted</p>
                  )}
                </div>
              </div>
            </div>
            <div className="px-5 py-3 border-t border-slate-100 flex justify-end">
              <Button variant="outline" size="sm" onClick={() => setOpen(false)}>Close</Button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
