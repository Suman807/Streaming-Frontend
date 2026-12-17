import { Suspense, useEffect, useState } from 'react'
import { CloudUpload, Film, LogOut, Settings } from 'lucide-react'
import { Link, NavLink, Outlet, useLocation, useMatch, useNavigate } from 'react-router-dom'
import { errorMessage } from '../api/client'
import { useAuth } from '../auth/useAuth'
import { pageShell } from '../theme/styles'
import LogoMark from './brand/LogoMark'
import './userLayout.css'

const railLink = 'user-rail-link grid size-11 shrink-0 place-items-center rounded-xl text-app-ink/60 transition-colors hover:bg-app-ink/8 hover:text-app-ink [&>svg]:size-5'

export default function UserLayout() {
  const { username, logout } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const isDashboard = useMatch('/user')
  const isWatching = useMatch('/watch/:videoId')
  const [signingOut, setSigningOut] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname])

  async function signOut() {
    setError(null)
    setSigningOut(true)
    try {
      await logout()
      navigate('/signin', { replace: true })
    } catch (err) {
      setError(errorMessage(err, 'Could not sign out'))
      setSigningOut(false)
    }
  }

  return (
    <div className={`${pageShell} user-shell`}>
      <aside className="user-rail" aria-label="Streamly account">
        <Link to="/" title="Streamly home" aria-label="Streamly home" className="grid size-11 shrink-0 place-items-center rounded-xl">
          <LogoMark className="size-7" />
        </Link>
        <nav className="user-rail-links" aria-label="Your library">
          <NavLink to="/user" end className={railLink} data-active={Boolean(isWatching)} title="My videos" aria-label="My videos">
            <Film aria-hidden="true" />
          </NavLink>
          <NavLink to="/user/upload" className={railLink} title="Upload video" aria-label="Upload video">
            <CloudUpload aria-hidden="true" />
          </NavLink>
        </nav>
        <div className="user-rail-links">
          <NavLink to="/user/settings" className={railLink} title="Settings" aria-label="Settings">
            <Settings aria-hidden="true" />
          </NavLink>
          <details
            key={pathname}
            className="relative"
            onKeyDown={event => {
              if (event.key !== 'Escape' || !event.currentTarget.open) return
              event.currentTarget.open = false
              event.currentTarget.querySelector('summary')?.focus()
            }}
          >
            <summary className="user-profile-toggle grid size-11 cursor-pointer place-items-center rounded-xl" title="Your account" aria-label="Your account">
              <span aria-hidden="true" className="grid size-8 place-items-center rounded-full border border-app-accent/25 bg-app-accent/10 text-xs font-semibold text-app-accent">
                {username?.charAt(0).toUpperCase()}
              </span>
            </summary>
            <div className="user-profile-panel rounded-2xl border border-app-ink/12 bg-app-panel/95 p-4 shadow-xl backdrop-blur-xl">
              <p className="wrap-anywhere text-sm font-medium">{username}</p>
              {error && <p role="alert" className="mt-3 text-sm text-app-danger-text">{error}</p>}
              <button type="button" disabled={signingOut} onClick={() => void signOut()} className="mt-3 inline-flex items-center gap-2 rounded-full border border-app-ink/15 px-3 py-2 text-sm text-app-ink transition-colors hover:bg-app-ink/8 disabled:opacity-60">
                <LogOut className="size-4" aria-hidden="true" />
                {signingOut ? 'Signing out…' : 'Sign out'}
              </button>
            </div>
          </details>
        </div>
      </aside>
      <main className="user-main">
        <div className={isDashboard ? undefined : 'mx-auto max-w-[1400px] px-6 py-10 md:py-14'}>
          <Suspense fallback={<p role="status" className="px-6 py-10 text-sm text-app-ink/70">Loading…</p>}>
            <Outlet />
          </Suspense>
        </div>
      </main>
    </div>
  )
}
