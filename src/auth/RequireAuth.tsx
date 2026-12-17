import { Navigate, Outlet, useLocation } from 'react-router-dom'
import type { Role } from '../api/types'
import { useAuth } from './useAuth'

export default function RequireAuth({ role }: { role?: Role }) {
  const { token, user, ready } = useAuth()
  const location = useLocation()
  if (!ready) return <div className="min-h-screen bg-[#0c0c0c]" aria-label="Restoring session" />
  if (!token || !user) return <Navigate to="/signin" replace state={{ from: location }} />
  if (role && user.role !== role) return <Navigate to={user.role === 'ADMIN' ? '/admin' : '/user'} replace />
  return <Outlet />
}
