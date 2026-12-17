import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { MouseEvent } from 'react'
import { ListFilter, LoaderCircle, Play, RefreshCw, Search, Trash2, UserRound, UserRoundX, X } from 'lucide-react'
import { motion, useReducedMotion } from 'framer-motion'
import { Navigate, matchPath, useLocation, useNavigate } from 'react-router-dom'
import { errorMessage } from '../api/client'
import type { User, Video } from '../api/types'
import { deleteAdminVideo, deleteUser, deleteUserVideos, findInPages, getAdminUserPage, getAdminUserVideoPage, getAdminVideoPage } from '../api/videos'
import { useCursorList } from '../api/useCursorList'
import CursorControls from '../components/ui/CursorControls'
import { useAuth } from '../auth/useAuth'
import AdminShell from '../components/AdminShell'
import { DeleteDialog, IconAction } from '../components/ui/DashboardControls'
import { Thumbnail } from '../components/VideoCard'
import { EASE, pillGhost } from '../theme/styles'
import { formatDate, thumbnailUrl } from '../utils/video'

type Selection = { kind: 'user' | 'video'; id: string }
type DeleteAction =
  | { kind: 'video'; video: Video }
  | { kind: 'user' | 'bulk'; user: User }

const videoCount = (count: number) => count + (count === 1 ? ' video' : ' videos')
const avatarText = (name: string) => name.split('@')[0].slice(0, 2).toUpperCase()

export default function AdminDashboard() {
  const { user } = useAuth()
  return user ? <AdminDashboardContent key={user.id} admin={user} /> : null
}

