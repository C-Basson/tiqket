export const STATUS_CONFIG = {
  OPEN: {
    label: 'Open',
    color: 'bg-blue-100 text-blue-700 border-blue-200',
    dot: 'bg-blue-500',
  },
  IN_PROGRESS: {
    label: 'In Progress',
    color: 'bg-amber-100 text-amber-700 border-amber-200',
    dot: 'bg-amber-500',
  },
  PENDING: {
    label: 'Pending',
    color: 'bg-purple-100 text-purple-700 border-purple-200',
    dot: 'bg-purple-500',
  },
  RESOLVED: {
    label: 'Resolved',
    color: 'bg-green-100 text-green-700 border-green-200',
    dot: 'bg-green-500',
  },
  CLOSED: {
    label: 'Closed',
    color: 'bg-gray-100 text-gray-600 border-gray-200',
    dot: 'bg-gray-400',
  },
} as const

export const PRIORITY_CONFIG = {
  CRITICAL: { label: 'Critical', color: 'bg-red-100 text-red-700 border-red-200' },
  HIGH: { label: 'High', color: 'bg-orange-100 text-orange-700 border-orange-200' },
  MEDIUM: { label: 'Medium', color: 'bg-yellow-100 text-yellow-700 border-yellow-200' },
  LOW: { label: 'Low', color: 'bg-teal-100 text-teal-700 border-teal-200' },
} as const

export const SLA_STATUS_CONFIG = {
  ok: { label: 'On Track', color: 'text-green-600', bar: 'bg-green-500' },
  warning: { label: 'At Risk', color: 'text-amber-600', bar: 'bg-amber-500' },
  breached: { label: 'Breached', color: 'text-red-600', bar: 'bg-red-500' },
  none: { label: 'No SLA', color: 'text-gray-400', bar: 'bg-gray-300' },
} as const

export const CATEGORY_CONFIG = {
  IT_SUPPORT: { label: 'IT Support', icon: 'Monitor' },
  HR: { label: 'HR', icon: 'Users' },
  FACILITIES: { label: 'Facilities', icon: 'Building2' },
  FINANCE: { label: 'Finance', icon: 'DollarSign' },
  SECURITY: { label: 'Security', icon: 'Shield' },
  OTHER: { label: 'Other', icon: 'HelpCircle' },
} as const

export const STATUS_TRANSITIONS: Record<string, string[]> = {
  OPEN: ['IN_PROGRESS', 'PENDING', 'CLOSED'],
  IN_PROGRESS: ['PENDING', 'RESOLVED', 'CLOSED'],
  PENDING: ['IN_PROGRESS', 'CLOSED'],
  RESOLVED: ['CLOSED'],
  CLOSED: [],
}

export const TRANSITION_LABELS: Record<string, string> = {
  IN_PROGRESS: 'Start Working',
  PENDING: 'Put On Hold',
  RESOLVED: 'Mark Resolved',
  CLOSED: 'Close Request',
  OPEN: 'Reopen',
}

export const ACTION_CONFIG: Record<string, { label: string; color: string }> = {
  REQUEST_CREATED: { label: 'Created', color: 'bg-green-100 text-green-700' },
  STATUS_CHANGED: { label: 'Status Changed', color: 'bg-amber-100 text-amber-700' },
  COMMENT_ADDED: { label: 'Comment Added', color: 'bg-blue-100 text-blue-700' },
  REQUEST_UPDATED: { label: 'Updated', color: 'bg-blue-100 text-blue-700' },
  REQUEST_ASSIGNED: { label: 'Assigned', color: 'bg-purple-100 text-purple-700' },
  SLA_POLICY_CREATED: { label: 'SLA Created', color: 'bg-green-100 text-green-700' },
  SLA_POLICY_UPDATED: { label: 'SLA Updated', color: 'bg-blue-100 text-blue-700' },
  SLA_POLICY_DELETED: { label: 'SLA Deleted', color: 'bg-red-100 text-red-700' },
  USER_LOGIN: { label: 'Login', color: 'bg-gray-100 text-gray-700' },
}
