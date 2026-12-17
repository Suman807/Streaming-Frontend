import { api } from './client'
import type { CursorPage, User, Video } from './types'

const BASE = '/api/v1/videos'

const PAGE_SIZE = 20

interface PageOptions {
  pageToken?: string
  signal?: AbortSignal
}

async function getPage<T>(path: string, { pageToken, signal }: PageOptions = {}): Promise<CursorPage<T>> {
  const { data } = await api.get<CursorPage<T>>(path, { params: { pageSize: PAGE_SIZE, pageToken }, signal })
  if (!Array.isArray(data?.items) || (data.nextPageToken !== null && (typeof data.nextPageToken !== 'string' || !data.nextPageToken))) {
    throw new Error('The server returned an invalid page. Verify that the backend supports cursor pagination.')
  }
  return data
}

export const getVideoPage = (options?: PageOptions) => getPage<Video>(BASE, options)
export const getAdminVideoPage = (options?: PageOptions) => getPage<Video>('/admin', options)
export const getAdminUserPage = (options?: PageOptions) => getPage<User>('/admin/users', options)
export const getAdminUserVideoPage = (userId: string, options?: PageOptions) =>
  getPage<Video>('/admin/users/' + encodeURIComponent(userId) + '/videos', options)

export type PageFetcher<T> = (options?: PageOptions) => Promise<CursorPage<T>>

export async function findInPages<T extends { id: string }>(
  id: string,
  fetchPage: PageFetcher<T>,
  signal: AbortSignal,
  initialPage?: CursorPage<T>,
): Promise<T | undefined> {
  let page = initialPage ?? await fetchPage({ signal })
  const visited = new Set<string>()
  while (true) {
    signal.throwIfAborted()
    const match = page.items.find(item => item.id === id)
    if (match || page.nextPageToken === null) return match
    const pageToken = page.nextPageToken
    if (visited.has(pageToken)) throw new Error('The server repeated a page token. Try again to restart the lookup.')
    visited.add(pageToken)
    page = await fetchPage({ pageToken, signal })
  }
}

export async function deleteUserVideos(userId: string): Promise<void> {
  await api.delete(`/admin/users/${userId}/videos`)
}

export async function deleteAdminVideo(videoId: string): Promise<void> {
  await api.delete(`/admin/videos/${videoId}`)
}

export async function deleteUser(userId: string): Promise<void> {
  await api.delete(`/admin/users/${userId}`)
}

export async function deleteOwnVideo(videoId: string): Promise<void> {
  await api.delete(`/user/videos/${videoId}`)
}

export async function changeUsername(username: string): Promise<void> {
  await api.patch('/user/username', { username })
}

export async function changePassword(currentPassword: string, newPassword: string): Promise<void> {
  await api.patch('/user/password', { currentPassword, newPassword })
}

export async function deleteOwnAccount(currentPassword: string): Promise<void> {
  await api.delete('/user', { data: { currentPassword } })
}

export interface UploadInput {
  file: File
  title: string
  description: string
}

export async function uploadVideo(
  { file, title, description }: UploadInput,
  onProgress?: (percent: number) => void,
): Promise<Video> {
  const form = new FormData()
  form.append('file', file)
  form.append('title', title)
  form.append('description', description)
  const response = await api.post<Video>(BASE, form, {
    onUploadProgress: (event) => {
      if (event.total) onProgress?.(Math.round((event.loaded / event.total) * 100))
    },
  })
  return response.data
}
