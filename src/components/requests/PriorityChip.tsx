import { cn } from '@/lib/utils'
import { PRIORITY_CONFIG } from '@/lib/constants'

type Priority = keyof typeof PRIORITY_CONFIG

export function PriorityChip({ priority }: { priority: string }) {
  const config = PRIORITY_CONFIG[priority as Priority] ?? {
    label: priority,
    color: 'bg-gray-100 text-gray-600 border-gray-200',
  }

  return (
    <span
      className={cn(
        'inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold border',
        config.color
      )}
    >
      {config.label}
    </span>
  )
}
