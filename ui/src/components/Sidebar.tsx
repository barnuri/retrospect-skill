import { useEffect, useState } from 'react'
import { LayoutGrid, List, RefreshCw, TrendingUp, Clock, Circle } from 'lucide-react'
import type { Tab } from '../App'

const NAV: { id: Tab; label: string; Icon: React.FC<{ size: number }> }[] = [
  { id: 'overview',    label: 'Overview',    Icon: LayoutGrid },
  { id: 'learnings',   label: 'Learnings',   Icon: List },
  { id: 'reflections', label: 'Reflections', Icon: RefreshCw },
  { id: 'evolution',   label: 'Evolution',   Icon: TrendingUp },
  { id: 'session',     label: 'Session',     Icon: Clock },
]

interface SidebarProps {
  tab: Tab
  onTab: (t: Tab) => void
  refreshing: boolean
  lastFetched: Date | null
}

export function Sidebar({ tab, onTab, refreshing, lastFetched }: SidebarProps) {
  const [ago, setAgo] = useState('')

  useEffect(() => {
    const update = () => {
      if (!lastFetched) { setAgo('—'); return }
      const s = Math.round((Date.now() - lastFetched.getTime()) / 1000)
      setAgo(s < 2 ? 'just now' : `${s}s ago`)
    }
    update()
    const id = setInterval(update, 1000)
    return () => clearInterval(id)
  }, [lastFetched])

  return (
    <aside style={{
      width: 208, background: 'var(--bg2)',
      borderRight: '1px solid var(--border)',
      display: 'flex', flexDirection: 'column', flexShrink: 0,
    }}>
      {/* Header */}
      <div style={{ padding: '18px 16px 14px', borderBottom: '1px solid var(--border)' }}>
        <div style={{
          fontSize: 13, fontWeight: 700, color: 'var(--text-bright)',
          letterSpacing: '0.08em', textTransform: 'uppercase',
          display: 'flex', alignItems: 'center', gap: 7,
        }}>
          <Circle size={7} fill="var(--accent)" stroke="none" />
          Retrospect
        </div>
        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 3, paddingLeft: 14 }}>
          memory explorer
        </div>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: '8px 0', overflowY: 'auto' }}>
        {NAV.map(({ id, label, Icon }) => {
          const active = tab === id
          return (
            <button
              key={id}
              onClick={() => onTab(id)}
              style={{
                display: 'flex', alignItems: 'center', gap: 9,
                padding: '8px 14px 8px 16px', width: '100%',
                cursor: 'pointer', textAlign: 'left',
                color: active ? 'var(--accent)' : 'var(--text-muted)',
                fontSize: 13, fontWeight: 500,
                borderLeft: `2px solid ${active ? 'var(--accent)' : 'transparent'}`,
                borderTop: 'none', borderRight: 'none', borderBottom: 'none',
                background: active ? 'rgba(88,166,255,0.08)' : 'transparent',
                borderRadius: '0 6px 6px 0',
                margin: '1px 6px 1px 0',
                transition: 'all 0.1s',
                fontFamily: 'inherit',
              }}
              onMouseEnter={e => { if (!active) (e.currentTarget as HTMLElement).style.background = 'var(--bg3)' }}
              onMouseLeave={e => { if (!active) (e.currentTarget as HTMLElement).style.background = 'transparent' }}
            >
              <Icon size={15} />
              {label}
            </button>
          )
        })}
      </nav>

      {/* Footer */}
      <div style={{
        padding: '10px 14px', borderTop: '1px solid var(--border)',
        fontSize: 11, color: 'var(--text-muted)',
        display: 'flex', alignItems: 'center', gap: 7,
      }}>
        <div style={{
          width: 6, height: 6, borderRadius: '50%',
          background: refreshing ? 'var(--orange)' : 'var(--green)',
          flexShrink: 0, transition: 'background 0.2s',
        }} />
        <span>{refreshing ? 'refreshing…' : `updated ${ago}`}</span>
      </div>
    </aside>
  )
}
