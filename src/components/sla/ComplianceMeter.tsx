import { cn } from '@/lib/utils'

export function ComplianceMeter({ percent }: { percent: number }) {
  const radius = 52
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (percent / 100) * circumference

  const color =
    percent >= 90 ? '#22c55e' : percent >= 70 ? '#f59e0b' : '#ef4444'
  const textColor =
    percent >= 90 ? 'text-green-600' : percent >= 70 ? 'text-amber-600' : 'text-red-600'

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 flex flex-col items-center">
      <h3 className="text-sm font-semibold text-slate-700 mb-4">Overall SLA Compliance</h3>
      <div className="relative w-36 h-36">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
          <circle cx="60" cy="60" r={radius} fill="none" stroke="#f1f5f9" strokeWidth="10" />
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-all duration-700"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={cn('text-3xl font-bold', textColor)}>{percent}%</span>
          <span className="text-xs text-slate-500">compliance</span>
        </div>
      </div>
      <p className={cn('text-sm font-medium mt-3', textColor)}>
        {percent >= 90 ? 'Excellent' : percent >= 70 ? 'Needs Attention' : 'Critical'}
      </p>
    </div>
  )
}
