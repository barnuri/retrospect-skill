import { useState, useMemo } from 'react'
import { CheckSquare, Square, Terminal } from 'lucide-react'
import { ConfBadge, TargetBadge, SourceBadge } from './shared/Badge'
import { EmptyState } from './shared/EmptyState'
import type { Reflection, AppliedEntry } from '../types'
import { ALL_DIRS } from '../types'

interface Props {
  reflections: Reflection[]
  applied: AppliedEntry[]
  dir: string
  allDirs?: string[]
  onApplied: () => void
}

function isMemoryTarget(target?: string): boolean {
  if (!target) return false
  const t = target.toLowerCase()
  return ['user', 'repo', 'fail', 'meta', 'evol', 'session'].some(k => t.includes(k))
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

function SectionLabel({ children, sub }: { children: React.ReactNode; sub?: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 10, marginTop: 28 }}>
      <div style={{
        fontSize: 11, fontWeight: 600, color: 'var(--text-muted)',
        textTransform: 'uppercase', letterSpacing: '0.07em',
      }}>{children}</div>
      {sub && <div style={{ fontSize: 11, color: 'var(--text-muted)', opacity: 0.7 }}>{sub}</div>}
    </div>
  )
}

function basename(p: string) {
  return p.replace(/\/$/, '').split('/').pop() ?? p
}

function resolveDir(source: string | undefined, dir: string, allDirs: string[]): string | undefined {
  if (dir !== ALL_DIRS) return dir
  if (!source) return undefined
  return allDirs.find(d => basename(d) === source)
}

