import { pillGhost } from '../../theme/styles'

export default function CursorControls({ list, label = 'Load more' }: {
  list: {
    loading: boolean
    error: string | null
    restart: boolean
    nextPageToken: string | null
    loadMore: () => void
    retry: () => void
  }
  label?: string
}) {
  if (!list.loading && !list.error && !list.nextPageToken) return null
  return (
    <div className="mt-4 flex flex-wrap items-center gap-3">
      {list.error && <p role="alert" className="text-sm text-app-danger-text">{list.error}</p>}
      {list.loading && <p role="status" className="text-sm text-app-ink/70">Loading records…</p>}
      {(list.error || list.nextPageToken) && (
        <button type="button" className={pillGhost} disabled={list.loading} onClick={list.error ? list.retry : list.loadMore}>
          {list.restart ? 'Reload from start' : list.error ? 'Try again' : label}
        </button>
      )}
    </div>
  )
}
