import { useState, useMemo } from 'react'
import { Search } from 'lucide-react'
import { ConfBadge, LayerBadge, SourceBadge } from './shared/Badge'
import { EmptyState } from './shared/EmptyState'
import type { AppData, LayerName, MemoryEntry } from '../types'
import { LAYERS } from '../types'

function fmtDate(ts?: string) {
  if (!ts) return '—'
  try { return new Date(ts).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) }
  catch { return ts }
}

function trunc(s: unknown, n = 120) {
  const str = String(s ?? '—')
  return str.length > n ? str.slice(0, n) + '…' : str
}

function ExpandableRow({ entry, layer }: { entry: MemoryEntry; layer: LayerName }) {
  const [open, setOpen] = useState(false)
  const content = entry.content ?? entry.text ?? entry.value ?? JSON.stringify(entry)
  const type = entry.type ?? entry.category ?? layer
  const conf = entry.confidence ?? entry.score ?? null
  const date = entry.timestamp ?? entry.date ?? entry.createdAt

  return (
    <>
      <tr
        onClick={() => setOpen(o => !o)}
        style={{ cursor: 'pointer', background: open ? 'var(--bg3)' : undefined, transition: 'background 0.08s' }}
        onMouseEnter={e => { if (!open) (e.currentTarget as HTMLElement).style.background = 'var(--bg3)' }}
        onMouseLeave={e => { if (!open) (e.currentTarget as HTMLElement).style.background = '' }}
      >
        <td style={{ padding: '9px 14px', borderBottom: '1px solid var(--border)', verticalAlign: 'top' }}>
          <LayerBadge layer={type} />
          {entry._source && (
            <div style={{ marginTop: 3 }}>
              <SourceBadge source={entry._source as string} />
            </div>
          )}
        </td>
        <td style={{ padding: '9px 14px', borderBottom: '1px solid var(--border)', verticalAlign: 'top', maxWidth: 420 }}>
          <span style={{ opacity: 0.4, fontSize: 10, marginRight: 5, display: 'inline-block', transition: 'transform 0.15s', transform: open ? 'rotate(90deg)' : 'none' }}>▶</span>
          <span style={{ fontFamily: 'var(--mono)', fontSize: 12 }}>{trunc(content)}</span>
        </td>
        <td style={{ padding: '9px 14px', borderBottom: '1px solid var(--border)', verticalAlign: 'top' }}>
          <ConfBadge value={conf} />
        </td>
        <td style={{ padding: '9px 14px', borderBottom: '1px solid var(--border)', verticalAlign: 'top', color: 'var(--text-muted)', fontSize: 12 }}>
          {fmtDate(date)}
        </td>
      </tr>
      {open && (
        <tr>
          <td colSpan={4} style={{ padding: 0, background: 'var(--bg)' }}>
            <pre style={{
              padding: '12px 14px', fontFamily: 'var(--mono)', fontSize: 12,
              color: 'var(--text)', whiteSpace: 'pre-wrap', wordBreak: 'break-word',
              borderTop: '1px solid var(--border)',
            }}>
              {JSON.stringify(entry, null, 2)}
            </pre>
          </td>
        </tr>
      )}
    </>
  )
}

export function Learnings({ data }: { data: AppData }) {
  const [layer, setLayer] = useState<LayerName>('session')
  const [search, setSearch] = useState('')

  const entries = data.memory[layer] ?? []

  const filtered = useMemo(() => {
    if (!search.trim()) return entries
    const q = search.toLowerCase()
    return entries.filter(e => JSON.stringify(e).toLowerCase().includes(q))
  }, [entries, search])

  return (
    <div style={{ padding: '28px 32px 40px' }}>
      <h1 style={{ fontSize: 17, fontWeight: 600, color: 'var(--text-bright)', marginBottom: 4 }}>Learnings</h1>
      <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 20 }}>Memory entries by layer</p>

      {/* Layer tabs */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 14 }}>
        {LAYERS.map(l => {
          const count = data.memory[l]?.length ?? 0
          const active = l === layer
          return (
            <button
              key={l}
              onClick={() => { setLayer(l); setSearch('') }}
              style={{
                padding: '4px 12px', borderRadius: 20,
                fontSize: 12, fontWeight: 600, cursor: 'pointer',
                border: `1px solid ${active ? 'var(--accent)' : 'var(--border)'}`,
                background: active ? 'rgba(34,197,94,0.12)' : 'var(--bg2)',
                color: active ? 'var(--accent)' : 'var(--text-muted)',
                display: 'flex', alignItems: 'center', gap: 5, fontFamily: 'inherit',
                transition: 'all 0.12s',
              }}
            >
              {l}
              <span style={{
                background: active ? 'rgba(34,197,94,0.2)' : 'var(--bg3)',
                borderRadius: 8, padding: '0 5px', fontSize: 10,
                color: active ? 'var(--accent)' : 'var(--text-muted)',
              }}>{count}</span>
            </button>
          )
        })}
      </div>

      {/* Toolbar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
        <div style={{ position: 'relative', flex: 1, maxWidth: 340 }}>
          <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }} />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Filter entries…"
            autoComplete="off"
            style={{
              width: '100%', padding: '7px 12px 7px 32px',
              background: 'var(--bg2)', border: '1px solid var(--border)',
              borderRadius: 6, color: 'var(--text)', fontSize: 13,
              fontFamily: 'inherit', outline: 'none',
            }}
            onFocus={e => { (e.target as HTMLElement).style.borderColor = 'var(--accent)' }}
            onBlur={e => { (e.target as HTMLElement).style.borderColor = 'var(--border)' }}
          />
        </div>
        <span style={{ fontSize: 12, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
          {search ? `${filtered.length} of ${entries.length}` : `${entries.length} entries`}
        </span>
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <EmptyState
          msg={search ? 'No matches' : 'No entries in this layer'}
          hint={search ? 'Try a different search term' : 'Learnings are written as Claude runs tasks'}
        />
      ) : (
        <div style={{ background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 8, overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr>
                {['Layer', 'Content', 'Confidence', 'Date'].map(h => (
                  <th key={h} style={{
                    textAlign: 'left', padding: '9px 14px',
                    background: 'var(--bg3)', color: 'var(--text-muted)',
                    fontSize: 11, fontWeight: 600, textTransform: 'uppercase',
                    letterSpacing: '0.06em', borderBottom: '1px solid var(--border)',
                  }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((entry, i) => (
                <ExpandableRow key={i} entry={entry} layer={layer} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
