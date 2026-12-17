import { api } from './client'
import type { TokenResponse } from './types'

export async function login(username: string, password: string): Promise<TokenResponse> {
  const response = await api.post<TokenResponse>('/login', { username, password })
  return response.data
}

export async function register(username: string, password: string): Promise<void> {
  await api.post('/register', { username, password })
}

export async function cleanupRefreshTokens(signal: AbortSignal): Promise<void> {
  await api.delete('/refresh', { signal, timeout: 5000 })
}

export async function logout(): Promise<void> {
  await api.post('/logout')
}

export function tokenExpiresAt(token: string): number | null {
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))) as { exp?: number }
    return payload.exp ? payload.exp * 1000 : null
  } catch {
    return null
  }
}
