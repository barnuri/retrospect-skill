import express, { Request, Response } from 'express'
import fs from 'fs'
import path from 'path'
import { homedir } from 'os'
import { exec } from 'child_process'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
// User-level stable path — same regardless of whether server runs from local build or plugin cache
const KNOWN_DIRS_PATH = process.env.RETROSPECT_KNOWN_DIRS
  ?? path.join(homedir(), '.claude', 'retrospect-known-dirs.json')

const app = express()
app.use(express.json())

const PORT = parseInt(process.env.PORT ?? '3456')
const DEFAULT_DIR = process.env.RETROSPECT_DIR ?? path.join(process.cwd(), '.retrospect')

function getDir(req: Request): string {
  const d = req.query.dir as string | undefined
  return d ? path.join(d, '.retrospect') : DEFAULT_DIR
}

function readJSON(dir: string, filename: string): unknown {
  try {
    return JSON.parse(fs.readFileSync(path.join(dir, filename), 'utf-8'))
  } catch {
    return null
  }
}

function readKnownDirs(): string[] {
  try {
    if (fs.existsSync(KNOWN_DIRS_PATH)) {
      return JSON.parse(fs.readFileSync(KNOWN_DIRS_PATH, 'utf-8')) as string[]
    }
  } catch { /* ignore */ }
  return []
}

function saveKnownDirs(dirs: string[]): void {
  fs.writeFileSync(KNOWN_DIRS_PATH, JSON.stringify(dirs, null, 2))
}

// ── Memory / data routes ──────────────────────────────────

app.get('/api/memory/:layer', (req: Request, res: Response) => {
  res.json(readJSON(getDir(req), `memory-${req.params.layer}.json`) ?? [])
})

app.get('/api/reflections', (req: Request, res: Response) => {
  res.json(readJSON(getDir(req), 'reflections.json') ?? [])
})

app.get('/api/session', (req: Request, res: Response) => {
  res.json(readJSON(getDir(req), 'session-summary.json') ?? {})
})

app.get('/api/applied', (req: Request, res: Response) => {
  res.json(readJSON(getDir(req), 'applied.json') ?? [])
})

app.get('/api/events', (req: Request, res: Response) => {
  try {
    const raw = fs.readFileSync(path.join(getDir(req), 'events.log'), 'utf-8')
    const lines = raw.trim().split('\n').filter(Boolean)
    res.json(lines.map(l => { try { return JSON.parse(l) } catch { return { raw: l } } }))
  } catch {
    res.json([])
  }
})

app.get('/api/overview', (req: Request, res: Response) => {
  const dir = getDir(req)
  const layers = ['session', 'user', 'repo', 'failure', 'meta', 'evolution']
  const overview: Record<string, number> = {}
  for (const layer of layers) {
    const data = readJSON(dir, `memory-${layer}.json`)
    overview[layer] = Array.isArray(data) ? data.length : 0
  }
  const reflections = readJSON(dir, 'reflections.json')
  overview.reflections = Array.isArray(reflections) ? reflections.length : 0
  res.json(overview)
})

// ── Known dirs routes ─────────────────────────────────────

app.get('/api/dirs', (_req: Request, res: Response) => {
  const known = readKnownDirs()
  // derive project root (one level above .retrospect) from DEFAULT_DIR
  const defaultProject = DEFAULT_DIR.endsWith('/.retrospect')
    ? path.dirname(DEFAULT_DIR)
    : DEFAULT_DIR
  // ensure the current default is in the list (first)
  const all = known.includes(defaultProject)
    ? known
    : [defaultProject, ...known]
  res.json({ current: defaultProject, known: all })
})

app.post('/api/dirs', (req: Request, res: Response) => {
  const { dir } = req.body as { dir?: string }
  if (!dir) { res.status(400).json({ error: 'dir is required' }); return }
  const known = readKnownDirs()
  if (!known.includes(dir)) {
    known.unshift(dir)
    saveKnownDirs(known)
  }
  res.json({ ok: true, known })
})

