import { createContext, useContext } from 'react'
import type { User } from '../api/types'

export interface AuthState {
  token: string | null
  user: User | null
  username: string | null
  ready: boolean
  cookieAccepted: boolean
  acceptCookies: () => void
  withdrawCookies: () => Promise<void>
  login: (username: string, password: string) => Promise<string>
  logout: () => Promise<void>
  clearLocalSession: () => void
}

export const AuthContext = createContext<AuthState | null>(null)

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
