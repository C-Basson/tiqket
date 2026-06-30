import {
  Monitor, Users, Building2, DollarSign, Shield, HelpCircle,
} from 'lucide-react'
import { CATEGORY_CONFIG } from '@/lib/constants'

const ICONS = { Monitor, Users, Building2, DollarSign, Shield, HelpCircle }

type Category = keyof typeof CATEGORY_CONFIG

export function CategoryBadge({ category }: { category: string }) {
  const config = CATEGORY_CONFIG[category as Category] ?? { label: category, icon: 'HelpCircle' }
  const Icon = ICONS[config.icon as keyof typeof ICONS] ?? HelpCircle

  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-slate-600">
      <Icon className="w-3.5 h-3.5 text-slate-400" />
      {config.label}
    </span>
  )
}
