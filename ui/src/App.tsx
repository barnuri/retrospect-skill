import { useState, useEffect } from 'react'
import { Sidebar } from './components/Sidebar'
import { Overview } from './components/Overview'
import { Learnings } from './components/Learnings'
import { Reflections } from './components/Reflections'
import { Evolution } from './components/Evolution'
import { Session } from './components/Session'
import { Applied } from './components/Applied'
import { useData } from './hooks/useData'

export type Tab = 'overview' | 'learnings' | 'reflections' | 'evolution' | 'session' | 'applied'
const TABS: Tab[] = ['overview', 'learnings', 'reflections', 'evolution', 'session', 'applied']

export default function App() {
  const [tab, setTab] = useState<Tab>('overview')
  const [selectedDir, setSelectedDir] = useState<string>('')
  const [dirs, setDirs] = useState<string[]>([])
  const { data, refreshing, refresh } = useData(selectedDir || undefined)

  // Load known dirs on mount
  useEffect(() => {
    fetch('/api/dirs')
      .then(r => r.json())
      .then((d: { current: string; known: string[] }) => {
        setDirs(d.known)
        if (!selectedDir) setSelectedDir(d.current)
      })
      .catch(() => {})
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Refresh data when selectedDir changes
  useEffect(() => {
    if (selectedDir) refresh()
  }, [selectedDir, refresh])

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const n = parseInt(e.key)
      if (n >= 1 && n <= TABS.length) setTab(TABS[n - 1])
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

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
      />
      <main style={{ flex: 1, overflowY: 'auto', background: 'var(--bg)' }} role="main">
        <div key={tab} className="tab-content">
          {tab === 'overview'    && <Overview data={data} loading={!data.lastFetched} />}
          {tab === 'learnings'   && <Learnings data={data} />}
          {tab === 'reflections' && <Reflections items={data.reflections} />}
          {tab === 'evolution'   && <Evolution items={data.memory.evolution} />}
          {tab === 'session'     && <Session session={data.session} events={data.events} />}
          {tab === 'applied'     && <Applied items={data.applied} />}
        </div>
      </main>
    </>
  )
}
