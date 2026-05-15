import { useState, useEffect, useCallback } from 'react'
import { LAYERS, EMPTY_DATA, type AppData, type LayerName } from '../types'

async function fetchAll(): Promise<AppData> {
  const [overview, session, reflections, events, ...memories] = await Promise.allSettled([
    fetch('/api/overview').then(r => r.json()),
    fetch('/api/session').then(r => r.json()),
    fetch('/api/reflections').then(r => r.json()),
    fetch('/api/events').then(r => r.json()),
    ...LAYERS.map(l => fetch(`/api/memory/${l}`).then(r => r.json())),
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
    memory,
    lastFetched: new Date(),
  }
}

type MemoryEntry = AppData['memory'][LayerName][number]

export function useData(intervalMs = 5000) {
  const [data, setData] = useState<AppData>(EMPTY_DATA)
  const [refreshing, setRefreshing] = useState(false)

  const refresh = useCallback(async () => {
    setRefreshing(true)
    try {
      setData(await fetchAll())
    } finally {
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    refresh()
    const id = setInterval(refresh, intervalMs)
    return () => clearInterval(id)
  }, [refresh, intervalMs])

  return { data, refreshing }
}
