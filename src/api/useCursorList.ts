import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import axios from 'axios'
import { errorMessage } from './client'
import type { PageFetcher } from './videos'

type ListState<T> = {
  items: T[] | null
  nextPageToken: string | null
  loading: boolean
  error: string | null
  restart: boolean
}

const emptyList = { items: null, nextPageToken: null, loading: false, error: null, restart: false }

export function useCursorList<T extends { id: string }>(
  key: string,
  fetchPage: PageFetcher<T>,
  enabled = true,
) {
  const [lists, setLists] = useState(() => new Map<string, ListState<T>>())
  const listsRef = useRef(lists)
  const requests = useRef(new Map<string, AbortController>())
  const state = lists.get(key) ?? emptyList

  const update = useCallback((scope: string, value: ListState<T>) => {
    const next = new Map(listsRef.current)
    next.set(scope, value)
    listsRef.current = next
    setLists(next)
  }, [])

  const cancel = useCallback((scope: string) => {
    requests.current.get(scope)?.abort()
    requests.current.delete(scope)
  }, [])

  const load = useCallback(async (append: boolean, reset = false) => {
    const current = listsRef.current.get(key) ?? emptyList
    if (reset) cancel(key)
    if (requests.current.has(key) || (append && (!current.nextPageToken || current.restart))) return

    const pageToken = append ? current.nextPageToken ?? undefined : undefined
    const controller = new AbortController()
    requests.current.set(key, controller)
    update(key, { ...current, loading: true, error: null, restart: false, nextPageToken: pageToken ?? null })
    try {
      const page = await fetchPage({ pageToken, signal: controller.signal })
      if (controller.signal.aborted) return
      const items = new Map<string, T>()
      if (append) for (const item of current.items ?? []) items.set(item.id, item)
      for (const item of page.items) items.set(item.id, item)
      const repeated = Boolean(pageToken && page.nextPageToken === pageToken)
      update(key, {
        items: [...items.values()],
        nextPageToken: page.nextPageToken,
        loading: false,
        error: repeated ? 'The server repeated the page token.' : null,
        restart: repeated,
      })
    } catch (error) {
      if (controller.signal.aborted) return
      const invalidCursor = Boolean(pageToken && axios.isAxiosError(error) && error.response?.status === 400)
      update(key, {
        ...current,
        nextPageToken: pageToken ?? null,
        loading: false,
        error: errorMessage(error, 'Could not load this list'),
        restart: invalidCursor,
      })
    } finally {
      if (requests.current.get(key) === controller) requests.current.delete(key)
    }
  }, [cancel, fetchPage, key, update])

  useEffect(() => {
    if (!enabled) return
    const cached = listsRef.current.get(key)
    if (!cached || (!cached.items && !cached.error) || cached.loading) void load(Boolean(cached?.nextPageToken))
    return () => { cancel(key) }
  }, [cancel, enabled, key, load])

  const activeList = useRef({ key, enabled, load })
  useLayoutEffect(() => {
    activeList.current = { key, enabled, load }
  }, [enabled, key, load])
  const mounted = useRef(false)
  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])

  function invalidate(keep?: (item: T) => boolean) {
    if (!mounted.current) return
    const { key, enabled, load } = activeList.current
    for (const scope of requests.current.keys()) cancel(scope)
    const current = listsRef.current.get(key)
    const next = new Map<string, ListState<T>>()
    if (current && enabled) next.set(key, { ...emptyList, items: keep ? current.items?.filter(keep) ?? null : current.items })
    listsRef.current = next
    setLists(next)
    if (enabled) void load(false, true)
  }

  return {
    ...state,
    loadMore: () => { void load(true) },
    retry: () => { void load(Boolean(state.nextPageToken && !state.restart)) },
    invalidate,
  }
}
