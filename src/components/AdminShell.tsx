import type { ReactNode } from 'react'
import { Film, LayoutDashboard, Settings, UsersRound } from 'lucide-react'
import { Link, NavLink } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'
import { pageShell } from '../theme/styles'
import LogoMark from './brand/LogoMark'
import '../pages/adminConsole.css'

const railLink = 'admin-rail-link grid size-10 place-items-center rounded-xl text-app-ink/65 transition-colors hover:bg-app-ink/10 hover:text-app-ink [&>svg]:size-5'
const navItems = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/users', label: 'All users', icon: UsersRound, end: false },
  { to: '/admin/videos', label: 'All videos', icon: Film, end: true },
]

export default function AdminShell({ children, onBrowse, onProfile }: {
  children: ReactNode
  onBrowse?: () => void
  onProfile?: () => void
}) {
  const { user } = useAuth()

  return (
    <div className={`${pageShell} admin-console`}>
      <aside className="admin-rail" aria-label="Admin sidebar">
        <Link to="/" className="hidden rounded-lg md:block" title="Streamly home" aria-label="Streamly home"><LogoMark className="size-7" /></Link>
        <nav className="flex items-center gap-2 md:flex-col" aria-label="Admin">
          {navItems.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} title={label} aria-label={label} onClick={onBrowse} className={railLink}>
              <Icon aria-hidden="true" />
            </NavLink>
          ))}
        </nav>
        <div className="flex items-center gap-2 md:flex-col">
          <NavLink to="/admin/settings" end className={railLink} title="Admin settings" aria-label="Admin settings">
            <Settings aria-hidden="true" />
          </NavLink>
          {user && (
            <NavLink to={`/admin/users/${user.id}`} end onClick={onProfile} className="admin-rail-link grid size-9 place-items-center rounded-full border border-app-ink/15 bg-app-ink/10 text-xs font-semibold" title={user.username} aria-label={`Admin profile for ${user.username}`}>
              {user.username.split('@')[0].slice(0, 2).toUpperCase()}
            </NavLink>
          )}
        </div>
      </aside>
      {children}
    </div>
  )
}
