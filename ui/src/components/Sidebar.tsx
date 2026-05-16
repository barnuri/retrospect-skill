import { useEffect, useState } from 'react'
import { LayoutGrid, List, RefreshCw, TrendingUp, Clock, Circle, FolderOpen, CheckCircle2, Layers, Inbox } from 'lucide-react'
import type { Tab } from '../App'
import { ALL_DIRS } from '../types'
import { usePathMode } from '../context/PathMode'

const NAV: { id: Tab; label: string; Icon: React.FC<{ size: number }> }[] = [
  { id: 'overview',    label: 'Overview',    Icon: LayoutGrid },
  { id: 'learnings',   label: 'Learnings',   Icon: List },
  { id: 'reflections', label: 'Reflections', Icon: RefreshCw },
  { id: 'evolution',   label: 'Evolution',   Icon: TrendingUp },
  { id: 'session',     label: 'Session',     Icon: Clock },
  { id: 'applied',     label: 'Applied',     Icon: CheckCircle2 },
  { id: 'pending',     label: 'Pending',     Icon: Inbox },
]

function basename(p: string) {
  return p.replace(/\/$/, '').split('/').pop() ?? p
}

interface SidebarProps {
  tab: Tab
  onTab: (t: Tab) => void
  refreshing: boolean
  lastFetched: Date | null
  dirs: string[]
  selectedDir: string
  onDirChange: (dir: string) => void
  pendingCount?: number
}

export function Sidebar({ tab, onTab, refreshing, lastFetched, dirs, selectedDir, onDirChange, pendingCount = 0 }: SidebarProps) {
  const [ago, setAgo] = useState('')
  const { fmt, tip } = usePathMode()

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

      {/* Project selector */}
      {dirs.length > 0 && (
        <div style={{ padding: '10px 10px 8px', borderBottom: '1px solid var(--border)' }}>
          <div style={{
            fontSize: 10, fontWeight: 600, color: 'var(--text-muted)',
            textTransform: 'uppercase', letterSpacing: '0.07em',
            marginBottom: 5, display: 'flex', alignItems: 'center', gap: 5,
          }}>
            {selectedDir === ALL_DIRS ? <Layers size={11} /> : <FolderOpen size={11} />}
            Project
          </div>
          <select
            value={selectedDir}
            onChange={e => onDirChange(e.target.value)}
            title={selectedDir === ALL_DIRS ? 'All projects merged' : selectedDir}
            aria-label="Select project directory"
            style={{
              width: '100%', background: 'var(--bg3)',
              border: '1px solid var(--border)', borderRadius: 5,
              color: 'var(--text)', fontSize: 12, padding: '5px 8px',
              cursor: 'pointer', fontFamily: 'inherit',
              outline: 'none',
            }}
          >
            <option value={ALL_DIRS} style={{ background: 'var(--bg2)' }}>
              All Projects ({dirs.length})
            </option>
            {dirs.map(d => (
              <option key={d} value={d} style={{ background: 'var(--bg2)' }}>
                {fmt(d)}
              </option>
            ))}
          </select>
          <div style={{
            fontSize: 10, color: 'var(--text-muted)', marginTop: 3,
            overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
          }} title={selectedDir === ALL_DIRS ? 'All projects merged' : tip(selectedDir)}>
            {selectedDir === ALL_DIRS ? 'merged view' : fmt(selectedDir)}
          </div>
        </div>
      )}

      {/* Nav */}
      <nav style={{ flex: 1, padding: '8px 0', overflowY: 'auto' }}>
        {NAV.map(({ id, label, Icon }) => {
          const active = tab === id
          const badge = id === 'pending' && pendingCount > 0 ? pendingCount : 0
          return (
            <button
              key={id}
              onClick={() => onTab(id)}
              aria-label={badge ? `${label} (${badge} pending)` : label}
              aria-current={active ? 'page' : undefined}
              style={{
                display: 'flex', alignItems: 'center', gap: 9,
                padding: '8px 14px 8px 16px', width: '100%',
                cursor: 'pointer', textAlign: 'left',
                color: active ? 'var(--accent)' : 'var(--text-muted)',
                fontSize: 13, fontWeight: 500,
                borderLeft: `2px solid ${active ? 'var(--accent)' : 'transparent'}`,
                borderTop: 'none', borderRight: 'none', borderBottom: 'none',
                background: active ? 'rgba(34,197,94,0.08)' : 'transparent',
                borderRadius: '0 6px 6px 0',
                margin: '1px 6px 1px 0',
                transition: 'all 0.1s',
                fontFamily: 'inherit',
              }}
              onMouseEnter={e => { if (!active) (e.currentTarget as HTMLElement).style.background = 'var(--bg3)' }}
              onMouseLeave={e => { if (!active) (e.currentTarget as HTMLElement).style.background = 'transparent' }}
            >
              <Icon size={15} />
              <span className={active ? 'nav-active-glow' : undefined} style={{ flex: 1 }}>{label}</span>
              {badge > 0 && (
                <span style={{
                  background: 'var(--orange)', color: '#000',
                  fontSize: 10, fontWeight: 700,
                  borderRadius: 10, padding: '1px 6px',
                  lineHeight: 1.6, flexShrink: 0,
                }}>{badge}</span>
              )}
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
