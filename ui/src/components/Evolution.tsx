import { ConfBadge, LayerBadge, SourceBadge } from './shared/Badge'
import { EmptyState } from './shared/EmptyState'
import type { MemoryEntry } from '../types'

function fmtDate(ts?: string) {
  if (!ts) return '—'
  try { return new Date(ts).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) }
  catch { return ts }
}

function trunc(s: unknown, n = 320) {
  const str = String(s ?? '')
  return str.length > n ? str.slice(0, n) + '…' : str
}

export function Evolution({ items }: { items: MemoryEntry[] }) {
  const sorted = [...items].sort((a, b) =>
    new Date(b.timestamp ?? b.date ?? 0).getTime() - new Date(a.timestamp ?? a.date ?? 0).getTime()
  )

  return (
    <div style={{ padding: '28px 32px 40px' }}>
      <h1 style={{ fontSize: 17, fontWeight: 600, color: 'var(--text-bright)', marginBottom: 4 }}>Evolution</h1>
      <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 24 }}>Memory progression and skill growth over time</p>

      {sorted.length === 0 ? (
        <EmptyState msg="No evolution data yet" hint="Tracks skill and memory changes over time" />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {sorted.map((e, i) => {
            const content = e.content ?? e.text ?? e.value ?? JSON.stringify(e)
            const ts = e.timestamp ?? e.date
            return (
              <div key={i} style={{
                background: 'var(--bg2)', border: '1px solid var(--border)',
                borderLeft: '3px solid var(--purple)',
                borderRadius: 8, padding: '14px 16px',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
                  <LayerBadge layer={e.type ?? 'evolution'} />
                  {e._source && <SourceBadge source={e._source as string} />}
                  <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--mono)' }}>{fmtDate(ts as string | undefined)}</span>
                  {e.confidence != null && <ConfBadge value={e.confidence} />}
                </div>
                <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-bright)', lineHeight: 1.4 }}>
                  {trunc(content)}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
