import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { acceptSession, clearSession, cookieConsent, getAccessToken, refreshSession, setSessionHandler } from '../api/client'
import { cleanupRefreshTokens, login as loginRequest, logout as logoutRequest, tokenExpiresAt } from '../api/auth'
import type { TokenResponse, User } from '../api/types'
import { AuthContext } from './useAuth'
import type { AuthState } from './useAuth'

const CLEANUP_INTERVAL_MS = 30 * 60 * 1000

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(getAccessToken)
  const [user, setUser] = useState<User | null>(null)
  const [ready, setReady] = useState(() => !cookieConsent.accepted())
  const [cookieAccepted, setCookieAccepted] = useState(cookieConsent.accepted)

  const userId = user?.id
  const cleanup = useRef<{ userId: string; controller: AbortController; pending: Promise<void> } | null>(null)
  const logoutPending = useRef<Promise<void> | null>(null)

  const runCleanup = useCallback((sessionUserId: string) => {
    const current = cleanup.current
    if (current?.userId === sessionUserId) return current.pending
    current?.controller.abort()

    const controller = new AbortController()
    const pending = cleanupRefreshTokens(controller.signal)
      .catch(() => { /* Cleanup is best effort. */ })
      .finally(() => {
        if (cleanup.current?.controller === controller) cleanup.current = null
      })
    cleanup.current = { userId: sessionUserId, controller, pending }
    return pending
  }, [])

  const clearLocalSession = useCallback(() => clearSession(), [])

  useEffect(() => {
    // Clear access tokens from the previous localStorage-based implementation.
    localStorage.removeItem('streaming.jwt')
    const update = (session: TokenResponse | null) => {
      setToken(session?.accessToken ?? null)
      setUser(session?.user ?? null)
    }
    setSessionHandler(update)
    let active = true
    if (cookieConsent.accepted()) {
      refreshSession().catch(() => clearSession()).finally(() => {
        if (active) setReady(true)
      })
    }
    return () => {
      active = false
      setSessionHandler(null)
    }
  }, [])

  useEffect(() => {
    if (!token || !cookieAccepted) return
    const expiry = tokenExpiresAt(token)
    if (!expiry) return
    const timer = window.setTimeout(() => {
      refreshSession().catch(() => clearSession())
    }, Math.max(0, expiry - Date.now() - 5000))
    return () => window.clearTimeout(timer)
  }, [token, cookieAccepted])

  useEffect(() => {
    if (!userId || !cookieAccepted) return
    const timer = window.setInterval(() => {
      if (!logoutPending.current && getAccessToken() && cookieConsent.accepted()) {
        void runCleanup(userId)
      }
    }, CLEANUP_INTERVAL_MS)
    return () => {
      window.clearInterval(timer)
      if (cleanup.current?.userId === userId) cleanup.current.controller.abort()
    }
  }, [cookieAccepted, runCleanup, userId])

  const acceptCookies = useCallback(() => {
    cookieConsent.accept()
    setCookieAccepted(true)
  }, [])

  const logout = useCallback(() => {
    if (logoutPending.current) return logoutPending.current

    async function signOut() {
      if (getAccessToken()) {
        if (userId && cookieConsent.accepted()) await runCleanup(userId)
        await logoutRequest()
      }
      clearSession()
    }

    const pending = signOut().finally(() => { logoutPending.current = null })
    logoutPending.current = pending
    return pending
  }, [runCleanup, userId])

  const withdrawCookies = useCallback(async () => {
    await logout()
    cookieConsent.clear()
    setCookieAccepted(false)
  }, [logout])

  const login = useCallback(async (username: string, password: string) => {
    if (!cookieConsent.accepted()) throw new Error('Accept the refresh cookie before signing in.')
    const session = await loginRequest(username, password)
    acceptSession(session)
    const expected = session.user.role === 'ADMIN' ? '/admin' : '/user'
    if (!session.redirectTo) return expected
    try {
      const destination = new URL(session.redirectTo, window.location.origin)
      return destination.origin === window.location.origin && destination.pathname === expected
        ? destination.pathname
        : expected
    } catch {
      return expected
    }
  }, [])

  const value = useMemo<AuthState>(() => ({
    token, user, username: user?.username ?? null, ready, cookieAccepted,
    acceptCookies, withdrawCookies, login, logout, clearLocalSession,
  }), [token, user, ready, cookieAccepted, acceptCookies, withdrawCookies, login, logout, clearLocalSession])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
