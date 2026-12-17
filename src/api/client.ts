import axios, { AxiosError } from 'axios'
import type { InternalAxiosRequestConfig } from 'axios'
import type { TokenResponse } from './types'

const baseURL = import.meta.env.VITE_API_BASE_URL ?? '/backend'
const CONSENT_KEY = 'streaming.refresh-cookie-consent'

export const cookieConsent = {
  accepted: () => localStorage.getItem(CONSENT_KEY) === 'accepted',
  accept: () => localStorage.setItem(CONSENT_KEY, 'accepted'),
  clear: () => localStorage.removeItem(CONSENT_KEY),
}

let accessToken: string | null = null
let onSession: ((session: TokenResponse | null) => void) | null = null
let refreshPromise: Promise<TokenResponse> | null = null
let sessionEpoch = 0

export const getAccessToken = () => accessToken
export const setSessionHandler = (handler: ((session: TokenResponse | null) => void) | null) => {
  onSession = handler
}
export const acceptSession = (session: TokenResponse) => {
  sessionEpoch += 1
  accessToken = session.accessToken
  onSession?.(session)
}
export const clearSession = () => {
  sessionEpoch += 1
  accessToken = null
  onSession?.(null)
}

// Refresh uses a separate client, so a failed refresh cannot start another refresh.
const refreshClient = axios.create({ baseURL, withCredentials: true })
export function refreshSession(): Promise<TokenResponse> {
  if (!cookieConsent.accepted()) return Promise.reject(new Error('Cookie consent is required'))
  if (!refreshPromise) {
    const epoch = sessionEpoch
    refreshPromise = refreshClient.post<TokenResponse>('/refresh', {}).then((response) => {
      if (epoch !== sessionEpoch) throw new Error('Session changed during refresh')
      accessToken = response.data.accessToken
      onSession?.(response.data)
      return response.data
    }).catch((error) => {
      if (epoch === sessionEpoch) clearSession()
      throw error
    }).finally(() => {
      refreshPromise = null
    })
  }
  return refreshPromise
}

export const api = axios.create({ baseURL, withCredentials: true })

type RetryConfig = InternalAxiosRequestConfig & { _retried?: boolean }
const publicPaths = new Set(['/login', '/register', '/refresh'])

api.interceptors.request.use(async (config) => {
  if (!publicPaths.has(config.url ?? '') && config.url !== '/logout' && cookieConsent.accepted()) {
    const token = accessToken
    if (!token || isExpiringSoon(token)) await refreshSession()
  }
  if (accessToken && !publicPaths.has(config.url ?? '')) {
    config.headers.Authorization = `Bearer ${accessToken}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const config = error.config as RetryConfig | undefined
    if (error.response?.status !== 401 || !config || publicPaths.has(config.url ?? '') || config._retried) {
      return Promise.reject(error)
    }
    config._retried = true
    try {
      await refreshSession()
    } catch (refreshError) {
      return Promise.reject(refreshError)
    }
    config.headers.Authorization = `Bearer ${accessToken}`
    return api(config)
  },
)

function isExpiringSoon(token: string): boolean {
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))) as { exp?: number }
    return !payload.exp || payload.exp * 1000 <= Date.now() + 5000
  } catch {
    return true
  }
}

export function errorMessage(err: unknown, fallback = 'Something went wrong'): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data
    if (typeof data === 'string' && data.trim()) return data
    if (data && typeof data === 'object' && 'message' in data) {
      return String((data as { message: unknown }).message)
    }
    if (!err.response) return 'Cannot reach the server. Is the Spring Boot backend running?'
    return `${fallback} (HTTP ${err.response.status})`
  }
  return err instanceof Error ? err.message : fallback
}
