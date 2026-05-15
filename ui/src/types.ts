export const ALL_DIRS = '__ALL__'

export type LayerName = 'session' | 'user' | 'repo' | 'failure' | 'meta' | 'evolution'

export const LAYERS: LayerName[] = ['session', 'user', 'repo', 'failure', 'meta', 'evolution']

export interface MemoryEntry {
  content?: string
  text?: string
  value?: string
  type?: string
  category?: string
  confidence?: number
  score?: number
  timestamp?: string
  date?: string
  createdAt?: string
  [key: string]: unknown
}

export interface Reflection {
  task?: string
  summary?: string
  failure?: string
  correction?: string
  confidence?: number
  recommended_target?: string
  target?: string
  timestamp?: string
  _source?: string
}

export interface SessionSummary {
  triggerPhrases?: number
  fileEdits?: number
  toolErrors?: number
  totalEvents?: number
  lastEventAt?: string | null
  repository?: string
  generatedAt?: string
  [key: string]: unknown
}

export interface Overview {
  session: number
  user: number
  repo: number
  failure: number
  meta: number
  evolution: number
  reflections: number
}

export interface AppliedEntry {
  id?: string
  timestamp?: string
  source_timestamp?: string
  type?: 'memory_write' | 'file_patch' | string
  target?: string
  summary?: string
  confidence?: number
  content?: string
  _source?: string
}

export interface AppData {
  overview: Overview
  session: SessionSummary
  reflections: Reflection[]
  events: Record<string, unknown>[]
  applied: AppliedEntry[]
  memory: Record<LayerName, MemoryEntry[]>
  lastFetched: Date | null
}

export const EMPTY_DATA: AppData = {
  overview: { session: 0, user: 0, repo: 0, failure: 0, meta: 0, evolution: 0, reflections: 0 },
  session: {},
  reflections: [],
  events: [],
  applied: [],
  memory: { session: [], user: [], repo: [], failure: [], meta: [], evolution: [] },
  lastFetched: null,
}

export const LAYER_COLOR: Record<LayerName, string> = {
  session:   'var(--c-session)',
  user:      'var(--c-user)',
  repo:      'var(--c-repo)',
  failure:   'var(--c-failure)',
  meta:      'var(--c-meta)',
  evolution: 'var(--c-evolution)',
}
