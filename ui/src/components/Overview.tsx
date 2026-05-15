import { KVBlock } from './shared/KVBlock'
import type { AppData } from '../types'
import { LAYERS, LAYER_COLOR } from '../types'

const SESSION_PRIORITY = [
  'triggerPhrases', 'fileEdits', 'toolErrors', 'totalEvents',
  'lastEventAt', 'repository', 'generatedAt',
]

export function Overview({ data, loading }: { data: AppData; loading?: boolean }) {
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
      <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 24 }}>Memory layer summary for this project</p>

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
