import { EmptyState } from './EmptyState'
import { usePathMode, looksLikePath } from '../../context/PathMode'

interface KVBlockProps {
  data: Record<string, unknown>
  priority?: string[]
  emptyMsg?: string
  emptyHint?: string
}

export function KVBlock({ data, priority = [], emptyMsg = 'No data', emptyHint }: KVBlockProps) {
  const { fmt, tip } = usePathMode()
  const keys = Object.keys(data)

  if (keys.length === 0) {
    return (
      <div style={{ background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 8, overflow: 'hidden' }}>
        <EmptyState msg={emptyMsg} hint={emptyHint} />
      </div>
    )
  }

  const ordered = [
    ...priority.filter(k => k in data),
    ...keys.filter(k => !priority.includes(k)),
  ]

  return (
    <div style={{ background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 8, overflow: 'hidden' }}>
      {ordered.map((k, i) => {
        let v = data[k]
        if (typeof v === 'object') v = JSON.stringify(v)
        const raw = String(v)
        const isPath = looksLikePath(raw)
        return (
          <div key={k} style={{
            display: 'flex', gap: 16, padding: '8px 14px',
            borderBottom: i < ordered.length - 1 ? '1px solid var(--border)' : 'none',
            fontSize: 13, alignItems: 'baseline',
          }}>
            <span style={{ color: 'var(--text-muted)', fontFamily: 'var(--mono)', fontSize: 12, minWidth: 140, flexShrink: 0 }}>{k}</span>
            <span
              title={isPath ? tip(raw) : undefined}
              style={{ color: 'var(--text)', fontFamily: 'var(--mono)', fontSize: 12, wordBreak: 'break-all',
                cursor: isPath ? 'default' : undefined }}
            >
              {isPath ? fmt(raw) : raw}
            </span>
          </div>
        )
      })}
    </div>
  )
}
