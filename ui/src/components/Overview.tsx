import { KVBlock } from './shared/KVBlock'
import type { AppData } from '../types'
import { LAYERS, LAYER_COLOR } from '../types'
import { ArrowRight } from 'lucide-react'

const SESSION_PRIORITY = [
  'triggerPhrases', 'fileEdits', 'toolErrors', 'totalEvents',
  'lastEventAt', 'repository', 'generatedAt',
]

export function Overview({ data, loading, isAggregate }: { data: AppData; loading?: boolean; isAggregate?: boolean }) {
  const { overview, session } = data

  if (loading) {
    return (
      <div style={{ padding: '28px 32px 40px' }} aria-busy="true" aria-label="Loading overview">
        <div className="skeleton" style={{ width: 80, height: 20, marginBottom: 8 }} />
        <div className="skeleton" style={{ width: 240, height: 14, marginBottom: 24 }} />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(138px, 1fr))', gap: 10 }}>
          {LAYERS.map(l => (
            <div key={l} style={{ background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 8, padding: '14px 16px' }}>
              <div className="skeleton" style={{ width: 60, height: 11, marginBottom: 10 }} />
              <div className="skeleton" style={{ width: 40, height: 28 }} />
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div style={{ padding: '28px 32px 40px' }}>
      <h1 style={{ fontSize: 17, fontWeight: 600, color: 'var(--text-bright)', marginBottom: 4 }}>Overview</h1>
      <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 24 }}>
        {isAggregate ? 'Totals across all projects — merged view' : 'Memory layer summary for this project'}
      </p>

      {/* Layer cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(138px, 1fr))', gap: 10, marginBottom: 24 }}>
        {LAYERS.map(l => (
          <div key={l} style={{
            background: 'var(--bg2)', border: '1px solid var(--border)',
            borderRadius: 8, padding: '14px 16px',
            borderTop: `2px solid ${LAYER_COLOR[l]}`,
          }}>
            <div style={{
              fontSize: 11, fontWeight: 600, color: 'var(--text-muted)',
              textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 8,
            }}>{l}</div>
            <div className="tabular" style={{ fontSize: 28, fontWeight: 700, color: 'var(--text-bright)', fontFamily: 'var(--mono)', lineHeight: 1 }}>
              {overview[l] ?? 0}
            </div>
          </div>
        ))}
      </div>

      {/* Totals */}
      <SectionTitle>Totals</SectionTitle>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(138px, 1fr))', gap: 10, marginBottom: 24 }}>
        <StatCard label="Learnings" value={LAYERS.reduce((s, l) => s + (overview[l] || 0), 0)} />
        <StatCard label="Reflections" value={overview.reflections ?? 0} />
      </div>

      {/* Next steps — show when there are pending reflections */}
      {(overview.reflections ?? 0) > 0 && (
        <div style={{
          background: 'rgba(88,166,255,0.06)',
          border: '1px solid rgba(88,166,255,0.2)',
          borderRadius: 8, padding: '12px 16px',
          display: 'flex', alignItems: 'center', gap: 12,
        }}>
          <ArrowRight size={14} style={{ color: 'var(--accent)', flexShrink: 0 }} />
          <div style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.5 }}>
            <span style={{ color: 'var(--text)', fontWeight: 600 }}>{overview.reflections} correction{overview.reflections !== 1 ? 's' : ''} pending.</span>
            {' '}View them in the <span style={{ color: 'var(--accent)' }}>Reflections</span> tab,
            then run{' '}
            <code style={{ fontFamily: 'var(--mono)', background: 'var(--bg3)', padding: '1px 6px', borderRadius: 3, fontSize: 11 }}>/retrospect --apply</code>
            {' '}in Claude Code to write approved fixes to your files.
          </div>
        </div>
      )}

      {/* Last session */}
      <SectionTitle>Last Session</SectionTitle>
      <KVBlock
        data={session as Record<string, unknown>}
        priority={SESSION_PRIORITY}
        emptyMsg="No session data"
        emptyHint="Session data appears after a run completes"
      />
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

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div style={{ background: 'var(--bg2)', border: '1px solid var(--border)', borderRadius: 8, padding: '14px 16px' }}>
      <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 8 }}>{label}</div>
      <div className="tabular" style={{ fontSize: 28, fontWeight: 700, color: 'var(--text-bright)', fontFamily: 'var(--mono)', lineHeight: 1 }}>{value}</div>
    </div>
  )
}
