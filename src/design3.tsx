import { useId, type SyntheticEvent } from 'react'

/* ============================================================
   EVOL DESIGN SYSTEM — v3
   Graphite, surface, gradient signature, radar, EVA orb.
   ============================================================ */

export const U3_GRAD = 'linear-gradient(135deg, #6A3FE0 0%, #8A5CF0 68%, #E0607E 100%)'

export function U3Orb({ size = 56, className = '' }: { size?: number; className?: string }) {
  return (
    <span
      className={'u3-orb ' + className}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <span className="u3-orb-glow" />
      <span className="u3-orb-core" />
      <span className="u3-orb-ring r1" />
      <span className="u3-orb-ring r2" />
      <span className="u3-orb-ring r3" />
      <span className="u3-orb-spark s1" />
      <span className="u3-orb-spark s2" />
      <span className="u3-orb-spark s3" />
      <span className="u3-orb-spark s4" />
      <span className="u3-orb-spark s5" />
      <span className="u3-orb-spark s6" />
    </span>
  )
}

export type RadarAxis = { label: string; value: number }

export function U3Radar({
  axes,
  size = 248,
  priority = -1,
  previous,
  scale = false,
  selected,
  onSelect,
}: {
  axes: RadarAxis[]
  size?: number
  priority?: number
  previous?: RadarAxis[]
  scale?: boolean
  selected?: number | null
  onSelect?: (index: number) => void
}) {
  const uid = useId().replace(/:/g, '')
  const fill = `u3-radar-fill-${uid}`
  const stroke = `u3-radar-stroke-${uid}`
  const cx = 150
  const cy = 138
  const R = 74
  const n = axes.length
  const pt = (i: number, r: number) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / n
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as const
  }
  const polygon = (r: number) => axes.map((_, i) => pt(i, r).join(',')).join(' ')
  const data = axes.map((axis, i) => pt(i, (Math.max(8, Math.min(100, axis.value)) / 100) * R).join(',')).join(' ')
  const ghost = previous && previous.length === n
    ? previous.map((axis, i) => pt(i, (Math.max(8, Math.min(100, axis.value)) / 100) * R).join(',')).join(' ')
    : null

  return (
    <svg
      viewBox="0 0 300 276"
      width={size}
      height={(size * 276) / 300}
      className="u3-radar"
      role="img"
      aria-label={'Radar de vie · ' + axes.map(a => `${a.label} ${a.value}`).join(', ')}
    >
      <defs>
        <linearGradient id={fill} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="var(--u3-grad-a)" stopOpacity="0.12" />
          <stop offset="52%" stopColor="var(--u3-grad-b)" stopOpacity="0.10" />
          <stop offset="100%" stopColor="var(--u3-grad-c)" stopOpacity="0.08" />
        </linearGradient>
        <linearGradient id={stroke} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="var(--u3-grad-a)" />
          <stop offset="52%" stopColor="var(--u3-grad-b)" />
          <stop offset="100%" stopColor="var(--u3-grad-c)" />
        </linearGradient>
      </defs>

      {[0.25, 0.5, 0.75, 1].map(f => (
        <polygon key={f} points={polygon(R * f)} className="u3-radar-ring" />
      ))}
      {axes.map((axis, i) => {
        const [x, y] = pt(i, R)
        return <line key={axis.label} x1={cx} y1={cy} x2={x} y2={y} className="u3-radar-spoke" />
      })}

      <polygon points={data} fill={`url(#${fill})`} stroke="none" />
      {ghost && <polygon points={ghost} className="u3-radar-ghost" />}
      <polygon points={data} fill="none" stroke={`url(#${stroke})`} strokeWidth="1.5" strokeLinejoin="round" />

      {onSelect && axes.map((axis, i) => {
        const a1 = -Math.PI / 2 + (i * 2 * Math.PI) / n
        const a2 = a1 + (2 * Math.PI) / n
        const [x1, y1] = [cx + R * Math.cos(a1), cy + R * Math.sin(a1)]
        const [x2, y2] = [cx + R * Math.cos(a2), cy + R * Math.sin(a2)]
        return (
          <path
            key={`zone-${axis.label}`}
            d={`M${cx} ${cy} L${x1} ${y1} A${R} ${R} 0 0 1 ${x2} ${y2} Z`}
            className="u3-radar-zone"
            onClick={event => { event.stopPropagation(); onSelect(i) }}
            aria-hidden="true"
          />
        )
      })}

      {scale && [50, 100].map(value => (
        <text
          key={value}
          x={cx + 6}
          y={cy - (value / 100) * R}
          className="u3-radar-scale"
          dominantBaseline="middle"
        >
          {value}
        </text>
      ))}

      {axes.map((axis, i) => {
        const [x, y] = pt(i, (Math.max(8, Math.min(100, axis.value)) / 100) * R)
        const [lx, ly] = pt(i, R + 22)
        const active = selected === i || (selected == null && i === priority)
        const dim = selected != null && selected !== i
        const select = onSelect
          ? (event: SyntheticEvent) => { event.stopPropagation(); onSelect(i) }
          : undefined
        return (
          <g
            key={axis.label}
            className={'u3-radar-node' + (active ? ' is-active' : '') + (dim ? ' is-dim' : '') + (onSelect ? ' is-tap' : '')}
            role={onSelect ? 'button' : undefined}
            tabIndex={onSelect ? 0 : undefined}
            aria-label={onSelect ? `${axis.label}, ${axis.value} sur 100. Sélectionner ce domaine.` : undefined}
            aria-pressed={onSelect ? active : undefined}
            onClick={select}
            onKeyDown={onSelect ? event => {
              if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onSelect(i) }
            } : undefined}
          >
            {onSelect && <circle cx={x} cy={y} r="16" className="u3-radar-hit" />}
            <text x={lx} y={ly} textAnchor="middle" dominantBaseline="middle" className={'u3-radar-label' + (active ? ' is-priority' : '')}>
              {axis.label}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

export function U3Arrow({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M5 12h13M13 6.5 18.5 12 13 17.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function U3Check({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="m4.5 12.5 5 5L19.5 7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function U3Spark({ values, up = true }: { values: number[]; up?: boolean }) {
  const w = 92
  const h = 30
  const max = Math.max(...values)
  const min = Math.min(...values)
  const span = Math.max(1, max - min)
  const pts = values.map((v, i) => {
    const x = (i / Math.max(1, values.length - 1)) * w
    const y = h - ((v - min) / span) * (h - 4) - 2
    return [x, y] as const
  })
  const line = pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
  const area = `${line} L${w},${h} L0,${h} Z`
  const uid = useId().replace(/:/g, '')
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="u3-spark" aria-hidden="true">
      <defs>
        <linearGradient id={`sp-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={up ? 'var(--u3-grad-b)' : 'var(--u3-muted)'} stopOpacity="0.28" />
          <stop offset="100%" stopColor={up ? 'var(--u3-grad-c)' : 'var(--u3-muted)'} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#sp-${uid})`} />
      <path d={line} fill="none" stroke={up ? 'var(--u3-grad-b)' : 'var(--u3-muted)'} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
