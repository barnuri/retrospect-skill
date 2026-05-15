import express, { Request, Response } from 'express'
import fs from 'fs'
import path from 'path'
import { exec } from 'child_process'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PLUGIN_ROOT = path.join(__dirname, '../..')
const KNOWN_DIRS_PATH = path.join(PLUGIN_ROOT, 'known-dirs.json')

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
