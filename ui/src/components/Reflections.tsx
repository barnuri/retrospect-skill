import { ConfBadge, TargetBadge, SourceBadge } from './shared/Badge'
import { EmptyState } from './shared/EmptyState'
import { Lightbulb } from 'lucide-react'
import type { Reflection } from '../types'

function HowToApply() {
  return (
    <div style={{
      background: 'rgba(88,166,255,0.07)',
      border: '1px solid rgba(88,166,255,0.25)',
      borderRadius: 8, padding: '14px 16px', marginBottom: 20,
    }}>
      <div style={{
        display: 'flex', alignItems: 'center', gap: 7,
        fontSize: 12, fontWeight: 600, color: 'var(--accent)',
        marginBottom: 10,
      }}>
        <Lightbulb size={13} />
        How to apply these fixes
      </div>
      <div style={{ fontSize: 12, color: 'var(--text)', lineHeight: 1.6 }}>
        These corrections live here as suggestions — nothing has been written yet.
        To write them to <code style={{ fontFamily: 'var(--mono)', background: 'var(--bg3)', padding: '1px 5px', borderRadius: 3 }}>CLAUDE.md</code>, a skill, or memory:
      </div>
      <div style={{
        margin: '10px 0 10px 0',
        background: 'var(--bg3)', border: '1px solid var(--border)',
        borderRadius: 6, padding: '8px 14px',
        fontFamily: 'var(--mono)', fontSize: 13, color: 'var(--text-bright)',
        letterSpacing: '0.01em',
      }}>
        /retrospect --apply
      </div>
      <div style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.6 }}>
        Retrospect shows each proposed change and asks for your approval before writing anything.
        You stay in control.
      </div>
      <div style={{
        display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10,
      }}>
        {[
          { range: '≥ 85%', label: 'proposed for immediate write', color: 'var(--green)' },
          { range: '70–84%', label: 'suggested — you decide', color: 'var(--yellow)' },
          { range: '< 70%', label: 'session notes only', color: 'var(--text-muted)' },
        ].map(({ range, label, color }) => (
          <div key={range} style={{
            display: 'flex', alignItems: 'center', gap: 5,
            fontSize: 11, color: 'var(--text-muted)',
          }}>
            <span style={{ fontFamily: 'var(--mono)', fontWeight: 700, color }}>{range}</span>
            <span>{label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function fmtDate(ts?: string) {
  if (!ts) return '—'
  try { return new Date(ts).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) }
  catch { return ts }
}

function trunc(s?: string, n = 240) {
  if (!s) return ''
  return s.length > n ? s.slice(0, n) + '…' : s
}

function targetClass(target?: string) {
  if (!target) return 'target-other'
  if (target.includes('CLAUDE') || target.includes('claude')) return 'target-claude'
  if (target.includes('user'))   return 'target-user'
  if (target.includes('repo'))   return 'target-repo'
  if (target.includes('fail'))   return 'target-failure'
  if (target.includes('meta'))   return 'target-meta'
  if (target.includes('evol'))   return 'target-evolution'
  return 'target-other'
}

const TARGET_BORDER: Record<string, string> = {
  'target-claude':    'var(--accent)',
  'target-user':      'var(--green)',
  'target-repo':      'var(--teal)',
  'target-failure':   'var(--red)',
  'target-meta':      'var(--yellow)',
  'target-evolution': 'var(--purple)',
  'target-other':     'var(--border)',
}

export function Reflections({ items }: { items: Reflection[] }) {
  const sorted = [...items].sort((a, b) =>
    new Date(b.timestamp ?? 0).getTime() - new Date(a.timestamp ?? 0).getTime()
  )

  return (
    <div style={{ padding: '28px 32px 40px' }}>
      <h1 style={{ fontSize: 17, fontWeight: 600, color: 'var(--text-bright)', marginBottom: 4 }}>Reflections</h1>
      <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 24 }}>Failure analyses and corrections — newest first</p>

      {sorted.length === 0 ? (
        <EmptyState msg="No reflections yet" hint="Generated after task failures or corrections" />
      ) : (
        <>
          <HowToApply />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {sorted.map((r, i) => {
            const cls = targetClass(r.recommended_target ?? r.target)
            const borderColor = TARGET_BORDER[cls]
            return (
              <div key={i} style={{
                background: 'var(--bg2)', border: '1px solid var(--border)',
                borderLeft: `3px solid ${borderColor}`,
                borderRadius: 8, padding: '14px 16px',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
                  <TargetBadge target={r.recommended_target ?? r.target} />
                  {r._source && <SourceBadge source={r._source} />}
                  <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--mono)' }}>{fmtDate(r.timestamp)}</span>
                  {r.confidence != null && <ConfBadge value={r.confidence} />}
                </div>
                <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-bright)', marginBottom: 6, lineHeight: 1.4 }}>
                  {r.task ?? r.summary ?? 'Untitled'}
                </div>
                {r.failure && (
                  <Field label="Failure" value={trunc(r.failure)} />
                )}
                {r.correction && (
                  <Field label="Fix" value={trunc(r.correction)} />
                )}
              </div>
            )
          })}
        </div>
        </>
      )}
    </div>
  )
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: 'flex', gap: 6, marginTop: 5, fontSize: 12 }}>
      <span style={{
        fontWeight: 600, fontSize: 11, textTransform: 'uppercase',
        letterSpacing: '0.04em', flexShrink: 0, paddingTop: 1,
        color: 'var(--text-muted)',
      }}>{label}</span>
      <span style={{ color: 'var(--text)', fontFamily: 'var(--mono)', fontSize: 11, lineHeight: 1.5 }}>{value}</span>
    </div>
  )
}
