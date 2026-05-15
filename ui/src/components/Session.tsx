import { KVBlock } from './shared/KVBlock'
import { EmptyState } from './shared/EmptyState'
import type { SessionSummary } from '../types'

const SESSION_PRIORITY = [
  'triggerPhrases', 'fileEdits', 'toolErrors', 'totalEvents',
  'lastEventAt', 'repository', 'generatedAt',
]

function fmtDate(ts?: string) {
  if (!ts) return '—'
  try { return new Date(ts).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) }
  catch { return ts }
}

function trunc(s: unknown, n = 200) {
  const str = String(s ?? '')
  return str.length > n ? str.slice(0, n) + '…' : str
}

interface SessionProps {
  session: SessionSummary
  events: Record<string, unknown>[]
}

export function Session({ session, events }: SessionProps) {
  const last20 = [...events].slice(-20).reverse()

  return (
    <div style={{ padding: '28px 32px 40px' }}>
      <h1 style={{ fontSize: 17, fontWeight: 600, color: 'var(--text-bright)', marginBottom: 4 }}>Session</h1>
      <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 24 }}>Current session summary and recent events</p>

      <SectionTitle>Summary</SectionTitle>
      <KVBlock
        data={session as Record<string, unknown>}
        priority={SESSION_PRIORITY}
        emptyMsg="No active session"
        emptyHint="Session data appears after a run completes"
      />

      <SectionTitle>
        Recent Events{' '}
        <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>(last 20)</span>
      </SectionTitle>

      {last20.length === 0 ? (
        <EmptyState msg="No events" hint="Events are logged as Claude runs" />
      ) : (
        <div style={{
          background: 'var(--bg2)', border: '1px solid var(--border)',
          borderRadius: 8, overflow: 'hidden',
          fontFamily: 'var(--mono)', fontSize: 12,
          maxHeight: 420, overflowY: 'auto',
        }}>
          {last20.map((ev, i) => {
            const ts = ev.timestamp ? fmtDate(ev.timestamp as string) : ''
            const type = String(ev.type ?? ev.event ?? ev.kind ?? '?')
            const msg = ev.message ?? ev.data ?? ev.file_path ?? ev.raw ?? ''
            return (
              <div key={i} style={{
                display: 'grid', gridTemplateColumns: '100px 110px 1fr', gap: 12,
                padding: '6px 14px', borderBottom: i < last20.length - 1 ? '1px solid var(--border)' : 'none',
                alignItems: 'start',
              }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'var(--bg3)' }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = '' }}
              >
                <span style={{ color: 'var(--text-muted)' }}>{ts}</span>
                <span style={{ color: 'var(--accent)' }}>{trunc(type, 28)}</span>
                <span style={{ color: 'var(--text)', wordBreak: 'break-all' }}>
                  {trunc(typeof msg === 'string' ? msg : JSON.stringify(msg))}
                </span>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <div style={{
      fontSize: 11, fontWeight: 600, color: 'var(--text-muted)',
      textTransform: 'uppercase', letterSpacing: '0.07em',
      marginBottom: 10, marginTop: 28,
    }}>{children}</div>
  )
}
