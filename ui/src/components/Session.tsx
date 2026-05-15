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

/** Extract a human-readable message from any of our event types. */
function eventMsg(ev: Record<string, unknown>): string {
  const type = String(ev.event ?? ev.type ?? ev.kind ?? '')

  if (type === 'file_edit') {
    const file = String(ev.file ?? ev.file_path ?? '')
    const tool = ev.tool ? ` (${ev.tool})` : ''
    return file ? `${file}${tool}` : 'unknown file'
  }

  if (type === 'tool_error') {
    return String(ev.error ?? ev.message ?? 'unknown error')
  }

  if (type === 'trigger_phrase_detected') {
    const phrases = Array.isArray(ev.trigger_phrases)
      ? (ev.trigger_phrases as string[]).join(', ')
      : String(ev.trigger_phrases ?? '')
    const snippet = ev.prompt_snippet ? ` — "${trunc(ev.prompt_snippet, 80)}"` : ''
    return phrases ? `[${phrases}]${snippet}` : String(ev.prompt_snippet ?? '')
  }

  // Fallback: pick the first non-timestamp, non-event string field
  const msg = ev.message ?? ev.data ?? ev.file ?? ev.file_path ?? ev.error ?? ev.raw
  return msg !== undefined ? trunc(msg) : ''
}

/** Compute live stats directly from the events array. */
function liveStats(events: Record<string, unknown>[]) {
  const fileEdits = events.filter(e => e.event === 'file_edit').length
  const toolErrors = events.filter(e => e.event === 'tool_error').length
  const triggerPhrases = events.filter(e => e.event === 'trigger_phrase_detected').length
  const timestamps = events
    .map(e => e.timestamp as string | undefined)
    .filter(Boolean)
    .sort() as string[]
  return {
    totalEvents: events.length,
    fileEdits,
    toolErrors,
    triggerPhrases,
    lastEventAt: timestamps.at(-1) ?? null,
  }
}

interface SessionProps {
  session: SessionSummary
  events: Record<string, unknown>[]
  isAggregate?: boolean
}

export function Session({ session, events, isAggregate }: SessionProps) {
  const last20 = [...events].slice(-20).reverse()
  const live = liveStats(events)
  const hasLiveEvents = events.length > 0

  // Build the display summary: live stats override stale session-summary.json fields
  // when there are actual live events in the log.
  const displaySession: Record<string, unknown> = hasLiveEvents
    ? {
        ...session,
        totalEvents: live.totalEvents,
        fileEdits: live.fileEdits,
        toolErrors: live.toolErrors,
        triggerPhrases: live.triggerPhrases,
        lastEventAt: live.lastEventAt,
      }
    : (session as Record<string, unknown>)

  return (
    <div style={{ padding: '28px 32px 40px' }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginBottom: 4 }}>
        <h1 style={{ fontSize: 17, fontWeight: 600, color: 'var(--text-bright)', margin: 0 }}>Session</h1>
        {hasLiveEvents && (
          <span style={{
            fontSize: 10, fontWeight: 600, padding: '2px 7px', borderRadius: 10,
            background: 'rgba(88,166,255,0.15)', color: 'var(--accent)',
            textTransform: 'uppercase', letterSpacing: '0.06em',
          }}>Live</span>
        )}
      </div>
      <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: isAggregate ? 10 : 24 }}>
        {hasLiveEvents
          ? 'Live stats from current session events log'
          : 'Last completed session summary'}
      </p>
      {isAggregate && (
        <div style={{
          fontSize: 11, color: 'var(--text-muted)', marginBottom: 20,
          background: 'var(--bg2)', border: '1px solid var(--border)',
          borderRadius: 6, padding: '7px 12px',
        }}>
          Aggregate mode — showing most recent session. Select a specific project for full session details.
        </div>
      )}

      <SectionTitle>Summary</SectionTitle>
      <KVBlock
        data={displaySession}
        priority={SESSION_PRIORITY}
        emptyMsg="No active session"
        emptyHint="Session data appears after a run completes"
      />

      <SectionTitle>
        Recent Events{' '}
        <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>(last 20)</span>
      </SectionTitle>

      {last20.length === 0 ? (
        <EmptyState msg="No events yet" hint="Events are logged as Claude runs hooks" />
      ) : (
        <div style={{
          background: 'var(--bg2)', border: '1px solid var(--border)',
          borderRadius: 8, overflow: 'hidden',
          fontFamily: 'var(--mono)', fontSize: 12,
          maxHeight: 420, overflowY: 'auto',
        }}>
          {last20.map((ev, i) => {
            const ts = ev.timestamp ? fmtDate(ev.timestamp as string) : ''
            const type = String(ev.event ?? ev.type ?? ev.kind ?? '?')
            const msg = eventMsg(ev)
            return (
              <div key={i} style={{
                display: 'grid', gridTemplateColumns: '100px 140px 1fr', gap: 12,
                padding: '6px 14px', borderBottom: i < last20.length - 1 ? '1px solid var(--border)' : 'none',
                alignItems: 'start',
              }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'var(--bg3)' }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = '' }}
              >
                <span style={{ color: 'var(--text-muted)' }}>{ts}</span>
                <span style={{ color: eventTypeColor(type) }}>{trunc(type, 30)}</span>
                <span style={{ color: 'var(--text)', wordBreak: 'break-all' }}>{msg}</span>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

function eventTypeColor(type: string) {
  if (type === 'tool_error') return 'var(--red, #f87171)'
  if (type === 'trigger_phrase_detected') return 'var(--orange, #fb923c)'
  if (type === 'file_edit') return 'var(--green, #4ade80)'
  return 'var(--accent)'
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
