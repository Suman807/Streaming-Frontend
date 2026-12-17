import { useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowUpRight, CloudUpload, Film, LoaderCircle, Play, Plus, Search, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { errorMessage } from '../api/client'
import type { Video } from '../api/types'
import { deleteOwnVideo, getVideoPage } from '../api/videos'
import { useCursorList } from '../api/useCursorList'
import { useAuth } from '../auth/useAuth'
import CursorControls from '../components/ui/CursorControls'
import { Thumbnail } from '../components/VideoCard'
import { DeleteDialog, IconAction } from '../components/ui/DashboardControls'
import { EASE } from '../theme/styles'
import { formatDate, thumbnailUrl } from '../utils/video'
import './library.css'

const recentCount = 6
const accentPill = 'inline-flex items-center gap-2 rounded-full bg-app-accent px-5 py-3 text-sm font-semibold text-app-surface transition-opacity hover:opacity-85'

function Poster({ video }: { video: Video }) {
  const url = video.cloudinary?.secureUrl ?? null
  const poster = thumbnailUrl(url, 1920)
  if (!poster) return null
  return (
    <img
      src={poster}
      srcSet={`${thumbnailUrl(url, 720)} 720w, ${thumbnailUrl(url, 1280)} 1280w, ${poster} 1920w`}
      sizes="(max-width: 767px) 100vw, calc(100vw - 4.5rem)"
      alt=""
      fetchPriority="high"
      onError={event => { event.currentTarget.hidden = true }}
      className="absolute inset-0 size-full object-cover object-[62%_center]"
    />
  )
}

function LibraryCard({ video, selected, onSelect }: { video: Video; selected: boolean; onSelect: () => void }) {
  return (
    <li className="user-video-card group relative rounded-xl" data-selected={selected}>
      <div className="user-card-art absolute inset-0 grid place-items-center overflow-hidden rounded-xl" aria-hidden="true">
        <Film className="size-7 text-app-ink/30" />
        <Thumbnail video={video} className="user-card-thumbnail absolute inset-0 size-full" />
        <div className="user-card-scrim absolute inset-0" />
      </div>
      <button
        type="button"
        aria-pressed={selected}
        aria-label={`Show ${video.title} in the showcase`}
        onClick={onSelect}
        className="relative block aspect-video w-full overflow-hidden rounded-xl text-left"
      >
        <span className="absolute inset-x-0 bottom-0 px-3 pb-3 pt-6">
          {video.uploadDate && <time dateTime={video.uploadDate} className="mb-1 block text-[0.6875rem] text-app-ink/75">{formatDate(video.uploadDate)}</time>}
          <span className="block truncate text-sm font-semibold" title={video.title}>{video.title}</span>
        </span>
      </button>
      {video.cloudinary?.secureUrl && (
        <Link
          to={`/watch/${video.id}`}
          state={{ video }}
          className="user-card-play absolute top-2 right-2 grid size-11 place-items-center rounded-full border border-app-ink/20 bg-app-surface/70 text-app-ink backdrop-blur-sm hover:bg-app-surface"
          aria-label={`Play ${video.title}`}
          title={`Play ${video.title}`}
        >
          <Play className="size-4 fill-current" aria-hidden="true" />
        </Link>
      )}
    </li>
  )
}

export default function Library() {
  const { user } = useAuth()
  return user ? <LibraryContent key={user.id} /> : null
}

function LibraryContent() {
  const list = useCursorList('library', getVideoPage)
  const { items: videos } = list
  const loadedVideos = videos ?? []
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [expanded, setExpanded] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Video | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [notice, setNotice] = useState('')
  const deletingRef = useRef(false)
  const searchInput = useRef<HTMLInputElement>(null)
  const heroHeading = useRef<HTMLHeadingElement>(null)
  const reducedMotion = useReducedMotion()

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(''), 5000)
    return () => window.clearTimeout(timer)
  }, [notice])

  const featured = loadedVideos.find(video => video.id === selectedId) ?? loadedVideos[0]
  const format = featured?.contentType?.split('/')[1]?.toUpperCase()
  const q = query.trim().toLowerCase()
  const filtering = q.length > 0
  const filtered = loadedVideos.filter(video => !filtering || video.title.toLowerCase().includes(q) || video.description?.toLowerCase().includes(q))
  const showGrid = expanded || filtering
  const visible = showGrid ? filtered : filtered.slice(0, recentCount)

  function selectVideo(video: Video) {
    setSelectedId(video.id)
    window.requestAnimationFrame(() => {
      heroHeading.current?.focus({ preventScroll: true })
      window.scrollTo({ top: 0, behavior: reducedMotion ? 'instant' : 'smooth' })
    })
  }

  async function confirmDelete() {
    if (!deleteTarget || deletingRef.current) return
    const { id, title } = deleteTarget
    deletingRef.current = true
    setDeleting(true)
    setDeleteError(null)
    try {
      await deleteOwnVideo(id)
      list.invalidate(video => video.id !== id)
      setSelectedId(current => current === id ? null : current)
      setDeleteTarget(null)
      setNotice(`Deleted “${title}”.`)
      window.requestAnimationFrame(() => heroHeading.current?.focus({ preventScroll: true }))
    } catch (err) {
      setDeleteError(errorMessage(err, 'Could not delete the video'))
    } finally {
      deletingRef.current = false
      setDeleting(false)
    }
  }

  return (
    <div className="relative">
      <header className="user-topbar">
        <IconAction label="Upload new video" to="/user/upload"><Plus aria-hidden="true" /></IconAction>
        <span className="justify-self-center rounded-full border border-app-ink/12 bg-app-surface/50 px-4 py-1.5 text-xs font-semibold tracking-wide text-app-ink/90 backdrop-blur-sm">Streamly</span>
        {loadedVideos.length > 0 && (
          <div className="justify-self-end">
            <IconAction label="Search your videos" onClick={() => searchInput.current?.focus()}><Search aria-hidden="true" /></IconAction>
          </div>
        )}
      </header>

      <section className="user-showcase" aria-labelledby="user-showcase-title" aria-busy={!videos && !list.error}>
        {featured && (
          <motion.div
            key={featured.id}
            className="absolute inset-0 -z-10"
            initial={reducedMotion ? false : { opacity: 0, scale: 1.025 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, ease: EASE }}
            aria-hidden="true"
          >
            <Poster video={featured} />
          </motion.div>
        )}
        <div className="user-showcase-scrim pointer-events-none absolute inset-0 -z-10" />
        <motion.div
          key={featured?.id ?? 'library'}
          initial={reducedMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.36, ease: EASE }}
          className="w-full max-w-[44rem]"
        >
          {featured && <p className="mb-3 text-xs font-semibold tracking-wide text-app-ink/75">{featured.id === loadedVideos[0]?.id ? 'Latest upload' : 'Selected video'}</p>}
          <h1 id="user-showcase-title" ref={heroHeading} tabIndex={-1} className="line-clamp-3 wrap-anywhere text-[clamp(2.25rem,6.2vw,5.5rem)] leading-[1.03] font-bold tracking-[-0.045em] outline-none">
            {featured?.title ?? (videos ? 'Welcome to your library' : 'Your library')}
          </h1>
          {featured ? (
            <>
              {(featured.uploadDate || format) && (
                <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs font-medium text-app-ink/75">
                  {featured.uploadDate && <time dateTime={featured.uploadDate}>Uploaded {formatDate(featured.uploadDate)}</time>}
                  {format && <span className="rounded-full border border-app-ink/15 bg-app-surface/45 px-2.5 py-1 backdrop-blur-sm">{format}</span>}
                </div>
              )}
              {featured.description && <p className="mt-3 max-w-prose line-clamp-3 wrap-anywhere text-sm leading-relaxed text-app-ink/80 sm:text-base">{featured.description}</p>}
              <div className="user-showcase-actions mt-6 flex items-center gap-3">
                {featured.cloudinary?.secureUrl && <IconAction label="Play video" tone="primary" to={`/watch/${featured.id}`}><Play className="fill-current" aria-hidden="true" /></IconAction>}
                <IconAction label="Delete video" tone="danger" onClick={() => { setDeleteError(null); setDeleteTarget(featured) }}><Trash2 aria-hidden="true" /></IconAction>
              </div>
            </>
          ) : list.error && !videos ? (
            <CursorControls list={list} />
          ) : videos && !list.loading ? (
            <>
              <p className="mt-4 text-sm leading-relaxed text-app-ink/75 sm:text-base">Upload a video to start your personal streaming library.</p>
              <Link to="/user/upload" className={`${accentPill} mt-6`}><CloudUpload className="size-4" aria-hidden="true" />Upload Your First Video</Link>
            </>
          ) : (
            <p role="status" className="mt-4 flex items-center gap-2 text-sm text-app-ink/70">
              <LoaderCircle className="size-4 motion-safe:animate-spin" aria-hidden="true" />Loading your videos…
            </p>
          )}
        </motion.div>
      </section>

      {(loadedVideos.length > 0 || list.nextPageToken || (videos && list.error)) && (
        <section className="user-library" aria-labelledby="user-library-title">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 id="user-library-title" className="text-xl font-semibold tracking-tight sm:text-2xl">Your videos</h2>
            <div className="flex flex-wrap items-center gap-3 max-sm:w-full">
              <label className="relative min-w-0 flex-1 sm:w-52">
                <span className="sr-only">Search loaded videos</span>
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-app-ink/55" aria-hidden="true" />
                <input ref={searchInput} type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search loaded videos" className="w-full rounded-full border border-app-ink/15 bg-app-ink/4 py-2 pr-3 pl-9 text-sm text-app-ink placeholder:text-app-ink/55" />
              </label>
              {(loadedVideos.length > recentCount || list.nextPageToken) && !filtering && (
                <button type="button" aria-expanded={expanded} aria-controls="user-video-list" onClick={() => setExpanded(value => !value)} className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-2 text-sm font-medium text-app-ink/75 transition-colors hover:text-app-accent">
                  {expanded ? 'Show less' : 'See all'}
                  {!expanded && <ArrowUpRight className="size-4" aria-hidden="true" />}
                </button>
              )}
            </div>
          </div>
          <ul id="user-video-list" className={showGrid ? 'user-video-grid' : 'user-video-shelf'}>
            {visible.map(video => <LibraryCard key={video.id} video={video} selected={video.id === featured?.id} onSelect={() => selectVideo(video)} />)}
          </ul>
          {filtering && visible.length === 0 && <p role="status" className="mt-6 text-sm text-app-ink/65">No loaded videos match “{query.trim()}”.</p>}
          {(showGrid || list.error) && <CursorControls list={list} />}
        </section>
      )}
      <div role="status" className={notice ? 'user-library-notice rounded-xl border border-app-ink/15 bg-app-panel px-4 py-3 text-sm shadow-lg' : 'sr-only'}>{notice}</div>
      {deleteTarget && (
        <DeleteDialog
          title="Delete video?"
          description={`Permanently delete “${deleteTarget.title}” from your library? This action cannot be undone.`}
          confirmLabel="Delete video"
          busy={deleting}
          error={deleteError}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => void confirmDelete()}
        />
      )}
    </div>
  )
}
