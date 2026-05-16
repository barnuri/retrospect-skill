import { usePathMode, looksLikePath } from '../../context/PathMode'

const LAYER_COLOR: Record<string, string> = {
  session: 'blue', user: 'green', repo: 'teal',
  failure: 'red',  meta: 'yellow', evolution: 'purple',
}

export function ConfBadge({ value }: { value?: number | null }) {
  if (value == null || isNaN(value)) return <span className="badge badge-gray">—</span>
  const pct = Math.round(value * 100)
  const cls = value >= 0.85 ? 'green' : value >= 0.70 ? 'yellow' : 'red'
  const fill = value >= 0.85 ? 'var(--green)' : value >= 0.70 ? 'var(--yellow)' : 'var(--red)'
  return (
    <span className="conf-wrap">
      <span className={`badge badge-${cls} tabular`}>{pct}%</span>
      <span className="conf-bar-bg">
        <span className="conf-bar-fill" style={{ width: `${pct}%`, background: fill }} />
      </span>
    </span>
  )
}

export function LayerBadge({ layer }: { layer: string }) {
  return <span className={`badge badge-${LAYER_COLOR[layer] ?? 'gray'}`}>{layer}</span>
}

export function SourceBadge({ source }: { source?: string }) {
  const { fmt, tip } = usePathMode()
  if (!source) return null
  const isPath = looksLikePath(source)
  return (
    <span
      className="badge badge-gray"
      title={isPath ? tip(source) : undefined}
      style={{ fontFamily: 'var(--mono)', fontSize: 10, opacity: 0.8 }}
    >
      {isPath ? fmt(source) : source}
    </span>
  )
}

export function TargetBadge({ target }: { target?: string }) {
  const { fmt, tip } = usePathMode()
  if (!target) return null

  let cls = 'gray'
  if (target.includes('CLAUDE') || target.includes('claude')) cls = 'blue'
  else if (target.includes('user'))  cls = 'green'
  else if (target.includes('repo'))  cls = 'teal'
  else if (target.includes('fail'))  cls = 'red'
  else if (target.includes('meta'))  cls = 'yellow'
  else if (target.includes('evol'))  cls = 'purple'

  const isPath = looksLikePath(target)
  return (
    <span
      className={`badge badge-${cls}`}
      title={isPath ? tip(target) : undefined}
    >
      {isPath ? fmt(target) : target}
    </span>
  )
}
