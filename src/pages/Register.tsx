import { useState } from 'react'
import type { SubmitEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { register } from '../api/auth'
import { errorMessage } from '../api/client'
import Backdrop from '../components/ui/Backdrop'
import LogoMark from '../components/brand/LogoMark'
import { pageShell, pillPrimary } from '../theme/styles'

export default function Register() {
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(event: SubmitEvent) {
    event.preventDefault()
    if (password !== confirmPassword) return setError('Passwords do not match.')
    setBusy(true)
    setError(null)
    try {
      await register(username.trim(), password)
      navigate('/signin', { replace: true })
    } catch (err) {
      setError(errorMessage(err, 'Registration failed'))
    } finally {
      setBusy(false)
    }
  }

  return <div className={pageShell}>
    <Backdrop />
    <div className="relative z-10 min-h-screen grid place-items-center px-6 py-12">
      <form onSubmit={submit} className="liquid-glass w-full max-w-sm rounded-3xl bg-black/40 p-8 space-y-5">
        <LogoMark className="w-10 h-10" />
        <h1 className="text-3xl font-semibold">Create your account</h1>
        <label className="block text-sm text-white/70">Email
          <input type="email" className="field mt-2" value={username} onChange={e => setUsername(e.target.value)} autoComplete="username" required />
        </label>
        <label className="block text-sm text-white/70">Password
          <input type="password" className="field mt-2" value={password} onChange={e => setPassword(e.target.value)} autoComplete="new-password" minLength={9} required />
        </label>
        <label className="block text-sm text-white/70">Confirm password
          <input type="password" className="field mt-2" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} autoComplete="new-password" required />
        </label>
        <p className="text-xs text-white/50">Use at least 9 characters and one special character.</p>
        {error && <p role="alert" className="text-sm text-red-200">{error}</p>}
        <button className={`${pillPrimary} w-full justify-center`} disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</button>
        <p className="text-center text-sm text-white/60">Already registered? <Link className="text-[#00d2ff] hover:underline" to="/signin">Sign in</Link></p>
      </form>
    </div>
  </div>
}
