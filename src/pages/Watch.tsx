import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowLeft } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { findInPages, getAdminVideoPage, getVideoPage } from '../api/videos'
import { errorMessage } from '../api/client'
import type { Role, Video } from '../api/types'
import { useAuth } from '../auth/useAuth'
import { Thumbnail } from '../components/VideoCard'
import { formatDate } from '../utils/video'
import { EASE, pillGhost } from '../theme/styles'

function BackLink() {
  const { user } = useAuth()
  return (
    <Link to={user?.role === 'ADMIN' ? '/admin/videos' : '/user'} className="inline-flex items-center gap-2 text-sm text-white/60 hover:text-white">
      <ArrowLeft className="w-4 h-4" aria-hidden="true" /> Back to library
    </Link>
  )
}

export default function Watch() {
  const { videoId } = useParams()
  const { user } = useAuth()
  return user && videoId ? <WatchVideo key={user.id + ':' + user.role + ':' + videoId} videoId={videoId} role={user.role} /> : null
}

function WatchVideo({ videoId, role }: { videoId: string; role: Role }) {
  const [result, setResult] = useState<{ video: Video | undefined; upNext: Video[] } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    const fetchPage = role === 'ADMIN' ? getAdminVideoPage : getVideoPage

    async function loadVideo() {
      try {
        const first = await fetchPage({ signal })
        const video = await findInPages(videoId, fetchPage, signal, first)
        if (!signal.aborted) setResult({ video, upNext: first.items.filter(item => item.id !== videoId).slice(0, 8) })
      } catch (err) {
        if (!signal.aborted) setError(errorMessage(err, 'Failed to load video'))
      }
    }

    void loadVideo()
    return () => { controller.abort() }
  }, [attempt, role, videoId])

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [videoId])

  const video = result?.video

  if (!video) {
    if (error || result) {
      return (
        <div className="space-y-6">
          <BackLink />
          <div role="alert" className="rounded-xl border border-red-400/30 bg-red-500/10 text-red-200 text-sm px-4 py-3">
            {error ?? 'Video not found'}
          </div>
          {error && <button type="button" className={pillGhost} onClick={() => { setError(null); setAttempt(value => value + 1) }}>Try again</button>}
        </div>
      )
    }
    return (
      <div className="space-y-6 animate-pulse" aria-label="Loading video">
        <div className="aspect-video rounded-2xl bg-white/[0.04]" />
        <div className="h-6 w-1/2 rounded bg-white/10" />
      </div>
    )
  }

  const upNext = result?.upNext ?? []
  const format = video.contentType?.split('/')[1]?.toUpperCase()

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px]">
      <motion.div
        key={video.id}
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: EASE }}
        className="min-w-0 space-y-6"
      >
        <BackLink />

        <div className="rounded-2xl overflow-hidden border border-white/10 bg-black shadow-2xl shadow-[#00d2ff]/5">
          {video.cloudinary?.secureUrl ? (
            // The browser streams the file with HTTP range requests (chunks),
            // so seeking works without downloading the whole video.
            <video
              key={video.id}
              className="w-full aspect-video bg-black"
              src={video.cloudinary.secureUrl}
              controls
              autoPlay
              playsInline
              preload="metadata"
            >
              Your browser does not support HTML5 video.
            </video>
          ) : (
            <div className="aspect-video grid place-items-center text-sm text-red-200">
              This video has no playable URL.
            </div>
          )}
        </div>

        <div>
          <h1 className="text-2xl md:text-3xl font-semibold tracking-tight">{video.title}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-white/50">
            <span className="w-8 h-8 rounded-full bg-linear-to-br from-[#00d2ff] to-[#0B2551] grid place-items-center text-sm font-semibold text-white">
              {video.title.charAt(0).toUpperCase()}
            </span>
            {video.uploadDate && <span>Uploaded {formatDate(video.uploadDate)}</span>}
            {format && (
              <span className="px-2 py-0.5 rounded-full border border-white/10 text-white/60">{format}</span>
            )}
          </div>
        </div>

        {video.description && (
          <div className="liquid-glass rounded-2xl p-5">
            <p className="text-sm text-white/70 leading-[1.7] whitespace-pre-wrap">{video.description}</p>
          </div>
        )}
      </motion.div>

      <aside aria-label="Up next">
        <h2 className="text-sm font-semibold mb-4 lg:mt-10">Up next</h2>
        {upNext.length === 0 ? (
          <p className="text-sm text-white/50">
            Nothing else yet.{' '}
            <Link to={role === 'ADMIN' ? '/admin/videos' : '/user/upload'} className="text-[#00d2ff] hover:underline">
              {role === 'ADMIN' ? 'View all videos' : 'Upload another video'}
            </Link>
          </p>
        ) : (
          <ul className="space-y-2">
            {upNext.map((v) => (
              <li key={v.id}>
                <Link
                  to={`/watch/${v.id}`}
                  state={{ video: v }}
                  className="group flex gap-3 rounded-xl p-2 hover:bg-white/[0.04] transition-colors"
                >
                  <Thumbnail video={v} className="w-36 shrink-0 rounded-lg" />
                  <div className="min-w-0 py-0.5">
                    <p className="text-sm font-medium leading-snug line-clamp-2">{v.title}</p>
                    {v.uploadDate && <p className="mt-1 text-xs text-white/45">{formatDate(v.uploadDate)}</p>}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </aside>
    </div>
  )
}
