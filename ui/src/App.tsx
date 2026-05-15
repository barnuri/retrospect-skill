import { useState, useEffect } from 'react'
import { Sidebar } from './components/Sidebar'
import { Overview } from './components/Overview'
import { Learnings } from './components/Learnings'
import { Reflections } from './components/Reflections'
import { Evolution } from './components/Evolution'
import { Session } from './components/Session'
import { useData } from './hooks/useData'

export type Tab = 'overview' | 'learnings' | 'reflections' | 'evolution' | 'session'
const TABS: Tab[] = ['overview', 'learnings', 'reflections', 'evolution', 'session']

export default function App() {
  const [tab, setTab] = useState<Tab>('overview')
  const { data, refreshing } = useData()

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
      />
      <main style={{ flex: 1, overflowY: 'auto', background: 'var(--bg)' }} role="main">
        {tab === 'overview'    && <Overview data={data} />}
        {tab === 'learnings'   && <Learnings data={data} />}
        {tab === 'reflections' && <Reflections items={data.reflections} />}
        {tab === 'evolution'   && <Evolution items={data.memory.evolution} />}
        {tab === 'session'     && <Session session={data.session} events={data.events} />}
      </main>
    </>
  )
}
