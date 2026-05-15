import { Info } from 'lucide-react'

export function EmptyState({ msg, hint }: { msg: string; hint?: string }) {
  return (
    <div style={{
      textAlign: 'center', padding: '52px 20px',
      color: 'var(--text-muted)',
    }}>
      <Info size={28} style={{ margin: '0 auto 12px', display: 'block', opacity: 0.3 }} />
      <div style={{ fontSize: 14 }}>{msg}</div>
      {hint && <div style={{ fontSize: 12, marginTop: 5, opacity: 0.7 }}>{hint}</div>}
    </div>
  )
}
