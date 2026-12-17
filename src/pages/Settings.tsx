import { useId, useRef, useState } from 'react'
import type { ReactNode, SubmitEvent } from 'react'
import { Check, Circle, Eye, EyeOff } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { errorMessage } from '../api/client'
import { changePassword, changeUsername, deleteOwnAccount } from '../api/videos'
import { useAuth } from '../auth/useAuth'
import { DeleteDialog } from '../components/ui/DashboardControls'
import { pillGhost, pillPrimary } from '../theme/styles'

const cardFrame = 'flex h-full min-w-0 flex-col justify-between overflow-hidden rounded-2xl border'
const card = `${cardFrame} border-app-ink/10 bg-app-panel`
const cardBody = 'space-y-4 p-5 sm:p-6'
const inputField = 'field min-h-11 border-app-ink/12 bg-app-surface/70 text-app-ink focus:border-app-accent/55 focus:ring-2 focus:ring-app-accent/15'
const muted = 'text-sm leading-relaxed text-app-ink/65'
const secondaryPill = `${pillGhost} shrink-0 disabled:cursor-wait disabled:opacity-50`

type Operation = 'email' | 'password' | 'delete' | 'signout' | 'withdraw'

function FormFooter({ children, hint }: { children: ReactNode; hint?: ReactNode }) {
  return (
    <div className="flex min-h-20 flex-wrap items-center justify-end gap-3 border-t border-app-ink/8 bg-app-ink/3 px-5 py-4 sm:px-6">
      {hint && <div className={`${muted} min-w-0 grow basis-48 wrap-anywhere`}>{hint}</div>}
      <div className="max-w-full shrink-0 [&>button]:max-w-full">{children}</div>
    </div>
  )
}

