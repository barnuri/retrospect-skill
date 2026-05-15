import { useState, useEffect, useCallback } from 'react'
import { LAYERS, EMPTY_DATA, type AppData, type LayerName } from '../types'

type MemoryEntry = AppData['memory'][LayerName][number]

function qs(dir?: string) {
  return dir ? `?dir=${encodeURIComponent(dir)}` : ''
}

async function fetchAll(dir?: string): Promise<AppData> {
  const q = qs(dir)
  const [overview, session, reflections, events, applied, ...memories] = await Promise.allSettled([
    fetch(`/api/overview${q}`).then(r => r.json()),
    fetch(`/api/session${q}`).then(r => r.json()),
    fetch(`/api/reflections${q}`).then(r => r.json()),
    fetch(`/api/events${q}`).then(r => r.json()),
    fetch(`/api/applied${q}`).then(r => r.json()),
    ...LAYERS.map(l => fetch(`/api/memory/${l}${q}`).then(r => r.json())),
  ])

  const get = <T>(res: PromiseSettledResult<T>, fb: T): T =>
    res.status === 'fulfilled' ? res.value : fb

  const memory = {} as Record<LayerName, MemoryEntry[]>
  LAYERS.forEach((l, i) => { memory[l] = get(memories[i], []) as MemoryEntry[] })

  return {
    overview: get(overview, EMPTY_DATA.overview),
    session: get(session, {}),
    reflections: get(reflections, []),
    events: get(events, []),
    applied: get(applied, []),
    memory,
    lastFetched: new Date(),
  }
}

export function useData(dir?: string, intervalMs = 5000) {
  const [data, setData] = useState<AppData>(EMPTY_DATA)
  const [refreshing, setRefreshing] = useState(false)

  const refresh = useCallback(async () => {
    setData(EMPTY_DATA)
    setRefreshing(true)
    try {
      setData(await fetchAll(dir))
    } finally {
      setRefreshing(false)
    }
  }, [dir])

  useEffect(() => {
    refresh()
    const id = setInterval(refresh, intervalMs)
    return () => clearInterval(id)
  }, [refresh, intervalMs])

  return { data, refreshing, refresh }
}
