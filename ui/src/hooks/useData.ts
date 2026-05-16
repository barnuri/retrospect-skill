import { useState, useEffect, useCallback } from 'react'
import { LAYERS, EMPTY_DATA, ALL_DIRS, type AppData, type LayerName, type Overview } from '../types'

type MemoryEntry = AppData['memory'][LayerName][number]
type AnyRecord = Record<string, unknown>

function basename(p: string) {
  return p.replace(/\/$/, '').split('/').pop() ?? p
}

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

function tag<T extends AnyRecord>(items: T[], source: string): T[] {
  return items.map(item => ({ ...item, _source: source }))
}

async function fetchMerged(dirs: string[]): Promise<AppData> {
  const results = await Promise.allSettled(dirs.map(d => fetchAll(d)))

  const merged: AppData = {
    overview: { session: 0, user: 0, repo: 0, failure: 0, meta: 0, evolution: 0, reflections: 0 },
    session: {},
    reflections: [],
    events: [],
    applied: [],
    memory: { session: [], user: [], repo: [], failure: [], meta: [], evolution: [] },
    lastFetched: new Date(),
  }

  for (let i = 0; i < results.length; i++) {
    const result = results[i]
    if (result.status !== 'fulfilled') continue
    const d = result.value
    const source = basename(dirs[i])

    for (const k of Object.keys(merged.overview) as (keyof Overview)[]) {
      merged.overview[k] = (merged.overview[k] ?? 0) + (d.overview[k] ?? 0)
    }

    merged.reflections.push(...tag(d.reflections as AnyRecord[], source) as typeof d.reflections)
    merged.events.push(...tag(d.events as AnyRecord[], source))
    merged.applied.push(...tag(d.applied as AnyRecord[], source) as typeof d.applied)
    for (const layer of LAYERS) {
      merged.memory[layer].push(...tag(d.memory[layer] as AnyRecord[], source) as MemoryEntry[])
    }

    // Keep most recent session by generatedAt
    const existing = merged.session as AnyRecord
    const incoming = d.session as AnyRecord
    const existingTs = String(existing.generatedAt ?? '')
    const incomingTs = String(incoming.generatedAt ?? '')
    if (!existing.generatedAt || (incoming.generatedAt && incomingTs > existingTs)) {
      merged.session = { ...incoming, _source: source }
    }
  }

  return merged
}

export function useData(dir?: string, allDirs?: string[], intervalMs = 5000) {
  const [data, setData] = useState<AppData>(EMPTY_DATA)
  const [refreshing, setRefreshing] = useState(false)

  const isAggregate = dir === ALL_DIRS

  const refresh = useCallback(async () => {
    setData(EMPTY_DATA)
    setRefreshing(true)
    try {
      const result = isAggregate && allDirs?.length
        ? await fetchMerged(allDirs)
        : await fetchAll(isAggregate ? undefined : dir)
      setData(result)
    } finally {
      setRefreshing(false)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dir, JSON.stringify(allDirs), isAggregate])

  useEffect(() => {
    refresh()
    const id = setInterval(refresh, intervalMs)
    return () => clearInterval(id)
  }, [refresh, intervalMs])

  return { data, refreshing, refresh }
}