app.delete('/api/dirs', (req: Request, res: Response) => {
  const { dir } = req.body as { dir?: string }
  if (!dir) { res.status(400).json({ error: 'dir is required' }); return }
  const known = readKnownDirs().filter(d => d !== dir)
  saveKnownDirs(known)
  res.json({ ok: true, known })
})

// ── Apply pending reflections ─────────────────────────────

const VALID_LAYERS = new Set(['session', 'user', 'repo', 'failure', 'meta', 'evolution'])

function targetToLayer(target?: string): string | null {
  if (!target) return null
  const t = target.toLowerCase()
  if (VALID_LAYERS.has(t)) return t
  if (t.includes('user'))    return 'user'
  if (t.includes('repo'))    return 'repo'
  if (t.includes('fail'))    return 'failure'
  if (t.includes('meta'))    return 'meta'
  if (t.includes('evol'))    return 'evolution'
  if (t.includes('session')) return 'session'
  return null
}

app.post('/api/apply', (req: Request, res: Response) => {
  const { reflections: items, dir: reqDir } = req.body as { reflections?: unknown[]; dir?: string }
  if (!Array.isArray(items) || items.length === 0) {
    res.status(400).json({ error: 'reflections array is required' }); return
  }

  const dir = reqDir ? path.join(reqDir, '.retrospect') : DEFAULT_DIR

  // Prevent path traversal — dir must resolve to a known project's .retrospect folder
  if (reqDir) {
    const currentProject = DEFAULT_DIR.endsWith('/.retrospect') ? path.dirname(DEFAULT_DIR) : DEFAULT_DIR
    const allKnown = [currentProject, ...readKnownDirs()]
    const resolved = path.resolve(dir)
    const known = allKnown.some(d => resolved === path.resolve(path.join(d, '.retrospect')))
    if (!known) { res.status(403).json({ error: 'dir not in known projects' }); return }
  }

  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })

  const now = new Date().toISOString()

  // Load existing applied log
  let appliedEntries: Record<string, unknown>[] = []
  const existingApplied = readJSON(dir, 'applied.json')
  if (Array.isArray(existingApplied)) appliedEntries = existingApplied as Record<string, unknown>[]

  let written = 0

  for (const raw of items) {
    const r = raw as Record<string, unknown>
    const target = ((r.recommended_target ?? r.target) as string | undefined)
    const layer = targetToLayer(target)
    if (!layer) continue  // skip file-patch targets — CLI only

    // Append to memory layer
    const memPath = path.join(dir, `memory-${layer}.json`)
    let memEntries: Record<string, unknown>[] = []
    const existingMem = readJSON(dir, `memory-${layer}.json`)
    if (Array.isArray(existingMem)) memEntries = existingMem as Record<string, unknown>[]

    memEntries.push({
      content:   r.correction ?? r.summary ?? r.task ?? '',
      type:      layer,
      confidence: r.confidence,
      timestamp: now,
      source:    'pending-apply',
      task:      r.task,
    })
    fs.writeFileSync(memPath, JSON.stringify(memEntries, null, 2))

    // Record in applied log
    appliedEntries.push({
      id:               `apply-${Date.now()}-${written}`,
      timestamp:        now,
      source_timestamp: r.timestamp,
      type:             'memory_write',
      target:           layer,
      summary:          (r.task ?? r.summary ?? r.correction ?? '') as string,
      confidence:       r.confidence as number,
      content:          r.correction as string,
    })

    written++
  }

  fs.writeFileSync(path.join(dir, 'applied.json'), JSON.stringify(appliedEntries, null, 2))
  res.json({ written })
})

// ── Static ────────────────────────────────────────────────

app.use(express.static(path.join(__dirname, 'public')))
app.get('/*', (_req: Request, res: Response) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'))
})

app.listen(PORT, () => {
  const url = `http://localhost:${PORT}`
  console.log(`\n  Retrospect UI  →  ${url}\n`)
  const cmd = process.platform === 'darwin' ? `open "${url}"` :
              process.platform === 'win32'  ? `start "" "${url}"` :
              `xdg-open "${url}"`
  exec(cmd, err => { if (err) console.warn('Could not open browser:', err.message) })
})
