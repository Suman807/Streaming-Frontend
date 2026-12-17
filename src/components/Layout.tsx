import { LogOut } from 'lucide-react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'
import { errorMessage } from '../api/client'
import LogoMark from './brand/LogoMark'
import Backdrop from './ui/Backdrop'
import { pageShell } from '../theme/styles'

const navClass = ({ isActive }: { isActive: boolean }) =>
  `relative py-1 transition-colors ${
    isActive
      ? 'text-white after:absolute after:inset-x-0 after:-bottom-[21px] after:h-px after:bg-[#00d2ff]'
      : 'text-white/60 hover:text-white'
  }`

export default function Layout() {
  const { username, user, logout } = useAuth()
  const navigate = useNavigate()
  const isAdmin = user?.role === 'ADMIN'

  return (
    <div className={pageShell}>
      <Backdrop video={false} />
      <div className="relative z-10 flex min-h-screen flex-col">
        <header className="sticky top-0 z-20 bg-black/40 backdrop-blur-md border-b border-white/10">
          <div className="max-w-[1400px] mx-auto flex h-16 items-center gap-3 px-3 sm:gap-6 sm:px-6 lg:gap-8">
            <Link to="/" className="flex shrink-0 items-center gap-2.5" aria-label="Streamly home">
              <LogoMark className="w-7 h-7" />
              <span className="hidden sm:inline font-semibold tracking-tight">Streamly</span>
            </Link>
            <nav className="flex shrink-0 gap-3 text-sm font-medium sm:gap-6" aria-label="App">
              {isAdmin ? <>
                <NavLink to="/admin" end className={navClass}>Dashboard</NavLink>
                <NavLink to="/admin/users" className={navClass}>Users</NavLink>
                <NavLink to="/admin/videos" className={navClass}>Videos</NavLink>
              </> : <>
                <NavLink to="/user" className={navClass}>My videos</NavLink>
                <NavLink to="/user/upload" className={navClass}>Upload</NavLink>
                <NavLink to="/user/settings" className={navClass}>Settings</NavLink>
              </>}
            </nav>
            <div className="ml-auto flex min-w-0 items-center justify-end gap-3">
              {username && (
                <span className="hidden min-w-0 items-center gap-2 text-sm text-white/60 md:flex">
                  <span className="w-7 h-7 shrink-0 rounded-full bg-linear-to-br from-[#00d2ff] to-[#0B2551] grid place-items-center text-xs font-semibold text-white">
                    {username.charAt(0).toUpperCase()}
                  </span>
                  <span className="truncate" title={username}>{username}</span>
                </span>
              )}
              <button
                type="button"
                aria-label="Sign out"
                onClick={() => { void logout().then(() => navigate('/signin', { replace: true })).catch(err => window.alert(errorMessage(err, 'Could not sign out'))) }}
                className="inline-flex shrink-0 items-center gap-2 rounded-full border border-white/15 px-3 py-2 text-sm font-medium hover:bg-white/5 transition-colors sm:px-4"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                <span className="hidden sm:inline">Sign out</span>
              </button>
            </div>
          </div>
        </header>
        <main className="flex-1 w-full max-w-[1400px] mx-auto px-6 py-10 md:py-14">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