function PasswordField({ label, value, onChange, autoComplete, disabled, toggle = false, minLength, describedBy }: {
  label: string
  value: string
  onChange: (value: string) => void
  autoComplete: 'current-password' | 'new-password'
  disabled: boolean
  toggle?: boolean
  minLength?: number
  describedBy?: string
}) {
  const id = useId()
  const [visible, setVisible] = useState(false)
  const Icon = visible ? EyeOff : Eye
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-app-ink/85">{label}</label>
      <div className="relative mt-2">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          className={`${inputField}${toggle ? ' pr-12' : ''}`}
          value={value}
          onChange={event => onChange(event.target.value)}
          autoComplete={autoComplete}
          aria-describedby={describedBy}
          minLength={minLength}
          required
          disabled={disabled}
        />
        {toggle && (
          <button
            type="button"
            aria-label={`${visible ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
            aria-controls={id}
            disabled={disabled}
            onClick={() => setVisible(current => !current)}
            className="absolute inset-y-0 right-1 grid w-10 place-items-center rounded-lg text-app-ink/60 transition-colors hover:text-app-ink focus-visible:outline-offset-[-4px] disabled:opacity-50"
          >
            <Icon className="size-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  )
}

function PasswordRule({ met, children }: { met: boolean; children: ReactNode }) {
  const Icon = met ? Check : Circle
  return (
    <li className={`flex items-center gap-2 ${met ? 'text-app-accent' : 'text-app-ink/60'}`}>
      <Icon className="size-3.5" aria-hidden="true" />
      <span className="sr-only">{met ? 'Met: ' : 'Not met: '}</span>
      {children}
    </li>
  )
}

export default function Settings() {
  const { user, username, logout, clearLocalSession, withdrawCookies } = useAuth()
  const navigate = useNavigate()
  const passwordRules = useId()
  const canEditAccount = user?.role === 'USER'
  const [newUsername, setNewUsername] = useState(username ?? '')
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [deletePassword, setDeletePassword] = useState('')
  const [failure, setFailure] = useState<{ operation: Operation; message: string } | null>(null)
  const [pending, setPending] = useState<Operation | null>(null)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const running = useRef(false)
  const deleteButton = useRef<HTMLButtonElement>(null)
  const busy = pending !== null
  const updatedEmail = newUsername.trim()
  const emailChanged = updatedEmail !== '' && updatedEmail !== username

  async function run(operation: Operation, action: () => Promise<void>, fallback: string) {
    if (running.current) return
    running.current = true
    setPending(operation)
    setFailure(null)
    try {
      await action()
      if (operation !== 'signout' && operation !== 'withdraw') clearLocalSession()
      navigate('/signin', { replace: true })
    } catch (err) {
      setFailure({ operation, message: errorMessage(err, fallback) })
    } finally {
      running.current = false
      setPending(null)
    }
  }

  function submitEmail(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (emailChanged) void run('email', () => changeUsername(updatedEmail), 'Could not change your email')
  }

  function submitPassword(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    void run('password', () => changePassword(currentPassword, newPassword), 'Could not change your password')
  }

  function requestDeletion(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (running.current) return
    setFailure(null)
    setConfirmingDelete(true)
  }

  function cancelDeletion() {
    setConfirmingDelete(false)
    setFailure(null)
    window.requestAnimationFrame(() => deleteButton.current?.focus())
  }

  const signOutButton = (
    <button type="button" className={`${secondaryPill} px-4! py-2!`} disabled={busy} onClick={() => void run('signout', logout, 'Could not sign out')}>
      {pending === 'signout' ? 'Signing out…' : 'Sign out'}
    </button>
  )

  return (
    <div className="mx-auto grid w-full max-w-6xl grid-cols-1 gap-6 scheme-dark lg:grid-cols-2">
      <header className="lg:col-span-2">
        <p className="text-sm font-medium text-app-accent">Account</p>
        <h1 className="mt-2 text-4xl font-semibold tracking-tight">Settings</h1>
      </header>

      <section aria-label="Account summary" className={`${card}${canEditAccount ? ' lg:col-span-2' : ''}`}>
        <div className={canEditAccount ? 'flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5' : cardBody}>
          <div className="flex min-w-0 items-center gap-3">
            <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full border border-app-accent/25 bg-app-accent/10 text-sm font-semibold text-app-accent">
              {username?.charAt(0).toUpperCase()}
            </span>
            <p className="min-w-0 wrap-anywhere text-sm font-medium">{username}</p>
          </div>
          {canEditAccount && signOutButton}
          {failure?.operation === 'signout' && <p role="alert" className="w-full wrap-anywhere text-sm text-app-danger-text">{failure.message}</p>}
        </div>
        {!canEditAccount && <FormFooter>{signOutButton}</FormFooter>}
      </section>

      {canEditAccount && (
        <>
          <form aria-labelledby="settings-email-title" onSubmit={submitEmail} className={card}>
            <div className={cardBody}>
              <h2 id="settings-email-title" className="text-lg font-semibold">Change email</h2>
              <label className="block text-sm font-medium text-app-ink/85">
                New email
                <input type="email" autoComplete="email" className={`${inputField} mt-2`} value={newUsername} onChange={event => setNewUsername(event.target.value)} required disabled={busy} />
              </label>
            </div>
            <FormFooter hint={
              <>
                <p>Your email is your username. You’ll sign in again after changing it.</p>
                {failure?.operation === 'email' && <p role="alert" className="mt-2 text-app-danger-text">{failure.message}</p>}
              </>
            }>
              <button className={pillPrimary} disabled={busy || !emailChanged}>{pending === 'email' ? 'Saving…' : 'Save email'}</button>
            </FormFooter>
          </form>

          <form aria-labelledby="settings-password-title" onSubmit={submitPassword} className={card}>
            <div className={cardBody}>
              <h2 id="settings-password-title" className="text-lg font-semibold">Change password</h2>
              <PasswordField label="Current password" value={currentPassword} onChange={setCurrentPassword} autoComplete="current-password" disabled={busy} toggle />
              <PasswordField label="New password" value={newPassword} onChange={setNewPassword} autoComplete="new-password" minLength={9} disabled={busy} toggle describedBy={passwordRules} />
            </div>
            <FormFooter hint={
              <>
                <ul id={passwordRules} aria-live="polite" className="space-y-1">
                  <PasswordRule met={newPassword.length >= 9}>At least 9 characters</PasswordRule>
                  <PasswordRule met={/[\p{P}\p{S}]/u.test(newPassword)}>One special character</PasswordRule>
                </ul>
                {failure?.operation === 'password' && <p role="alert" className="mt-2 text-app-danger-text">{failure.message}</p>}
              </>
            }>
              <button className={pillPrimary} disabled={busy}>{pending === 'password' ? 'Changing password…' : 'Change password'}</button>
            </FormFooter>
          </form>
        </>
      )}

      <section aria-labelledby="settings-cookie-title" className={card}>
        <div className={`${cardBody} wrap-anywhere`}>
          <div className="space-y-1">
            <h2 id="settings-cookie-title" className="text-lg font-semibold">Cookie preference</h2>
            <p className={muted}>The refresh cookie keeps you signed in. Withdrawing consent signs you out and clears it.</p>
          </div>
          {failure?.operation === 'withdraw' && <p role="alert" className="text-sm text-app-danger-text">{failure.message}</p>}
        </div>
        <FormFooter>
          <button type="button" className={`${secondaryPill} wrap-anywhere text-center`} disabled={busy} onClick={() => void run('withdraw', withdrawCookies, 'Could not clear the refresh cookie')}>
            {pending === 'withdraw' ? 'Withdrawing consent…' : 'Withdraw consent and sign out'}
          </button>
        </FormFooter>
      </section>

      {canEditAccount && (
        <form aria-labelledby="settings-delete-title" onSubmit={requestDeletion} className={`${cardFrame} border-app-danger/45 bg-app-danger/8`}>
          <div className={cardBody}>
            <div className="space-y-1">
              <h2 id="settings-delete-title" className="text-lg font-semibold text-app-danger-text">Delete account</h2>
              <p className={muted}>This permanently removes your account and all your videos.</p>
            </div>
            <PasswordField label="Current password" value={deletePassword} onChange={setDeletePassword} autoComplete="current-password" disabled={busy} />
          </div>
          <FormFooter>
            <button ref={deleteButton} className="rounded-full bg-app-danger px-5 py-3 text-sm font-semibold text-app-ink transition-colors hover:bg-app-danger-hover disabled:opacity-50" disabled={busy}>Delete my account</button>
          </FormFooter>
        </form>
      )}

      {confirmingDelete && (
        <DeleteDialog
          title="Delete your account?"
          description="Your account and all your videos will be permanently deleted. This action cannot be undone."
          confirmLabel="Delete my account"
          busy={busy}
          error={failure?.operation === 'delete' ? failure.message : null}
          onCancel={cancelDeletion}
          onConfirm={() => void run('delete', () => deleteOwnAccount(deletePassword), 'Could not delete your account')}
        />
      )}
    </div>
  )
}