export function Pending({ reflections, applied, dir, allDirs = [], onApplied }: Props) {
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [applying, setApplying] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const isAggregate = dir === ALL_DIRS

  const appliedTimestamps = useMemo(
    () => new Set(applied.map(a => a.source_timestamp).filter((t): t is string => !!t)),
    [applied]
  )

  const pending = useMemo(() =>
    reflections.filter(r =>
      (r.confidence ?? 0) >= 0.70 &&
      r.timestamp &&
      !appliedTimestamps.has(r.timestamp)
    ),
    [reflections, appliedTimestamps]
  )

  const memoryItems = pending.filter(r => isMemoryTarget(r.recommended_target ?? r.target))
  const fileItems   = pending.filter(r => !isMemoryTarget(r.recommended_target ?? r.target))

  const selectableTimestamps = memoryItems.map(r => r.timestamp!).filter(Boolean)
  const allSelected = selectableTimestamps.length > 0 && selectableTimestamps.every(t => selected.has(t))

  function toggle(ts: string) {
    setSelected(prev => {
      const next = new Set(prev)
      next.has(ts) ? next.delete(ts) : next.add(ts)
      return next
    })
  }

  function toggleAll() {
    setSelected(allSelected ? new Set() : new Set(selectableTimestamps))
  }

  async function applySelected() {
    const toApply = memoryItems.filter(r => r.timestamp && selected.has(r.timestamp))
    if (toApply.length === 0) return
    setApplying(true)
    setError(null)
    try {
      if (isAggregate) {
        // Group by _source and fire one request per project
        const byDir = new Map<string, Reflection[]>()
        for (const r of toApply) {
          const resolved = resolveDir(r._source, dir, allDirs)
          if (!resolved) continue
          const bucket = byDir.get(resolved) ?? []
          bucket.push(r)
          byDir.set(resolved, bucket)
        }
        const results = await Promise.allSettled(
          [...byDir.entries()].map(([d, items]) =>
            fetch('/api/apply', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ reflections: items, dir: d }),
            }).then(r => r.ok ? r.json() : r.json().then(e => Promise.reject(new Error(e.error ?? `HTTP ${r.status}`))))
          )
        )
        const failed = results.filter(r => r.status === 'rejected') as PromiseRejectedResult[]
        if (failed.length) throw new Error(failed.map(f => (f.reason as Error).message).join('; '))
      } else {
        const res = await fetch('/api/apply', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ reflections: toApply, dir }),
        })
        if (!res.ok) {
          const e = await res.json().catch(() => ({})) as { error?: string }
          throw new Error(e.error ?? `HTTP ${res.status}`)
        }
      }
      setSelected(new Set())
      onApplied()
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setApplying(false)
    }
  }

  return (
    <div style={{ padding: '28px 32px 40px' }}>
      <h1 style={{ fontSize: 17, fontWeight: 600, color: 'var(--text-bright)', marginBottom: 4 }}>Pending</h1>
      <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 24 }}>
        {pending.length === 0
          ? 'Corrections awaiting action'
          : `${pending.length} correction${pending.length !== 1 ? 's' : ''} awaiting action`}
      </p>

      {pending.length === 0 && (
        <EmptyState msg="Nothing pending" hint="Corrections with confidence ≥ 70% that haven't been applied yet will appear here" />
      )}

      {memoryItems.length > 0 && (
        <section>
          <SectionLabel sub="— apply directly from this UI">Memory Writes</SectionLabel>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
            <button
              onClick={toggleAll}
              style={{
                display: 'flex', alignItems: 'center', gap: 5,
                background: 'var(--bg3)', border: '1px solid var(--border)',
                borderRadius: 5, padding: '5px 10px',
                color: 'var(--text-muted)', fontSize: 12, cursor: 'pointer',
                fontFamily: 'inherit',
              }}
            >
              {allSelected ? <CheckSquare size={13} /> : <Square size={13} />}
              {allSelected ? 'Deselect all' : 'Select all'}
            </button>

            <button
              onClick={applySelected}
              disabled={selected.size === 0 || applying}
              style={{
                display: 'flex', alignItems: 'center', gap: 5,
                background: selected.size > 0 ? 'var(--accent)' : 'var(--bg3)',
                border: '1px solid var(--border)',
                borderRadius: 5, padding: '5px 12px',
                color: selected.size > 0 ? '#000' : 'var(--text-muted)',
                fontSize: 12, cursor: selected.size === 0 || applying ? 'not-allowed' : 'pointer',
                fontWeight: 600, opacity: selected.size === 0 || applying ? 0.6 : 1,
                transition: 'all 0.15s', fontFamily: 'inherit',
              }}
            >
              {applying ? 'Applying…' : `Apply${selected.size > 0 ? ` (${selected.size})` : ' Selected'}`}
            </button>

            {error && (
              <span style={{ fontSize: 12, color: 'var(--red)', fontFamily: 'var(--mono)' }}>{error}</span>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {memoryItems.map((r, i) => {
              const ts = r.timestamp ?? String(i)
              const checked = selected.has(ts)
              return (
                <div
                  key={ts}
                  onClick={() => toggle(ts)}
                  style={{
                    background: checked ? 'rgba(34,197,94,0.06)' : 'var(--bg2)',
                    border: `1px solid ${checked ? 'rgba(34,197,94,0.3)' : 'var(--border)'}`,
                    borderLeft: `3px solid ${checked ? 'var(--green)' : 'var(--border)'}`,
                    borderRadius: 8, padding: '12px 14px',
                    cursor: 'pointer', transition: 'all 0.1s',
                    display: 'flex', gap: 10, alignItems: 'flex-start',
                  }}
                >
                  <div style={{ flexShrink: 0, paddingTop: 1, color: checked ? 'var(--green)' : 'var(--text-muted)' }}>
                    {checked ? <CheckSquare size={15} /> : <Square size={15} />}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
                      <TargetBadge target={r.recommended_target ?? r.target} />
                      {r._source && <SourceBadge source={r._source} />}
                      <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--mono)' }}>{fmtDate(r.timestamp)}</span>
                      {r.confidence != null && <ConfBadge value={r.confidence} />}
                    </div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-bright)', marginBottom: 4, lineHeight: 1.4 }}>
                      {r.task ?? r.summary ?? 'Untitled'}
                    </div>
                    {r.correction && (
                      <div style={{ fontSize: 11, color: 'var(--text)', fontFamily: 'var(--mono)', lineHeight: 1.5 }}>
                        {trunc(r.correction)}
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      )}

      {fileItems.length > 0 && (
        <section>
          <SectionLabel sub="— requires Claude Code CLI">File Patches</SectionLabel>

          <div style={{
            background: 'rgba(88,166,255,0.06)', border: '1px solid rgba(88,166,255,0.2)',
            borderRadius: 8, padding: '10px 14px', marginBottom: 12,
            display: 'flex', alignItems: 'flex-start', gap: 9,
          }}>
            <Terminal size={13} style={{ color: 'var(--accent)', flexShrink: 0, marginTop: 1 }} />
            <div style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.5 }}>
              These target{' '}
              <code style={{ fontFamily: 'var(--mono)', background: 'var(--bg3)', padding: '1px 5px', borderRadius: 3, fontSize: 11 }}>CLAUDE.md</code>
              {' '}or skill files. Run{' '}
              <code style={{ fontFamily: 'var(--mono)', background: 'var(--bg3)', padding: '1px 5px', borderRadius: 3, fontSize: 11 }}>/retrospect --apply</code>
              {' '}in Claude Code to review and write each one.
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {fileItems.map((r, i) => (
              <div key={r.timestamp ?? i} style={{
                background: 'var(--bg2)', border: '1px solid var(--border)',
                borderLeft: '3px solid var(--accent)',
                borderRadius: 8, padding: '12px 14px',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
                  <TargetBadge target={r.recommended_target ?? r.target} />
                  {r._source && <SourceBadge source={r._source} />}
                  <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--mono)' }}>{fmtDate(r.timestamp)}</span>
                  {r.confidence != null && <ConfBadge value={r.confidence} />}
                </div>
                <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-bright)', marginBottom: 4, lineHeight: 1.4 }}>
                  {r.task ?? r.summary ?? 'Untitled'}
                </div>
                {r.correction && (
                  <div style={{ fontSize: 11, color: 'var(--text)', fontFamily: 'var(--mono)', lineHeight: 1.5 }}>
                    {trunc(r.correction)}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
