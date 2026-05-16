import { EmptyState } from './shared/EmptyState'
import { SourceBadge } from './shared/Badge'
import type { AppliedEntry } from '../types'
import { usePathMode, looksLikePath } from '../context/PathMode'

function fmtDate(ts?: string) {
  if (!ts) return '—'
  try { return new Date(ts).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) }
  catch { return ts }
}

function ConfBar({ value }: { value?: number }) {
  if (value == null) return null
  const pct = Math.round(value * 100)
  const color = pct >= 85 ? 'var(--green)' : pct >= 70 ? 'var(--yellow)' : 'var(--red)'
  return (
    <span className="conf-wrap" style={{ fontSize: 11 }}>
      <span style={{ color, fontWeight: 600, fontFamily: 'var(--mono)' }}>{pct}%</span>
      <span className="conf-bar-bg">
        <span className="conf-bar-fill" style={{ width: `${pct}%`, background: color }} />
      </span>
    </span>
  )
}

function TypeBadge({ type }: { type?: string }) {
  const isFile = type === 'file_patch'
  const cls = isFile ? 'badge badge-green' : 'badge badge-blue'
  const label = isFile ? 'file patch' : type === 'memory_write' ? 'memory' : (type ?? '?')
  return <span className={cls}>{label}</span>
}

interface AppliedProps {
  items: AppliedEntry[]
}

export function Applied({ items }: AppliedProps) {
  const sorted = [...items].sort((a, b) =>
    (b.timestamp ?? '').localeCompare(a.timestamp ?? '')
  )

  return (
    <div style={{ padding: '28px 32px 40px' }}>
      <h1 style={{ fontSize: 17, fontWeight: 600, color: 'var(--text-bright)', marginBottom: 4 }}>Applied</h1>
      <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 24 }}>
        Learnings and patches applied by this skill — newest first
      </p>

      {sorted.length === 0 ? (
        <EmptyState
          msg="Nothing applied yet"
          hint="Run /retrospect --apply to write pending learnings to CLAUDE.md, skills, or memory"
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {sorted.map((item, i) => (
            <AppliedCard key={item.id ?? i} item={item} />
          ))}
        </div>
      )}
    </div>
  )
}

function AppliedCard({ item }: { item: AppliedEntry }) {
  const { fmt, tip } = usePathMode()
  const target = item.target ?? '—'
  const isPath = looksLikePath(target)
  return (
    <div style={{
      background: 'var(--bg2)', border: '1px solid var(--border)',
      borderRadius: 8, padding: '14px 16px',
    }}>
      {/* Header row */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8, flexWrap: 'wrap' }}>
        <TypeBadge type={item.type} />
        {item._source && <SourceBadge source={item._source} />}
        <span
          title={isPath ? tip(target) : undefined}
          style={{
            fontSize: 12, fontWeight: 600, color: 'var(--text-bright)',
            fontFamily: 'var(--mono)', background: 'var(--bg3)',
            padding: '1px 7px', borderRadius: 4, border: '1px solid var(--border)',
          }}
        >
          {isPath ? fmt(target) : target}
        </span>
        <ConfBar value={item.confidence} />
        <span style={{ marginLeft: 'auto', fontSize: 11, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
          {fmtDate(item.timestamp)}
        </span>
      </div>

      {/* Summary */}
      {item.summary && (
        <div style={{ fontSize: 13, color: 'var(--text)', marginBottom: item.content ? 10 : 0 }}>
          {item.summary}
        </div>
      )}

      {/* Content preview */}
      {item.content && item.content !== item.summary && (
        <pre style={{
          fontSize: 11, color: 'var(--text-muted)',
          background: 'var(--bg3)', border: '1px solid var(--border)',
          borderRadius: 5, padding: '8px 10px',
          margin: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-word',
          maxHeight: 160, overflowY: 'auto',
          fontFamily: 'var(--mono)', lineHeight: 1.5,
        }}>
          {item.content}
        </pre>
      )}
    </div>
  )
}
