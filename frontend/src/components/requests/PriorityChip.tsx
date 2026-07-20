import { cn } from '@/lib/utils'
import { PRIORITY_CONFIG } from '@/lib/constants'

export function PriorityChip({ priority }: { priority: string }) {
  const cfg = PRIORITY_CONFIG[priority as keyof typeof PRIORITY_CONFIG]
  if (!cfg) return <span className="text-xs text-gray-400">{priority}</span>
  return (
    <span className={cn('inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-medium border', cfg.color)}>
      <span className={cn('w-1.5 h-1.5 rounded-full', cfg.dot)} />
      {cfg.label}
    </span>
  )
}