function AdminDashboardContent({ admin }: { admin: User }) {
  const { clearLocalSession } = useAuth()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const reducedMotion = useReducedMotion()
  const scopeId = matchPath('/admin/users/:userId/videos', pathname)?.params.userId
  const profileId = matchPath('/admin/users/:userId', pathname)?.params.userId
  const isOverview = pathname.replace(/\/$/, '') === '/admin'
  const showUsers = !scopeId && Boolean(matchPath('/admin/users/*', pathname))
  const validRoute = isOverview || profileId || scopeId
    || matchPath('/admin/users', pathname) || matchPath('/admin/videos', pathname)
  const detailsId = scopeId ?? profileId
  const [searchOpen, setSearchOpen] = useState(false)
  const usersList = useCursorList('admin-users', getAdminUserPage, Boolean(validRoute))
  const allVideosList = useCursorList('admin-videos', getAdminVideoPage, Boolean(validRoute && (!detailsId || searchOpen)))
  const fetchScopedPage = useCallback(
    (options?: Parameters<typeof getAdminVideoPage>[0]) => getAdminUserVideoPage(detailsId ?? '', options),
    [detailsId],
  )
  const scopedVideos = useCursorList(detailsId ?? '', fetchScopedPage, Boolean(detailsId))
  const { items: users } = usersList
  const { items: videos } = allVideosList
  const activeList = showUsers ? usersList : scopeId ? scopedVideos : allVideosList
  const loading = activeList.loading
  const [lookup, setLookup] = useState<{ id: string; user?: User; error?: string } | null>(null)
  const [lookupAttempt, setLookupAttempt] = useState(0)
  const [selected, setSelected] = useState<(Selection & { path: string }) | null>(null)
  const [query, setQuery] = useState('')
  const [globalQuery, setGlobalQuery] = useState('')
  const [sort, setSort] = useState<'recent' | 'name'>('recent')
  const [table, setTable] = useState(false)
  const [target, setTarget] = useState<DeleteAction | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [toast, setToast] = useState<{ text: string; error?: boolean } | null>(null)
  const requestRunning = useRef(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const searchDialog = useRef<HTMLDialogElement>(null)
  const globalSearch = useRef<HTMLInputElement>(null)

  function refresh() {
    usersList.invalidate()
    allVideosList.invalidate()
    scopedVideos.invalidate()
    setLookup(null)
    setLookupAttempt(attempt => attempt + 1)
  }

  const listedProfile = users?.find(user => user.id === detailsId)

  useEffect(() => {
    if (!detailsId || listedProfile || detailsId === admin.id || usersList.loading) return
    if (!users && !usersList.error) return
    const controller = new AbortController()
    const initialPage = users && !usersList.error ? { items: users, nextPageToken: usersList.nextPageToken } : undefined
    findInPages(detailsId, getAdminUserPage, controller.signal, initialPage)
      .then(user => { if (!controller.signal.aborted) setLookup({ id: detailsId, user }) })
      .catch(error => {
        if (!controller.signal.aborted) setLookup({ id: detailsId, error: errorMessage(error, 'Could not load this user') })
      })
    return () => { controller.abort() }
  }, [admin.id, detailsId, listedProfile, lookupAttempt, users, usersList.error, usersList.loading, usersList.nextPageToken])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), toast.error ? 10000 : 6000)
    return () => window.clearTimeout(timer)
  }, [toast])

  const currentLookup = lookup?.id === detailsId ? lookup : null
  const profileUser = detailsId === admin.id ? admin : listedProfile ?? currentLookup?.user
  const usersById = useMemo(() => {
    const byId = new Map(users?.map(user => [user.id, user]))
    byId.set(admin.id, admin)
    if (profileUser) byId.set(profileUser.id, profileUser)
    return byId
  }, [admin, profileUser, users])
  const uploadsByUser = useMemo(() => {
    const grouped = new Map<string, Video[]>()
    for (const video of videos ?? []) {
      const uploads = grouped.get(video.userId)
      if (uploads) uploads.push(video)
      else grouped.set(video.userId, [video])
    }
    return grouped
  }, [videos])
  const countFor = (id: string) => id === detailsId && scopedVideos.items
    ? scopedVideos.items.length
    : uploadsByUser.get(id)?.length ?? 0
  const latestFor = (id: string) => id === detailsId
    ? scopedVideos.items?.[0]
    : uploadsByUser.get(id)?.[0]
  const activeSelection = selected?.path === pathname ? selected : null
  const listVideos = scopeId ? scopedVideos.items : videos
  const explicitUser = activeSelection?.kind === 'user' ? usersById.get(activeSelection.id) : undefined
  const explicitVideo = activeSelection?.kind === 'video' ? listVideos?.find(video => video.id === activeSelection.id) : undefined
  const defaultUser = users?.find(user => user.id === videos?.[0]?.userId) ?? users?.[0]
  const selectedUser = explicitVideo ? undefined : explicitUser ?? profileUser ?? (showUsers && !detailsId ? defaultUser : undefined)
  const selectedVideo = selectedUser ? undefined : explicitVideo ?? (!showUsers ? listVideos?.[0] : undefined)
  const owner = selectedUser ?? (selectedVideo ? usersById.get(selectedVideo.userId) : undefined)
  const artwork = selectedVideo ?? (selectedUser ? latestFor(selectedUser.id) : undefined)
  const cover = thumbnailUrl(artwork?.cloudinary?.secureUrl ?? null, 1600)
  const scopeName = scopeId ? profileUser?.username ?? 'selected user' : null
  const term = query.trim().toLowerCase()

  function matchesVideo(video: Video, search: string) {
    return [video.title, video.description, usersById.get(video.userId)?.username]
      .some(value => value?.toLowerCase().includes(search))
  }

  const visibleUsers = (users ?? []).filter(user => user.username.toLowerCase().includes(term))
  visibleUsers.sort((a, b) => {
    const byUpload = sort === 'recent'
      ? (latestFor(b.id)?.uploadDate ?? '').localeCompare(latestFor(a.id)?.uploadDate ?? '')
      : 0
    return byUpload || a.username.localeCompare(b.username)
  })
  const visibleVideos = (listVideos ?? []).filter(video => matchesVideo(video, term))
  if (sort === 'name') visibleVideos.sort((a, b) => a.title.localeCompare(b.title))
  const total = showUsers ? visibleUsers.length : visibleVideos.length
  const listLoaded = activeList.items !== null
  const globalTerm = globalQuery.trim().toLowerCase()
  const userMatches = globalTerm ? (users ?? []).filter(user => user.username.toLowerCase().includes(globalTerm)) : []
  const videoMatches = globalTerm ? (videos ?? []).filter(video => matchesVideo(video, globalTerm)) : []
  const unknownUploader = users && usersList.nextPageToken === null && !usersList.loading && !usersList.error
    ? 'Uploader unavailable'
    : 'Uploader not loaded'

  function browseTo(path: string) {
    setQuery('')
    setSelected(null)
    navigate(path)
  }

  function inspect(selection: Selection) {
    setSelected({ ...selection, path: pathname })
    if (window.matchMedia('(max-width: 767px)').matches || (title.current?.getBoundingClientRect().bottom ?? 0) < 0) {
      window.scrollTo({ top: 0, behavior: reducedMotion ? 'instant' : 'smooth' })
    }
  }

  function openGlobalSearch() {
    setGlobalQuery('')
    setSearchOpen(true)
    searchDialog.current?.showModal()
    globalSearch.current?.focus()
  }

  function openSearchResult(selection: Selection) {
    const path = selection.kind === 'user' ? '/admin/users/' + selection.id : '/admin/videos'
    searchDialog.current?.close()
    setQuery('')
    setSelected({ ...selection, path })
    navigate(path)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  function requestDelete(action: DeleteAction, event: MouseEvent<HTMLButtonElement>) {
    trigger.current = event.currentTarget
    setDeleteError(null)
    setTarget(action)
  }

  function dismissDelete(restoreToTrigger = true) {
    setTarget(null)
    window.requestAnimationFrame(() => {
      const button = trigger.current
      if (restoreToTrigger && button?.isConnected) button.focus()
      else title.current?.focus()
    })
  }

  async function confirmDelete() {
    if (!target || requestRunning.current) return
    requestRunning.current = true
    setDeleting(true)
    setDeleteError(null)
    try {
      let message: string
      if (target.kind === 'video') {
        await deleteAdminVideo(target.video.id)
        allVideosList.invalidate(video => video.id !== target.video.id)
        scopedVideos.invalidate(video => video.id !== target.video.id)
        message = 'Deleted “' + target.video.title + '”.'
      } else {
        const user = target.user
        if (target.kind === 'user') {
          await deleteUser(user.id)
          usersList.invalidate(item => item.id !== user.id)
          setLookup(current => current?.id === user.id ? null : current)
          if (admin?.id === user.id) {
            clearLocalSession()
            navigate('/signin', { replace: true })
            return
          }
          if (scopeId === user.id || profileId === user.id) browseTo('/admin/users')
        } else {
          await deleteUserVideos(user.id)
        }
        allVideosList.invalidate(video => video.userId !== user.id)
        scopedVideos.invalidate(video => video.userId !== user.id)
        message = target.kind === 'user' ? 'Deleted ' + user.username + ' and their videos.' : 'Deleted all videos belonging to ' + user.username + '.'
      }
      dismissDelete(target.kind === 'bulk')
      setToast({ text: message })
      setSelected(null)
    } catch (err) {
      const message = errorMessage(err, 'Could not complete deletion')
      setDeleteError(message)
      setToast({ text: message, error: true })
    } finally {
      requestRunning.current = false
      setDeleting(false)
    }
  }

  function userActions(user: User, includeVideos = true) {
    return <>
      {includeVideos && <IconAction label={'Show videos by ' + user.username} onClick={() => browseTo('/admin/users/' + user.id + '/videos')}><ListFilter /></IconAction>}
      <IconAction label={'Delete all videos by ' + user.username} tone="danger" disabled={loading} onClick={event => requestDelete({ kind: 'bulk', user }, event)}><Trash2 /></IconAction>
      <IconAction label={'Delete user ' + user.username} tone="danger" disabled={loading} onClick={event => requestDelete({ kind: 'user', user }, event)}><UserRoundX /></IconAction>
    </>
  }

  function videoAction(video: Video) {
    return <IconAction label={'Delete video ' + video.title} tone="danger" disabled={loading} onClick={event => requestDelete({ kind: 'video', video }, event)}><Trash2 /></IconAction>
  }

  const confirmLabel = target?.kind === 'video' ? 'Delete video' : target?.kind === 'bulk' ? 'Delete all videos' : 'Delete user'
  let confirmation = ''
  if (target?.kind === 'video') {
    confirmation = 'Permanently delete “' + target.video.title + '”? This action cannot be undone.'
  } else if (target) {
    confirmation = target.kind === 'bulk'
      ? 'Are you sure you want to permanently delete all videos belonging to ' + target.user.username + '? This action cannot be undone.'
      : 'Permanently delete ' + target.user.username + ' and all associated videos? This action cannot be undone.'
  }

  if (!validRoute) return <Navigate to="/admin" replace />

  return (
    <AdminShell onBrowse={() => { setQuery(''); setSelected(null) }} onProfile={() => setSelected(null)}>
      <main className="admin-main">
        <header className="admin-topbar">
          <IconAction label="Search users and videos" onClick={openGlobalSearch}><Search /></IconAction>
          <span className="rounded-full border border-app-ink/15 bg-app-surface/45 px-4 py-2 text-xs font-medium tracking-wide text-app-ink/85 backdrop-blur-sm">Admin Console</span>
          <IconAction label="Refresh users and videos" onClick={refresh} disabled={loading}>{loading ? <LoaderCircle className="motion-safe:animate-spin" /> : <RefreshCw />}</IconAction>
        </header>

        <section className="admin-spotlight" aria-labelledby="admin-spotlight-title">
          {cover && <img key={cover} src={cover} alt="" className="admin-spotlight-image" fetchPriority="high" />}
          <div className="admin-spotlight-scrim" aria-hidden="true" />
          <motion.div
            key={selectedUser?.id ?? selectedVideo?.id ?? 'overview'}
            className="relative max-w-2xl"
            initial={reducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.22, ease: EASE }}
          >
            <h1 id="admin-spotlight-title" ref={title} tabIndex={-1} className="wrap-anywhere text-4xl leading-tight font-semibold tracking-tight sm:text-5xl lg:text-6xl">
              {selectedUser?.username ?? selectedVideo?.title ?? (isOverview ? 'Admin dashboard' : showUsers ? 'All users' : 'All videos')}
            </h1>
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-app-ink/75">
              {selectedUser && <>
                <span className="rounded-full border border-app-ink/15 bg-app-ink/10 px-3 py-1">{selectedUser.role === 'ADMIN' ? 'Administrator' : 'User'}</span>
                {(videos || scopedVideos.items) && <span>{videoCount(countFor(selectedUser.id))} loaded</span>}
              </>}
              {selectedVideo && <>
                {owner && <span className="wrap-anywhere">{owner.username}</span>}
                {selectedVideo.uploadDate && <span>Uploaded {formatDate(selectedVideo.uploadDate)}</span>}
                {selectedVideo.contentType && <span className="rounded-full border border-app-ink/15 bg-app-ink/10 px-3 py-1">{selectedVideo.contentType.split('/').at(-1)?.toUpperCase()}</span>}
              </>}
              {!selectedVideo && !selectedUser && <>
                {users && <span>{users.length} {users.length === 1 ? 'user' : 'users'} loaded</span>}
                {listVideos && <span>{videoCount(listVideos.length)} loaded</span>}
              </>}
            </div>
            {selectedVideo?.description && <p className="mt-4 line-clamp-2 max-w-lg text-sm leading-6 text-app-ink/80">{selectedVideo.description}</p>}
            {detailsId && currentLookup?.error && !profileUser && (
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <p role="alert" className="text-sm text-app-danger-text">{currentLookup.error}</p>
                <button type="button" className={pillGhost} onClick={() => { setLookup(null); setLookupAttempt(value => value + 1) }}>Retry user lookup</button>
              </div>
            )}
            {detailsId && currentLookup && !currentLookup.error && !profileUser && <p role="status" className="mt-3 text-sm">User not found.</p>}
            {profileId && selectedUser?.id === profileId && <p className="mt-3 wrap-anywhere text-sm text-app-ink/70">Account ID {selectedUser.id}</p>}
            {(selectedVideo || selectedUser) && (
              <div className="mt-6 flex flex-wrap gap-3" aria-label="Spotlight actions">
                {selectedVideo && <IconAction label="Play video preview" to={'/watch/' + selectedVideo.id} tone="primary"><Play /></IconAction>}
                {selectedUser && selectedUser.id !== profileId && <IconAction label="View user profile" to={'/admin/users/' + selectedUser.id} tone="primary"><UserRound /></IconAction>}
                {owner && userActions(owner)}
                {selectedVideo && videoAction(selectedVideo)}
              </div>
            )}
          </motion.div>
        </section>

        <section aria-label="Manage users and videos" className="admin-browser">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <nav aria-label="Management views" className="inline-flex gap-1 rounded-full border border-app-ink/10 bg-app-ink/5 p-1 text-sm font-medium">
                <button type="button" aria-pressed={showUsers} className="admin-tab" onClick={() => browseTo('/admin/users')}>All users</button>
                <button type="button" aria-pressed={!showUsers} className="admin-tab" onClick={() => browseTo('/admin/videos')}>All videos</button>
              </nav>
              {scopeName && <button type="button" className="inline-flex max-w-full items-center gap-2 rounded-full border border-app-ink/15 px-3 py-2 text-xs text-app-ink/80 hover:bg-app-ink/10" onClick={() => browseTo('/admin/videos')} title="Clear uploader filter"><span className="truncate">Showing videos by {scopeName}</span><X className="size-3.5 shrink-0" /></button>}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-app-ink/55" aria-hidden="true" />
                <input type="search" value={query} onChange={event => setQuery(event.target.value)} aria-label={showUsers ? 'Search loaded users' : 'Search loaded videos by title or uploader'} placeholder={showUsers ? 'Search loaded users' : 'Search loaded videos'} className="field w-52! max-w-full rounded-full! pl-9!" />
              </label>
              <label>
                <span className="sr-only">Sort loaded results</span>
                <select value={sort} onChange={event => setSort(event.target.value === 'name' ? 'name' : 'recent')} className="field rounded-full! bg-app-surface!">
                  <option value="recent">{showUsers ? 'Recent loaded uploads' : 'Newest first'}</option>
                  <option value="name">{showUsers ? 'Name A–Z' : 'Title A–Z'}</option>
                </select>
              </label>
              <button type="button" className={pillGhost} aria-pressed={table} onClick={() => setTable(current => !current)}>
                {table ? 'Show cards' : 'Expand table'}
              </button>
            </div>
          </div>

          {listLoaded && total === 0 && <p role="status" className="mt-6 text-sm text-app-ink/65">{term ? 'No loaded records match your search.' : !activeList.loading && !activeList.error ? (showUsers ? 'No users found.' : 'No videos found.') : null}</p>}
          {total > 0 && (table ? (
            <div className="mt-5 overflow-x-auto rounded-xl border border-app-ink/10">
              <table className="w-full min-w-[35rem] text-left text-sm">
                <thead className="bg-app-ink/5 text-app-ink/70"><tr><th scope="col" className="px-4 py-3">{showUsers ? 'User' : 'Video'}</th><th scope="col" className="px-4 py-3">{showUsers ? 'Uploads loaded' : 'Uploader'}</th><th scope="col" className="px-4 py-3">Actions</th></tr></thead>
                <tbody className="divide-y divide-app-ink/10">
                  {showUsers ? visibleUsers.map(user => (
                    <tr key={user.id}>
                      <td className="px-4 py-3"><button type="button" className="text-left hover:underline" onClick={() => inspect({ kind: 'user', id: user.id })}>{user.username}</button></td>
                      <td className="px-4 py-3 text-app-ink/65">{videos || (user.id === detailsId && scopedVideos.items) ? countFor(user.id) : '—'}</td>
                      <td className="px-4 py-3"><div className="flex gap-2">{userActions(user)}</div></td>
                    </tr>
                  )) : visibleVideos.map(video => (
                    <tr key={video.id}>
                      <td className="px-4 py-3"><button type="button" className="text-left hover:underline" onClick={() => inspect({ kind: 'video', id: video.id })}>{video.title}</button></td>
                      <td className="px-4 py-3 text-app-ink/65">{usersById.get(video.userId)?.username ?? unknownUploader}</td>
                      <td className="px-4 py-3">{videoAction(video)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="admin-shelf">
              {showUsers ? visibleUsers.map(user => {
                const latest = latestFor(user.id)
                return (
                <article key={user.id} className="admin-card liquid-glass rounded-xl" data-selected={selectedUser?.id === user.id}>
                  <button type="button" aria-pressed={selectedUser?.id === user.id} className="admin-card-select group" onClick={() => inspect({ kind: 'user', id: user.id })}>
                    <div className="admin-card-art">
                      {latest && <Thumbnail video={latest} className="admin-card-thumbnail opacity-45" />}
                      <span className="relative grid size-14 place-items-center rounded-full border border-app-ink/20 bg-app-surface/70 text-lg font-semibold backdrop-blur-sm">{avatarText(user.username)}</span>
                      {(videos || (user.id === detailsId && scopedVideos.items)) && <span className="admin-card-badge">{videoCount(countFor(user.id))} loaded</span>}
                    </div>
                    <div className="px-3.5 pt-3">
                      <h2 className="truncate text-sm font-semibold" title={user.username}>{user.username}</h2>
                      <p className="mt-1 text-xs text-app-ink/60">{user.role === 'ADMIN' ? 'Administrator' : 'User'}</p>
                    </div>
                  </button>
                  <div className="admin-card-actions">{userActions(user)}</div>
                </article>
                )
              }) : visibleVideos.map(video => (
                <article key={video.id} className="admin-card liquid-glass rounded-xl" data-selected={selectedVideo?.id === video.id}>
                  <button type="button" aria-pressed={selectedVideo?.id === video.id} className="admin-card-select group" onClick={() => inspect({ kind: 'video', id: video.id })}>
                    <div className="admin-card-art">
                      <Thumbnail video={video} className="admin-card-thumbnail" />
                      {video.uploadDate && <span className="admin-card-badge">{formatDate(video.uploadDate)}</span>}
                    </div>
                    <div className="px-3.5 pt-3">
                      <h2 className="truncate text-sm font-semibold" title={video.title}>{video.title}</h2>
                      <p className="mt-1 truncate text-xs text-app-ink/60">{usersById.get(video.userId)?.username ?? unknownUploader}</p>
                    </div>
                  </button>
                  <div className="admin-card-actions">{videoAction(video)}</div>
                </article>
              ))}
            </div>
          ))}
          <CursorControls list={activeList} />
        </section>
      </main>

      <dialog ref={searchDialog} onClose={() => setSearchOpen(false)} aria-labelledby="admin-search-title" className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-2xl border border-app-ink/15 bg-app-panel p-5 text-app-ink shadow-2xl backdrop:bg-app-surface/75">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 id="admin-search-title" className="text-lg font-semibold">Search loaded users and videos</h2>
          <IconAction label="Close search" onClick={() => searchDialog.current?.close()}><X /></IconAction>
        </div>
        <input ref={globalSearch} type="search" aria-label="Username, video title, or uploader" placeholder="Username, video title, or uploader" className="field" value={globalQuery} onChange={event => setGlobalQuery(event.target.value)} />
        {globalTerm && <div className="mt-4 space-y-4">
          {!userMatches.length && !videoMatches.length && <p role="status" className="text-sm text-app-ink/65">{usersList.loading || allVideosList.loading ? 'Loading records…' : 'No loaded users or videos match.'}</p>}
          {userMatches.length > 0 && <div>
            <h3 className="mb-1 px-2 text-xs font-medium text-app-ink/65">Users</h3>
            {userMatches.map(user => <button key={user.id} type="button" className="block w-full wrap-anywhere rounded-lg px-2 py-2 text-left text-sm hover:bg-app-ink/10" onClick={() => openSearchResult({ kind: 'user', id: user.id })}>{user.username}</button>)}
          </div>}
          {videoMatches.length > 0 && <div>
            <h3 className="mb-1 px-2 text-xs font-medium text-app-ink/65">Videos</h3>
            {videoMatches.map(video => <button key={video.id} type="button" className="block w-full wrap-anywhere rounded-lg px-2 py-2 text-left text-sm hover:bg-app-ink/10" onClick={() => openSearchResult({ kind: 'video', id: video.id })}>{video.title}</button>)}
          </div>}
        </div>}
        {searchOpen && <div className="mt-4 border-t border-app-ink/15 pt-1">
          <CursorControls list={usersList} label="Load more users" />
          <CursorControls list={allVideosList} label="Load more videos" />
        </div>}
      </dialog>

      {toast && <div role={toast.error ? 'alert' : 'status'} className="admin-toast flex items-start gap-3 rounded-xl border border-app-ink/15 bg-app-panel p-4 text-sm shadow-xl">
        <span className={toast.error ? 'text-app-danger-text' : ''}>{toast.text}</span>
        <button type="button" className="ml-auto rounded-sm text-app-ink/65 hover:text-app-ink" onClick={() => setToast(null)} aria-label="Dismiss notification"><X className="size-4" /></button>
      </div>}
      {target && <DeleteDialog title={confirmLabel + '?'} description={confirmation} confirmLabel={confirmLabel} busy={deleting} error={deleteError} onCancel={() => dismissDelete()} onConfirm={() => void confirmDelete()} />}
    </AdminShell>
  )
}

