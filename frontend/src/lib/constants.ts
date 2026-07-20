import type { LucideIcon } from 'lucide-react'
import { PlusCircle, MessageSquare, UserPlus, XCircle, Pencil, ArrowRightLeft, ShieldCheck, ShieldOff, Paperclip, FileX } from 'lucide-react'

export const MAX_ATTACHMENT_SIZE = 15 * 1024 * 1024
export const ATTACHMENT_ACCEPT = 'image/png,image/jpeg,image/gif,image/webp,application/pdf,text/plain,text/csv,application/zip,.doc,.docx,.xls,.xlsx'

// public/logo.png is a static asset the browser caches by URL — bump this whenever the file is swapped
export const LOGO_URL = '/logo.png?v=6'

export const STATUS_CONFIG = {
  OPEN:        { label: 'Open',        color: 'bg-blue-100 text-blue-700 border-blue-200',     dot: 'bg-blue-500'   },
  IN_PROGRESS: { label: 'In Progress', color: 'bg-amber-100 text-amber-700 border-amber-200',   dot: 'bg-amber-500'  },
  PENDING:     { label: 'Pending',     color: 'bg-purple-100 text-purple-700 border-purple-200', dot: 'bg-purple-500' },
  RESOLVED:    { label: 'Resolved',    color: 'bg-green-100 text-green-700 border-green-200',   dot: 'bg-green-500'  },
  CLOSED:      { label: 'Closed',      color: 'bg-gray-100 text-gray-600 border-gray-200',      dot: 'bg-gray-400'   },
} as const

export const PRIORITY_CONFIG = {
  CRITICAL: { label: 'Critical', color: 'bg-red-100 text-red-700 border-red-200',       dot: 'bg-red-500'    },
  HIGH:     { label: 'High',     color: 'bg-orange-100 text-orange-700 border-orange-200', dot: 'bg-orange-500' },
  MEDIUM:   { label: 'Medium',   color: 'bg-yellow-100 text-yellow-700 border-yellow-200', dot: 'bg-yellow-500' },
  LOW:      { label: 'Low',      color: 'bg-teal-100 text-teal-700 border-teal-200',     dot: 'bg-teal-500'   },
} as const

export const SLA_STATUS_CONFIG = {
  ok:       { label: 'On Track', color: 'text-green-600', bar: 'bg-green-500' },
  warning:  { label: 'At Risk',  color: 'text-amber-600', bar: 'bg-amber-500' },
  breached: { label: 'Breached', color: 'text-red-600',   bar: 'bg-red-500'   },
  none:     { label: 'No SLA',   color: 'text-gray-400',  bar: 'bg-gray-300'  },
} as const

export const CATEGORY_CONFIG = {
  BUG:             { label: 'Bug Report',        icon: 'Bug'            },
  FEATURE_REQUEST: { label: 'Feature Request',   icon: 'Lightbulb'      },
  QUESTION:        { label: 'Question',          icon: 'HelpCircle'    },
  BILLING:         { label: 'Account & Billing', icon: 'CreditCard'    },
  INTEGRATION:     { label: 'Integration & API', icon: 'Plug'          },
  OTHER:           { label: 'Other',             icon: 'MoreHorizontal' },
} as const

export const ROLE_LABELS: Record<number, string> = {
  50:  'Sys Root',
  100: 'Admin',
  200: 'Queue Manager',
  300: 'Team Leader',
  400: 'Tracer',
  450: 'Patrol',
  500: 'EDC',
}

export const STATUS_TRANSITIONS: Record<string, string[]> = {
  OPEN:        ['IN_PROGRESS', 'PENDING', 'CLOSED'],
  IN_PROGRESS: ['PENDING', 'RESOLVED', 'CLOSED'],
  PENDING:     ['IN_PROGRESS', 'CLOSED'],
  RESOLVED:    ['CLOSED'],
  CLOSED:      [],
}

export const TRANSITION_LABELS: Record<string, string> = {
  IN_PROGRESS: 'Start Working',
  PENDING:     'Put On Hold',
  RESOLVED:    'Mark Resolved',
  CLOSED:      'Close Request',
  OPEN:        'Reopen',
}

export const ACTION_LABELS: Record<string, string> = {
  REQUEST_CREATED:      'created request',
  STATUS_CHANGED:       'changed status',
  COMMENT_ADDED:        'added a comment on',
  REQUEST_UPDATED:      'updated request',
  REQUEST_ASSIGNED:     'assigned request',
  REQUEST_CLOSED:       'closed request',
  SLA_POLICY_CREATED:   'created SLA policy',
  SLA_POLICY_UPDATED:   'updated SLA policy',
  SLA_POLICY_DEACTIVATED: 'deactivated SLA policy',
  ATTACHMENT_ADDED:     'attached a file to',
  ATTACHMENT_DELETED:   'removed an attachment from',
}

export const ACTION_ICONS: Record<string, LucideIcon> = {
  REQUEST_CREATED:        PlusCircle,
  STATUS_CHANGED:         ArrowRightLeft,
  COMMENT_ADDED:          MessageSquare,
  REQUEST_UPDATED:        Pencil,
  REQUEST_ASSIGNED:       UserPlus,
  REQUEST_CLOSED:         XCircle,
  SLA_POLICY_CREATED:     ShieldCheck,
  SLA_POLICY_UPDATED:     ShieldCheck,
  SLA_POLICY_DEACTIVATED: ShieldOff,
  ATTACHMENT_ADDED:       Paperclip,
  ATTACHMENT_DELETED:     FileX,
}

export const ACTION_COLORS: Record<string, string> = {
  REQUEST_CREATED:        'bg-green-100 text-green-600',
  STATUS_CHANGED:         'bg-cyan-100 text-cyan-600',
  COMMENT_ADDED:          'bg-blue-100 text-blue-600',
  REQUEST_UPDATED:        'bg-slate-200 text-slate-600',
  REQUEST_ASSIGNED:       'bg-purple-100 text-purple-600',
  REQUEST_CLOSED:         'bg-gray-200 text-gray-600',
  SLA_POLICY_CREATED:     'bg-teal-100 text-teal-600',
  SLA_POLICY_UPDATED:     'bg-teal-100 text-teal-600',
  SLA_POLICY_DEACTIVATED: 'bg-red-100 text-red-600',
  ATTACHMENT_ADDED:       'bg-indigo-100 text-indigo-600',
  ATTACHMENT_DELETED:     'bg-gray-200 text-gray-600',
}

export const ENTITY_TYPE_COLORS: Record<string, string> = {
  Request:   'bg-slate-100 text-slate-600',
  Comment:   'bg-blue-50 text-blue-600',
  SLAPolicy: 'bg-teal-50 text-teal-600',
  User:      'bg-purple-50 text-purple-600',
}
