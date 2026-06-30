import { type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

interface StatsCardProps {
  title: string
  value: string | number
  icon: LucideIcon
  iconColor?: string
  iconBg?: string
  subtitle?: string
  trend?: { value: number; label: string }
  alert?: boolean
}

export function StatsCard({
  title,
  value,
  icon: Icon,
  iconColor = 'text-blue-600',
  iconBg = 'bg-blue-50',
  subtitle,
  alert = false,
}: StatsCardProps) {
  return (
    <div
      className={cn(
        'bg-white rounded-xl border shadow-sm p-5',
        alert && 'border-red-200 bg-red-50'
      )}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p
            className={cn(
              'text-3xl font-bold mt-1',
              alert ? 'text-red-700' : 'text-slate-900'
            )}
          >
            {value}
          </p>
          {subtitle && <p className="text-xs text-slate-400 mt-1">{subtitle}</p>}
        </div>
        <div className={cn('w-10 h-10 rounded-lg flex items-center justify-center shrink-0', iconBg)}>
          <Icon className={cn('w-5 h-5', iconColor)} />
        </div>
      </div>
    </div>
  )
}
