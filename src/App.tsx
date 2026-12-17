import { lazy, Suspense } from 'react'
import { MotionConfig } from 'framer-motion'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './auth/AuthProvider'
import RequireAuth from './auth/RequireAuth'
import { useAuth } from './auth/useAuth'
import Layout from './components/Layout'

// Route-level code splitting: the landing page and app pages load on demand.
const Landing = lazy(() => import('./pages/Landing'))
const SignIn = lazy(() => import('./pages/SignIn'))
const Library = lazy(() => import('./pages/Library'))
const UserLayout = lazy(() => import('./components/UserLayout'))
const Watch = lazy(() => import('./pages/Watch'))
const Upload = lazy(() => import('./pages/Upload'))
const Register = lazy(() => import('./pages/Register'))
const Settings = lazy(() => import('./pages/Settings'))
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'))
const AdminShell = lazy(() => import('./components/AdminShell'))

function DashboardRedirect() {
  const { user } = useAuth()
  return <Navigate to={user?.role === 'ADMIN' ? '/admin' : '/user'} replace />
}

function PlaybackLayout() {
  const { user } = useAuth()
  return user?.role === 'ADMIN' ? <Layout /> : <UserLayout />
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <BrowserRouter>
          <Suspense fallback={<div className="min-h-screen bg-app-surface" />}>
            <Routes>
              <Route path="/" element={<Landing />} />
              <Route path="/signin" element={<SignIn />} />
              <Route path="/register" element={<Register />} />
              <Route element={<RequireAuth />}>
                <Route path="/browse" element={<DashboardRedirect />} />
                <Route path="/upload" element={<DashboardRedirect />} />
                <Route element={<PlaybackLayout />}>
                  <Route path="/watch/:videoId" element={<Watch />} />
                  <Route element={<RequireAuth role="USER" />}>
                    <Route path="/user" element={<Library />} />
                    <Route path="/user/upload" element={<Upload />} />
                    <Route path="/user/settings" element={<Settings />} />
                  </Route>
                </Route>
                <Route element={<RequireAuth role="ADMIN" />}>
                  <Route path="/admin/settings" element={
                    <AdminShell>
                      <main className="admin-main">
                        <div className="mx-auto max-w-[1400px] px-6 py-10 md:py-14"><Settings /></div>
                      </main>
                    </AdminShell>
                  } />
                  <Route path="/admin/*" element={<AdminDashboard />} />
                </Route>
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </AuthProvider>
    </MotionConfig>
  )
}
