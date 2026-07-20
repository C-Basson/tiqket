import { NavLink, useNavigate } from 'react-router-dom'
import { LayoutDashboard, Ticket, Clock, FileText, LogOut } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { initials, cn } from '@/lib/utils'
import { ROLE_LABELS, LOGO_URL } from '@/lib/constants'

const nav = [
  { to: '/',        label: 'Dashboard',    icon: LayoutDashboard, minLevel: 500 },
  { to: '/requests',label: 'Requests',     icon: Ticket,          minLevel: 500 },
  { to: '/sla',     label: 'SLA Policies', icon: Clock,           minLevel: 300 },
  { to: '/audit',   label: 'Audit Log',    icon: FileText,        minLevel: 100 },
]

export function Sidebar() {
  const { user, logout, canAccess } = useAuth()
  const navigate = useNavigate()

  function handleLogout() { logout(); navigate('/login') }

  return (
    <aside className="w-64 h-screen bg-white border-r border-slate-200 flex flex-col shrink-0">
      <div className="px-6 py-6 border-b border-slate-100 shrink-0">
        <div className="flex items-center gap-3">
          <img src={LOGO_URL} alt="Tiqket" className="w-11 h-11 shrink-0 object-contain" />
          <span className="font-extrabold text-2xl tracking-tight leading-none"><span className="text-slate-900">TiQ</span><span className="text-teal-600">ket</span></span>
        </div>
        <p className="text-slate-400 text-xs mt-0.5 tracking-wide">PlateIQ Support Desk</p>
      </div>

      <nav className="flex-1 px-3 py-4 overflow-y-auto">
        <p className="px-3 text-[11px] font-semibold text-slate-400 tracking-wider uppercase mb-2">Support</p>
        <div className="space-y-1">
          {nav.filter(n => canAccess(n.minLevel)).map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors duration-150',
                  isActive
                    ? 'bg-teal-50 text-teal-700'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                )
              }
            >
              {({ isActive }) => (
                <>
                  <Icon className={cn('w-4 h-4 shrink-0', isActive ? 'text-teal-600' : 'text-slate-400')} />
                  {label}
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>

      <div className="px-4 py-4 border-t border-slate-100 shrink-0 space-y-3">
        <div className="flex items-center gap-3 px-1">
          <div className="avatar-chip w-8 h-8 rounded-full text-xs">
            {user ? initials(user.name) : '?'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-slate-800 text-sm font-medium truncate">{user?.name}</p>
            <p className="text-slate-400 text-xs">{user ? ROLE_LABELS[user.role_level] || 'User' : ''}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 bg-teal-600 hover:bg-teal-500 text-white text-sm font-medium py-2.5 rounded-full transition-colors duration-150"
        >
          <LogOut className="w-4 h-4" /> Logout
        </button>
      </div>
    </aside>
  )
}
