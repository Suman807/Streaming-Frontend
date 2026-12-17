import { useEffect, useId, useRef } from 'react'
import type { ReactNode, MouseEvent } from 'react'
import { LoaderCircle } from 'lucide-react'
import { Link } from 'react-router-dom'
import { pillGhost } from '../../theme/styles'

type IconActionProps = {
  label: string
  children: ReactNode
  tone?: 'primary' | 'danger'
  disabled?: boolean
} & ({ to: string } | { onClick: (event: MouseEvent<HTMLButtonElement>) => void })

export function IconAction(props: IconActionProps) {
  const { label, children, tone } = props
  const color = tone === 'primary'
    ? 'border-transparent bg-app-accent text-app-surface hover:opacity-85'
    : tone === 'danger'
      ? 'border-app-ink/15 bg-app-surface/50 text-app-ink hover:border-app-danger hover:bg-app-danger'
      : 'border-app-ink/15 bg-app-surface/50 text-app-ink hover:bg-app-ink/15'
  const className = `grid size-10 shrink-0 place-items-center rounded-full border backdrop-blur-sm transition-colors disabled:cursor-wait disabled:opacity-60 [&>svg]:size-4 ${color}`
  return 'to' in props
    ? <Link to={props.to} className={className} title={label} aria-label={label}>{children}</Link>
    : <button type="button" className={className} title={label} aria-label={label} disabled={props.disabled} onClick={props.onClick}>{children}</button>
}

export function DeleteDialog({ title, description, confirmLabel, busy, error, onCancel, onConfirm }: {
  title: string
  description: string
  confirmLabel: string
  busy: boolean
  error: string | null
  onCancel: () => void
  onConfirm: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const cancel = useRef<HTMLButtonElement>(null)
  const titleId = useId()
  const descriptionId = useId()

  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    cancel.current?.focus()
    return () => { element?.close() }
  }, [])

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onCancel={event => { event.preventDefault(); if (!busy) onCancel() }}
      className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl border border-app-ink/15 bg-app-panel p-6 text-app-ink shadow-2xl backdrop:bg-app-surface/75"
    >
      <h2 id={titleId} className="text-xl font-semibold">{title}</h2>
      <p id={descriptionId} className="mt-3 wrap-anywhere text-sm leading-6 text-app-ink/75">{description}</p>
      {error && <p role="alert" className="mt-4 text-sm text-app-danger-text">{error}</p>}
      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <button ref={cancel} type="button" disabled={busy} onClick={onCancel} className={`${pillGhost} disabled:opacity-50`}>Cancel</button>
        <button type="button" aria-disabled={busy} onClick={onConfirm} className="inline-flex items-center gap-2 rounded-full bg-app-danger px-5 py-3 text-sm font-semibold text-app-ink transition-colors hover:bg-app-danger-hover aria-disabled:opacity-65">
          {busy && <LoaderCircle className="size-4 motion-safe:animate-spin" aria-hidden="true" />}
          {busy ? 'Deleting…' : confirmLabel}
        </button>
      </div>
    </dialog>
  )
}
