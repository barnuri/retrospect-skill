import { useState, useEffect, useMemo } from 'react'
import { Sidebar } from './components/Sidebar'
import { Overview } from './components/Overview'
import { Learnings } from './components/Learnings'
import { Reflections } from './components/Reflections'
import { Evolution } from './components/Evolution'
import { Session } from './components/Session'
import { Applied } from './components/Applied'
import { Pending } from './components/Pending'
import { useData } from './hooks/useData'
import { PathModeProvider, usePathMode } from './context/PathMode'
import { ALL_DIRS } from './types'

export type Tab = 'overview' | 'learnings' | 'reflections' | 'evolution' | 'session' | 'applied' | 'pending'
const TABS: Tab[] = ['overview', 'learnings', 'reflections', 'evolution', 'session', 'applied', 'pending']
const VALID_TABS = new Set<string>(TABS)

// Hash format: #/<tab>?dir=<encoded-dir>
function readHash(): { tab: Tab; dir: string } {
  const hash = window.location.hash.slice(1) // strip leading #
  const [path, query] = hash.split('?')
  const tab = path.replace(/^\//, '')
  const params = new URLSearchParams(query ?? '')
  return {
    tab: VALID_TABS.has(tab) ? (tab as Tab) : 'overview',
    dir: params.get('dir') ?? '',
  }
}

function writeHash(tab: Tab, dir: string) {
  const params = dir ? `?dir=${encodeURIComponent(dir)}` : ''
  const next = `#/${tab}${params}`
  if (window.location.hash !== next) {
    window.history.replaceState(null, '', next)
  }
}

export default function App() {
  return <PathModeProvider><AppInner /></PathModeProvider>
}

function AppInner() {
  const initial = readHash()
  const [tab, setTabState] = useState<Tab>(initial.tab)
  const [selectedDir, setSelectedDirState] = useState<string>(initial.dir)
  const [dirs, setDirs] = useState<string[]>([])
  const isAggregate = selectedDir === ALL_DIRS
  const { data, refreshing, refresh } = useData(selectedDir || undefined, dirs)
  const { mode: pathMode, toggle: togglePath } = usePathMode()

  const pendingCount = useMemo(() => {
    const appliedTs = new Set(data.applied.map(a => a.source_timestamp).filter((t): t is string => !!t))
    return data.reflections.filter(r =>
      (r.confidence ?? 0) >= 0.70 && r.timestamp && !appliedTs.has(r.timestamp)
    ).length
  }, [data.reflections, data.applied])

  function setTab(t: Tab) {
    setTabState(t)
    writeHash(t, selectedDir)
  }

  function setSelectedDir(d: string) {
    setSelectedDirState(d)
    writeHash(tab, d)
  }

  // Load known dirs on mount; restore dir from hash if valid, else use current
  useEffect(() => {
    fetch('/api/dirs')
      .then(r => r.json())
      .then((d: { current: string; known: string[] }) => {
        setDirs(d.known)
        setSelectedDirState(prev => {
          const hashDir = prev
          const valid = hashDir && (d.known.includes(hashDir) || hashDir === ALL_DIRS)
          const resolved = valid ? hashDir : d.current
          writeHash(tab, resolved)
          return resolved
        })
      })
      .catch(() => {})
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Sync hash when tab or dir changes from other sources (keyboard shortcuts)
  useEffect(() => {
    writeHash(tab, selectedDir)
  }, [tab, selectedDir])

  // Refresh data when selectedDir changes
  useEffect(() => {
    if (selectedDir) refresh()
  }, [selectedDir, refresh])

  // Keyboard shortcuts 1–7
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const n = parseInt(e.key)
      if (n >= 1 && n <= TABS.length) setTab(TABS[n - 1])
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDir]) // re-register when dir changes so writeHash sees latest dir

  return (
    <>
      <Sidebar
        tab={tab}
        onTab={setTab}
        refreshing={refreshing}
        lastFetched={data.lastFetched}
        dirs={dirs}
        selectedDir={selectedDir}
        onDirChange={setSelectedDir}
        pendingCount={pendingCount}
      />
      <main style={{ flex: 1, overflowY: 'auto', background: 'var(--bg)', position: 'relative' }} role="main">
        <button
          onClick={togglePath}
          title={pathMode === 'short' ? 'Show full paths' : 'Show short paths'}
          aria-label={`Path display: ${pathMode}. Click to toggle.`}
          style={{
            position: 'absolute', top: 14, right: 18, zIndex: 10,
            display: 'flex', alignItems: 'center', gap: 5,
            background: 'var(--bg2)', border: '1px solid var(--border)',
            borderRadius: 5, padding: '4px 9px',
            color: 'var(--text-muted)', fontSize: 11, cursor: 'pointer',
            fontFamily: 'var(--mono)', letterSpacing: '0.02em',
            transition: 'color 0.1s, border-color 0.1s',
          }}
          onMouseEnter={e => {
            ;(e.currentTarget as HTMLElement).style.color = 'var(--text)'
            ;(e.currentTarget as HTMLElement).style.borderColor = 'var(--text-muted)'
          }}
          onMouseLeave={e => {
            ;(e.currentTarget as HTMLElement).style.color = 'var(--text-muted)'
            ;(e.currentTarget as HTMLElement).style.borderColor = 'var(--border)'
          }}
        >
          {pathMode === 'short' ? '…/short' : '/full/path'}
        </button>
        <div key={tab} className="tab-content">
          {tab === 'overview'    && <Overview data={data} loading={!data.lastFetched} isAggregate={isAggregate} />}
          {tab === 'learnings'   && <Learnings data={data} />}
          {tab === 'reflections' && <Reflections items={data.reflections} />}
          {tab === 'evolution'   && <Evolution items={data.memory.evolution} />}
          {tab === 'session'     && <Session session={data.session} events={data.events} isAggregate={isAggregate} />}
          {tab === 'applied'     && <Applied items={data.applied} />}
          {tab === 'pending'     && <Pending reflections={data.reflections} applied={data.applied} dir={selectedDir} allDirs={dirs} onApplied={refresh} />}
        </div>
      </main>
    </>
  )
}
