import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Avatar } from '../bits'
import { Icon } from '../Icon'
import { useStore, type RadarPlan, type SpecDevice, type SpecQuickState } from '../store'
import {
  SPEC_GOALS, SPEC_NEXT_SESSIONS, dom, specActiveCoaches,
  type SpecActiveCoach, type SpecCoach, type SpecGoal,
} from './data'
import { QuickEntrySheet } from './QuickEntry'
import { messages } from '../content/messages'

/* ============================================================
   ÉCOSYSTÈME — coachs actifs, radar adaptatif et inspecteur
   d’objectifs. Le radar ne navigue pas : il sélectionne un axe.
   ============================================================ */

type Active = SpecActiveCoach

const scoreFor = (coach: SpecCoach, secondary: boolean, progress: Record<string, number>) => {
  const goal = SPEC_GOALS[coach.id]
  if (!goal) return 42
  const done = Math.min(goal.total, progress[coach.id] ?? goal.done)
  const ratio = done / Math.max(1, goal.total)
  if (done >= goal.total) return 100
  return Math.max(24, Math.min(100, Math.round(22 + ratio * 74 - (secondary ? 4 : 0))))
}

const splitLabel = (coach: SpecCoach) => [
  coach.id === 'camille' ? 'Parcours' : dom(coach.domainId).shortLabel,
  coach.firstName,
]

/* Le radar reprend le dégradé historique de la marque, via les tokens. */
function RadarBrandGradient() {
  return (
    <defs>
      <linearGradient id="life-radar-brand" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="var(--color-radar-warm)" />
        <stop offset="46%" stopColor="var(--color-radar-violet)" />
        <stop offset="100%" stopColor="var(--color-radar-cool)" />
      </linearGradient>
    </defs>
  )
}

const fallbackGoal = (coach: SpecCoach): SpecGoal => SPEC_GOALS[coach.id] ?? {
  objective: 'Avancer à votre rythme',
  done: 0,
  total: 3,
  unit: 'étapes',
  milestone: '3 étapes sur 3 semaines',
  next: '4 étapes sur 4 semaines',
}

/* interpolation douce de la progression du polygone */
function useTween(targets: Record<string, number>) {
  const [values, setValues] = useState(targets)
  const valuesRef = useRef(values)
  valuesRef.current = values
  const key = JSON.stringify(targets)
  useEffect(() => {
    const from = { ...valuesRef.current }
    const start = performance.now()
    let raf = 0
    const tick = (now: number) => {
      const k = Math.min(1, (now - start) / 560)
      const ease = 1 - Math.pow(1 - k, 3)
      const next: Record<string, number> = {}
      for (const id of Object.keys(targets)) {
        next[id] = (from[id] ?? 0) + ((targets[id] ?? 0) - (from[id] ?? 0)) * ease
      }
      setValues(next)
      if (k < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    const fallback = setTimeout(() => setValues(targets), 600)
    return () => { cancelAnimationFrame(raf); clearTimeout(fallback) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  return values
}

/* ---- 0 suivi : cercle pointillé et premier coach ---- */
function EmptyRadar({ onExplore }: { onExplore?: () => void }) {
  return (
    <div className="life-empty">
      <svg viewBox="0 0 300 300" aria-hidden>
        <circle cx="150" cy="150" r="106" className="life-empty-ring" />
        <circle cx="150" cy="150" r="79" className="life-empty-ring inner" />
        <circle cx="150" cy="150" r="52" className="life-empty-ring inner" />
        <path d="M150 24v18M150 258v18M24 150h18M258 150h18" className="life-empty-tick" />
      </svg>
      <div className="life-empty-center">
        <span className="life-empty-orb"><Icon name="compass" size={23} /></span>
        <strong>{messages.ecosystem.empty}</strong>
        <button className="life-empty-cta" onClick={onExplore}>
          {messages.ecosystem.chooseCoach} <Icon name="arrow-right" size={13} />
        </button>
      </div>
    </div>
  )
}

/* ---- 1 suivi : jauge circulaire graduée à 360° ---- */
function SingleGauge({ active, score, selected, onSelect, progress }: {
  active: Active
  score: number
  selected: boolean
  onSelect: () => void
  progress: Record<string, number>
}) {
  const radius = 84
  const circumference = 2 * Math.PI * radius
  const [domainLabel, firstName] = splitLabel(active.coach)
  const goal = fallbackGoal(active.coach)
  const done = Math.min(goal.total, progress[active.coach.id] ?? goal.done)
  const ticks = Array.from({ length: 36 }, (_, index) => index * 10)

  return (
    <button className={'life-gauge' + (selected ? ' sel' : '')} onClick={onSelect} aria-label={`Inspecter l’objectif ${domainLabel} de ${firstName}`}>
      <svg viewBox="0 0 220 220" role="img" aria-hidden>
        <RadarBrandGradient />
        <g className="life-gauge-ticks">
          {ticks.map(angle => (
            <line
              key={angle}
              x1="110" y1={angle % 30 === 0 ? 15 : 18}
              x2="110" y2={angle % 30 === 0 ? 24 : 22}
              transform={`rotate(${angle} 110 110)`}
            />
          ))}
        </g>
        <circle cx="110" cy="110" r={radius} className="life-gauge-track" />
        <circle
          cx="110" cy="110" r={radius}
          className="life-gauge-arc"
          strokeDasharray={`${(circumference * score) / 100} ${circumference}`}
          style={{ stroke: 'url(#life-radar-brand)' }}
          transform="rotate(-90 110 110)"
        />
        <text x="110" y="108" textAnchor="middle" className="life-gauge-score">{done}/{goal.total}</text>
        <text x="110" y="130" textAnchor="middle" className="life-gauge-unit">{goal.unit}</text>
      </svg>
      <span className="life-gauge-label">{domainLabel} · {firstName}</span>
      <span className="life-gauge-objective">{goal.objective}</span>
    </button>
  )
}

/* ---- 2 suivis : double demi-cercle symétrique ---- */
function DoubleGauge({ coaches, scores, selected, onSelect }: {
  coaches: Active[]
  scores: Record<string, number>
  selected: number | null
  onSelect: (index: number) => void
}) {
  const animated = useTween(scores)
  const size = 340
  const cx = 170
  const cy = 124
  const radius = 92
  const point = (angle: number, r: number) => {
    const rad = (angle * Math.PI) / 180
    return { x: cx + Math.cos(rad) * r, y: cy + Math.sin(rad) * r }
  }
  const leftPath = `M ${cx} ${cy - radius} A ${radius} ${radius} 0 0 0 ${cx} ${cy + radius}`
  const rightPath = `M ${cx} ${cy - radius} A ${radius} ${radius} 0 0 1 ${cx} ${cy + radius}`
  const leftTicks = Array.from({ length: 13 }, (_, index) => 270 + index * 15)
  const rightTicks = Array.from({ length: 13 }, (_, index) => -90 + index * 15)

  return (
    <svg className="life-double" viewBox={`0 0 ${size} 272`} role="img" aria-label="Radar de vie sur 2 suivis">
      <RadarBrandGradient />
      {coaches.map(({ coach }, index) => {
        const isRight = index === 1
        const score = animated[coach.id] ?? scores[coach.id] ?? 0
        const [domainLabel, firstName] = splitLabel(coach)
        const ticks = isRight ? rightTicks : leftTicks
        const path = isRight ? rightPath : leftPath
        return (
          <g
            key={coach.id}
            className={'life-half' + (selected === index ? ' sel' : '')}
            role="button"
            tabIndex={0}
            aria-label={`Inspecter l’objectif ${domainLabel} de ${firstName}`}
            onClick={() => onSelect(index)}
            onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') onSelect(index) }}
          >
            {ticks.map(angle => {
              const inner = point(angle, radius - 10)
              const outer = point(angle, radius + 1)
              return <line key={angle} x1={inner.x} y1={inner.y} x2={outer.x} y2={outer.y} className="life-half-tick" />
            })}
            <path d={path} className="life-half-track" />
            <path d={path} pathLength={100} className="life-half-arc" style={{ stroke: 'url(#life-radar-brand)', strokeDasharray: `${score} 100` }} />
            <path d={path} className="life-half-hit" />
            <text
              x={isRight ? 334 : 6}
              y={242}
              textAnchor={isRight ? 'end' : 'start'}
              className="life-half-name"
            >
              {domainLabel} · {firstName}
            </text>
            <text
              x={isRight ? 334 : 6}
              y={256}
              textAnchor={isRight ? 'end' : 'start'}
              className="life-half-objective"
            >
              {fallbackGoal(coach).objective}
            </text>
            <text
              x={isRight ? 330 : 10}
              y={108}
              textAnchor={isRight ? 'end' : 'start'}
              className="life-half-score"
            >
              {score}
            </text>
          </g>
        )
      })}

      <circle cx={cx} cy={cy} r="4" className="life-double-center" />
    </svg>
  )
}

/* ---- 3 suivis et plus : polygone à N sommets ---- */
function PolygonRadar({ coaches, scores, selected, onSelect }: {
  coaches: Active[]
  scores: Record<string, number>
  selected: number | null
  onSelect: (index: number) => void
}) {
  const size = 420
  const cx = size / 2
  const cy = 196
  const radius = 108
  const count = coaches.length
  const angles = coaches.map((_, index) => (-90 + (index * 360) / count) * Math.PI / 180)
  const animated = useTween(scores)
  const point = (index: number, percent: number) => ({
    x: cx + Math.cos(angles[index]) * (radius * Math.min(100, percent)) / 100,
    y: cy + Math.sin(angles[index]) * (radius * Math.min(100, percent)) / 100,
  })
  const scoreAt = (index: number) => {
    const { coach } = coaches[index]
    return Math.max(0, animated[coach.id] ?? scores[coach.id] ?? 0)
  }
  const viewBoxHeight = Math.max(300, Math.round(
    Math.max(...coaches.map((_, index) => cy + Math.sin(angles[index]) * (radius + 30) + 21)) + 15,
  ))
  const reveal = selected !== null && coaches[selected]
    ? { end: point(selected, 100), dot: point(selected, scoreAt(selected)) }
    : null

  return (
    <svg className="life-radar" viewBox={`0 0 ${size} ${viewBoxHeight}`} role="img" aria-label={`Radar de vie sur ${count} suivis : ${coaches.map(item => `${splitLabel(item.coach)[1]} ${Math.round(scores[item.coach.id] ?? 0)} sur 100`).join(', ')}`}>
      <RadarBrandGradient />
      {[25, 50, 75, 100].map(level => (
        <polygon
          key={level}
          points={coaches.map((_, index) => {
            const p = point(index, level)
            return `${p.x},${p.y}`
          }).join(' ')}
          className="life-radar-ring"
        />
      ))}

      {coaches.map(({ coach }, index) => {
        const end = point(index, 100)
        return (
          <g key={'axis-' + coach.id}>
            <line x1={cx} y1={cy} x2={end.x} y2={end.y} className={'life-radar-axis' + (selected === index ? ' sel' : '')} />
            <line
              x1={cx} y1={cy} x2={end.x} y2={end.y}
              className="life-radar-hit"
              onClick={() => onSelect(index)}
            />
          </g>
        )
      })}

      {reveal && (
        <g key={'reveal-' + selected} className="life-radar-reveal" aria-hidden>
          <line x1={cx} y1={cy} x2={reveal.end.x} y2={reveal.end.y} className="life-radar-beam" />
          <circle cx={reveal.dot.x} cy={reveal.dot.y} r="8" className="life-radar-halo" />
        </g>
      )}

      <polygon
        points={coaches.map((_, index) => {
          const p = point(index, Math.max(0, scoreAt(index) - 6))
          return `${p.x},${p.y}`
        }).join(' ')}
        className="life-radar-acquired"
        style={{ stroke: 'url(#life-radar-brand)' }}
      />

      <polygon
        points={coaches.map((_, index) => {
          const p = point(index, scoreAt(index))
          return `${p.x},${p.y}`
        }).join(' ')}
        className="life-radar-shape"
        style={{ fill: 'url(#life-radar-brand)', fillOpacity: .2, stroke: 'url(#life-radar-brand)', transformOrigin: `${cx}px ${cy}px` }}
      />

      {coaches.map(({ coach }, index) => {
        const p = point(index, scoreAt(index))
        return (
          <circle
            key={'dot-' + coach.id}
            cx={p.x} cy={p.y} r={selected === index ? 5.5 : 4}
            className={'life-radar-dot' + (selected === index ? ' sel' : '')}
            onClick={() => onSelect(index)}
          />
        )
      })}

      {coaches.map(({ coach }, index) => {
        const angle = angles[index]
        const lx = cx + Math.cos(angle) * (radius + 30)
        const ly = cy + Math.sin(angle) * (radius + 30)
        const anchor = Math.cos(angle) > 0.35 ? 'start' : Math.cos(angle) < -0.35 ? 'end' : 'middle'
        const above = Math.sin(angle) < -0.4
        const [domainLabel, firstName] = splitLabel(coach)
        const sameDomain = coaches.filter(item => item.coach.domainId === coach.domainId).length
        const shortLabel = sameDomain > 1 ? `${domainLabel} · ${firstName}` : domainLabel
        const labelY = ly + (above ? -10 : 11)
        const dotY = labelY - 15
        const dotX = anchor === 'start' ? lx + 12 : anchor === 'end' ? lx - 12 : lx
        return (
          <g
            key={'label-' + coach.id}
            className={'life-radar-label-group' + (selected === index ? ' sel' : '')}
            onClick={() => onSelect(index)}
            role="button"
            tabIndex={0}
            onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') onSelect(index) }}
            aria-label={`Inspecter ${domainLabel} · ${firstName}`}
          >
            <g className="life-radar-pastille" aria-hidden>
              <circle cx={dotX} cy={dotY} r="5.2" />
              <text x={dotX} y={dotY + 2.1} textAnchor="middle">{domainLabel.charAt(0)}</text>
            </g>
            <text x={lx} y={labelY} textAnchor={anchor} className="life-radar-label">{shortLabel}</text>
          </g>
        )
      })}
    </svg>
  )
}

function LifeRadar({ coaches, scores, progress, selected, onSelect, onExplore }: {
  coaches: Active[]
  scores: Record<string, number>
  progress: Record<string, number>
  selected: number | null
  onSelect: (index: number) => void
  onExplore?: () => void
}) {
  if (coaches.length === 0) return <EmptyRadar onExplore={onExplore} />
  if (coaches.length === 1) {
    return (
      <SingleGauge
        active={coaches[0]}
        score={scores[coaches[0].coach.id] ?? 0}
        selected={selected === 0}
        onSelect={() => onSelect(0)}
        progress={progress}
      />
    )
  }
  if (coaches.length === 2) {
    return <DoubleGauge coaches={coaches} scores={scores} selected={selected} onSelect={onSelect} />
  }
  return <PolygonRadar coaches={coaches} scores={scores} selected={selected} onSelect={onSelect} />
}

/* ---- carte 1 : objectif clé & avancement ---- */
function validationLabel(validation: RadarPlan['milestones'][number]['validation']) {
  if (validation === 'auto') return 'Validation capteur'
  if (validation === 'eleve') return 'Saisie élève'
  return 'Validation coach'
}

function GoalCard({ active, progress, plan, onAdvance }: {
  active: Active
  progress: Record<string, number>
  plan?: RadarPlan
  onAdvance: () => void
}) {
  const goal = fallbackGoal(active.coach)
  const done = Math.min(goal.total, progress[active.coach.id] ?? goal.done)
  const pct = Math.round((done / Math.max(1, goal.total)) * 100)
  const complete = done >= goal.total
  const [domainLabel, firstName] = splitLabel(active.coach)
  const objective = plan?.objective || goal.objective
  const milestones = plan?.milestones ?? []
  const activeMilestone = milestones.length
    ? Math.min(milestones.length - 1, Math.floor((done / Math.max(1, goal.total)) * milestones.length))
    : -1
  return (
    <section className="eco-detail-card eco-goal-card" aria-live="polite">
      <div className="eco-card-head">
        <div>
          <span className="eco-card-kicker">OBJECTIFS & PALIERS</span>
          <h3>{objective}</h3>
        </div>
        <span className="eco-card-count">{done}/{goal.total}</span>
      </div>
      <div className="eco-progress"><i style={{ width: `${pct}%` }} /></div>
      <p className="eco-goal-agreement"><Icon name="check" size={11} /> {messages.ecosystem.goalAgreement(plan?.coachName ?? firstName, plan ? undefined : goal.agreedOn)}</p>

      {milestones.length > 0 && (
        <div className="eco-milestones">
          {milestones.map((milestone, index) => {
            const state = index < activeMilestone ? 'done' : index === activeMilestone ? 'active' : 'next'
            const current = Math.max(0, Math.min(milestone.target, Math.round((done / Math.max(1, goal.total)) * milestone.target)))
            return (
              <div className={`eco-milestone ${state}`} key={milestone.id}>
                <span className="eco-milestone-dot">{state === 'done' ? <Icon name="check" size={10} /> : index + 1}</span>
                <div className="eco-milestone-copy">
                  <div className="eco-milestone-top"><span>Palier {index + 1}</span><em>{validationLabel(milestone.validation)}</em></div>
                  <strong>{milestone.label}</strong>
                  <small>{current} / {milestone.target} {milestone.unit}</small>
                  {state === 'active' && <div className="eco-milestone-bar"><i style={{ width: `${Math.round((current / Math.max(1, milestone.target)) * 100)}%` }} /></div>}
                </div>
              </div>
            )
          })}
        </div>
      )}

      <div className="eco-goal-foot">
        <span>{pct}% · {done}/{goal.total} {goal.unit}</span>
        <button className={'eco-advance' + (complete ? ' done' : '')} onClick={onAdvance} disabled={complete}>
          {complete && <Icon name="check" size={12} />} {complete ? 'Palier atteint' : messages.ecosystem.advance}
        </button>
      </div>
      <p className="eco-next-step"><span>Prochain palier</span> {milestones[Math.min(milestones.length - 1, activeMilestone + 1)]?.label ?? goal.next}</p>
      <p className="eco-card-signature">{domainLabel} · {firstName}</p>
    </section>
  )
}

/* ============================================================
   ÉCOSYSTÈME V3 — rangée de coachs, radar sélecteur et carte
   unique à trois onglets. Aucun défilement latéral.
   ============================================================ */

type EcoTab = 'goals' | 'data' | 'coach'

function sourceLabel(domainId: SpecActiveCoach['domainId'], connected: boolean) {
  if (!connected) return 'Saisie manuelle'
  if (domainId === 'sport') return 'Auto · Apple Watch'
  if (domainId === 'nutrition') return 'Auto · Balance connectée'
  if (domainId === 'mental') return 'Auto · Bague Oura'
  return 'Saisie manuelle'
}

function DataSourcesTab({ active, device, quick, progress, onQuick, onPhoto, onSettings }: {
  active: Active
  device?: SpecDevice
  quick: SpecQuickState
  progress: Record<string, number>
  onQuick: () => void
  onPhoto: () => void
  onSettings?: () => void
}) {
  const domainId = active.coach.domainId
  const goal = fallbackGoal(active.coach)
  const done = Math.min(goal.total, progress[active.coach.id] ?? goal.done)
  const connected = Boolean(device?.connected)
  const sleep = `${Math.floor(quick.sleepHours)} h ${String(Math.round((quick.sleepHours % 1) * 60)).padStart(2, '0')}`
  const rows = domainId === 'sport'
    ? [
        { label: 'Séances réalisées', value: `${done}/${goal.total}`, source: sourceLabel(domainId, connected), time: 'Aujourd’hui · 08:42', action: 'Saisir', photo: false },
        { label: 'Pas quotidiens', value: '8 420', source: sourceLabel(domainId, connected), time: 'Aujourd’hui · 08:42', action: 'Saisir', photo: false },
        { label: 'FC au repos', value: '58 bpm', source: sourceLabel(domainId, connected), time: 'Aujourd’hui · 07:56', action: 'Saisir', photo: false },
      ]
    : domainId === 'nutrition'
      ? [
          { label: 'Poids du matin', value: '68,4 kg', source: sourceLabel(domainId, connected), time: 'Aujourd’hui · 07:42', action: 'Saisir', photo: false },
          { label: 'Repas du jour', value: `${quick.calories.toLocaleString('fr-FR')} kcal`, source: 'Photo IA · Estimation', time: 'Aujourd’hui · 12:28', action: 'Photo plat IA', photo: true },
          { label: 'Hydratation', value: `${quick.hydration}/8 verres`, source: 'Saisie manuelle', time: 'Aujourd’hui · 12:30', action: 'Saisir', photo: false },
        ]
      : domainId === 'mental'
        ? [
            { label: 'Sommeil cette nuit', value: sleep, source: sourceLabel(domainId, connected), time: 'Aujourd’hui · 07:18', action: 'Saisir', photo: false },
            { label: 'Humeur du jour', value: `${quick.mood ?? '—'}/5`, source: 'Saisie manuelle', time: 'Aujourd’hui · 09:10', action: 'Saisir', photo: false },
            { label: 'Énergie ressentie', value: `${quick.energy ?? '—'}/5`, source: 'Saisie manuelle', time: 'Aujourd’hui · 09:10', action: 'Saisir', photo: false },
          ]
        : [
            { label: 'Tâches tenues', value: `${quick.tasks.filter(task => task.done).length}/${quick.tasks.length}`, source: 'Saisie manuelle', time: 'Aujourd’hui · 09:24', action: 'Saisir', photo: false },
            { label: 'Clarté mentale', value: `${quick.mood ?? '—'}/5`, source: 'Saisie manuelle', time: 'Aujourd’hui · 09:10', action: 'Saisir', photo: false },
            { label: 'Temps de focus', value: '42 min', source: 'Saisie manuelle', time: 'Aujourd’hui · 11:05', action: 'Saisir', photo: false },
          ]

  return (
    <div className="eco-data-tab">
      <div className="eco-panel-subhead">
        <div><span className="eco-card-kicker">{messages.ecosystem.data}</span><h3>Les repères de votre {dom(domainId).shortLabel.toLowerCase()}</h3></div>
        <span className={`eco-source-state${connected ? ' on' : ''}`}><i /> {connected ? messages.ecosystem.connected : messages.ecosystem.manual}</span>
      </div>
      <div className="eco-source-list">
        {rows.map(row => (
          <div className="eco-source-row" key={row.label}>
            <div className="eco-source-main"><strong>{row.label}</strong><span>{row.value}</span></div>
            <div className="eco-source-meta">
              <span className={'eco-source-badge' + (row.photo ? ' photo' : '')}>{row.photo && <Icon name="camera" size={9} />} {row.source}</span>
              <time>{row.time}</time>
            </div>
            <button className="eco-source-action" onClick={row.photo ? onPhoto : onQuick}>{row.action} <Icon name="arrow-right" size={11} /></button>
          </div>
        ))}
      </div>
      <div className="eco-source-foot">
        <p><Icon name="shield" size={11} /> Chaque ligne indique sa source et son horodatage. Vous pouvez reprendre la main à tout moment.</p>
        {!connected && onSettings && <button className="eco-text-action" onClick={onSettings}>Connecter une source <Icon name="arrow-right" size={12} /></button>}
      </div>
    </div>
  )
}

function CoachFollowTab({ active, onOpenDossier, onContact }: {
  active: Active
  onOpenDossier?: (coachId: string) => void
  onContact?: (coachId: string) => void
}) {
  const { carnetNotes, nextSession } = useStore()
  const note = carnetNotes.find(item => item.domain === active.coach.domainId)
  const next = nextSession.coachId === active.coach.id
    ? { date: nextSession.date, time: nextSession.time, format: nextSession.format }
    : SPEC_NEXT_SESSIONS[active.coach.id]
  return (
    <div className="eco-coach-tab">
      <div className="eco-panel-subhead">
        <div><span className="eco-card-kicker">{messages.ecosystem.coach}</span><h3>Avec {active.coach.firstName}</h3></div>
        <span className="eco-card-count">{dom(active.coach.domainId).shortLabel}</span>
      </div>
      <div className="eco-coach-note">
        <span className="eco-coach-note-label"><Icon name="chat" size={11} /> {messages.ecosystem.lastAdvice}</span>
        <p>{note?.summary?.[0] ?? note?.text ?? `On avance ensemble sur ${dom(active.coach.domainId).label.toLowerCase()}, à votre rythme.`}</p>
        <span className="eco-coach-signature">— {active.coach.firstName}, {active.coach.role}</span>
      </div>
      <div className="eco-next-session">
        <span className="eco-next-session-ico"><Icon name="calendar" size={15} /></span>
        <div><span>{messages.ecosystem.nextSession}</span><strong>{next ? `${next.date} · ${next.time}` : messages.ecosystem.toPlan}</strong><em>{next?.format ?? 'Visio ou présentiel'}</em></div>
      </div>
      <div className="eco-coach-actions">
        <button className="eco-outline-action" onClick={() => onOpenDossier?.(active.coach.id)}>{messages.ecosystem.dossier} <Icon name="arrow-right" size={12} /></button>
        <button className="eco-advance" onClick={() => onContact?.(active.coach.id)}><Icon name="chat" size={12} /> {messages.ecosystem.message}</button>
      </div>
    </div>
  )
}

function PhotoMealSheet({ onClose }: { onClose: () => void }) {
  const { updateQuick } = useStore()
  const [portion, setPortion] = useState(100)
  const [protein, setProtein] = useState(30)
  const [veggies, setVeggies] = useState(50)
  const kcal = Math.round(330 * portion / 100 + protein * 4 + veggies * 1.5)
  return createPortal((
    <div className="spec-sheet-backdrop" onClick={onClose}>
      <div className="spec-sheet photo-meal-sheet" onClick={event => event.stopPropagation()} role="dialog" aria-modal="true" aria-label="Estimer un repas avec la photo IA">
        <div className="spec-sheet-handle" />
        <div className="spec-sheet-top"><span>PHOTO IA · ESTIMATION</span><button className="icon-btn" onClick={onClose} aria-label="Fermer"><Icon name="close" size={16} /></button></div>
        <h2>Estimer votre plat</h2>
        <p className="photo-meal-lede">Ajustez les portions, EVA garde une estimation indicative — sans jugement.</p>
        <div className="photo-meal-fake"><span><Icon name="camera" size={18} /> Photo du plat</span><em>Estimation</em></div>
        {[{ label: 'Portion principale', value: portion, set: setPortion, min: 50, max: 180, unit: '%' }, { label: 'Protéines', value: protein, set: setProtein, min: 0, max: 60, unit: 'g' }, { label: 'Légumes', value: veggies, set: setVeggies, min: 0, max: 150, unit: 'g' }].map(control => (
          <label className="photo-meal-control" key={control.label}>
            <span>{control.label}<strong>{control.value}{control.unit}</strong></span>
            <input type="range" min={control.min} max={control.max} step={5} value={control.value} onChange={event => control.set(Number(event.target.value))} />
          </label>
        ))}
        <div className="photo-meal-total"><span>{messages.common.estimate}</span><strong>{kcal} kcal</strong><em>Valeur indicative</em></div>
        <p className="photo-meal-privacy"><Icon name="shield" size={11} /> {messages.ecosystem.photoNote}</p>
        <button className="btn btn-primary checkin-submit" onClick={() => { updateQuick({ calories: kcal, meal: { title: 'Plat photographié', kcal } }); onClose() }}><Icon name="check" size={14} /><span>Enregistrer l’estimation</span></button>
      </div>
    </div>
  ), document.body)
}

export function EcosystemSpec({ program = false, onContactCoach, onExplore, onOpenSettings, onOpenCoach, onOpenDossier, onOpenCarnet, focusCoachId, onFocusHandled }: {
  program?: boolean
  onContactCoach?: (coachId: string) => void
  onExplore?: () => void
  onOpenSettings?: () => void
  onOpenCoach?: (coachId: string) => void
  onOpenDossier?: (coachId: string) => void
  onOpenCarnet?: () => void
  focusCoachId?: string | null
  onFocusHandled?: () => void
}) {
  const { goals, extraCoachIds, goalProgress, advanceGoal, emptyPreview, devices, quick, radarPlans, coachOverrides } = useStore()
  const [selected, setSelected] = useState<number | null>(0)
  const [tab, setTab] = useState<EcoTab>('goals')
  const [quickOpen, setQuickOpen] = useState(false)
  const [photoOpen, setPhotoOpen] = useState(false)
  const [justAdded, setJustAdded] = useState<string | null>(null)
  const radarRef = useRef<HTMLElement>(null)

  const active = useMemo<Active[]>(
    () => emptyPreview ? [] : specActiveCoaches(goals, extraCoachIds, program, coachOverrides),
    [goals, extraCoachIds, program, emptyPreview, coachOverrides],
  )
  const scores = useMemo(() => {
    const out: Record<string, number> = {}
    for (const { coach, secondary } of active) out[coach.id] = scoreFor(coach, Boolean(secondary), goalProgress)
    return out
  }, [active, goalProgress])

  useEffect(() => {
    setSelected(current => {
      if (active.length === 0) return null
      if (current === null || current >= active.length) return 0
      return current
    })
  }, [active.length])

  /* Après une réservation : sélectionner le coach ajouté et amener le radar à l'écran. */
  useEffect(() => {
    if (!focusCoachId) return
    const index = active.findIndex(item => item.coach.id === focusCoachId)
    if (index < 0) return
    setSelected(index)
    setTab('goals')
    setJustAdded(active[index].coach.firstName)
    const scroll = window.setTimeout(() => radarRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 140)
    const release = window.setTimeout(() => onFocusHandled?.(), 1100)
    /* Le message « a rejoint votre radar » garde son propre minuteur,
       même lorsque le focus est relâché par le parent. */
    window.setTimeout(() => setJustAdded(null), 4600)
    return () => {
      window.clearTimeout(scroll)
      window.clearTimeout(release)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusCoachId, active])

  const selectedActive = selected !== null ? active[selected] : active[0]
  const selectedDevice = selectedActive ? devices.find(device => device.domainId === selectedActive.coach.domainId) : undefined

  return (
    <>
      <div className="tab-page spec-eco eco-v3" data-zone="ecosystem">
        <header className="spec-eco-head">
          <div><div className="kicker">{messages.ecosystem.kicker}</div><h1>{program ? messages.ecosystem.team : messages.ecosystem.coaches}</h1></div>
          <div className="spec-eco-head-actions">
            <span className="spec-eco-count">{active.length} suivi{active.length > 1 ? 's' : ''}</span>
            {program && onOpenCarnet && (
              <button className="eco-head-explore eco-head-carnet" onClick={onOpenCarnet} aria-label="Ouvrir le carnet d’évolution">
                <Icon name="edit" size={14} /><span>Carnet</span>
              </button>
            )}
            {!program && <button className="eco-head-explore" onClick={onExplore} aria-label="Explorer les coachs"><Icon name="compass" size={14} /><span>{messages.ecosystem.explore}</span></button>}
          </div>
        </header>

        <section className="eco-team-block" aria-label={program ? 'L’équipe EVOLIA' : 'Vos coachs actifs'}>
          <div className="eco-team-kicker"><span>{program ? 'L’ÉQUIPE EVOLIA' : 'VOS COACHS'}</span><em>Touchez un profil pour ouvrir sa page</em></div>
          <div className="spec-active-coaches eco-team-row">
            {active.map(({ coach }, index) => (
              <button key={coach.id} className={'spec-coach' + (selected === index ? ' sel' : '')} onClick={() => onOpenCoach ? onOpenCoach(coach.id) : setSelected(index)} aria-label={`Ouvrir la page de ${coach.name}`}>
                <span className="spec-coach-photo"><Avatar hue={coach.hue} initials={coach.initials} photo={coach.photo} size={54} /></span>
                <strong>{coach.firstName}</strong>
                <em>{program && coach.id === 'camille' ? 'Référente' : dom(coach.domainId).shortLabel}</em>
              </button>
            ))}
          </div>
        </section>

        <section className="life-radar-card eco-radar-selector" ref={radarRef}>
          <div className="life-radar-top"><span className="kicker">RADAR DE VIE</span><span className="life-radar-count">{active.length} axe{active.length > 1 ? 's' : ''}</span></div>
          {justAdded && (
            <div className="eco-radar-added" role="status">
              <span className="eco-radar-added-ico"><Icon name="check" size={11} /></span>
              <span><strong>{justAdded}</strong> a rejoint votre radar.</span>
            </div>
          )}
          <LifeRadar coaches={active} scores={scores} progress={goalProgress} selected={selected} onSelect={index => setSelected(index)} onExplore={onExplore} />
          {active.length > 0 && (
            <div className="life-radar-legend">
              <span><i className="acq" /> {messages.ecosystem.acq}</span>
              <span><i className="momentum" /> {messages.ecosystem.momentum}</span>
            </div>
          )}
          <p className="life-radar-hint">{active.length ? messages.ecosystem.vertexHint : 'Un coach suffit pour dessiner votre premier axe.'}</p>
        </section>

        {selectedActive ? (
          <section className="eco-single-card" aria-label={`Détail du suivi de ${selectedActive.coach.firstName}`}>
            <div className="eco-single-head">
              <div><span className="kicker">SUIVI SÉLECTIONNÉ</span><h2>{dom(selectedActive.coach.domainId).label} · {selectedActive.coach.firstName}</h2></div>
              <span className="eco-single-objective">{fallbackGoal(selectedActive.coach).objective}</span>
            </div>
            <div className="eco-segmented" role="tablist" aria-label="Détail du suivi">
              {([['goals', messages.ecosystem.goals], ['data', messages.ecosystem.data], ['coach', messages.ecosystem.coach]] as const).map(([id, label]) => (
                <button key={id} role="tab" aria-selected={tab === id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>{label}</button>
              ))}
            </div>
            <div className="eco-tab-body">
              {tab === 'goals' && <div className="eco-bare-goal"><GoalCard active={selectedActive} progress={goalProgress} plan={radarPlans[selectedActive.coach.domainId]} onAdvance={() => advanceGoal(selectedActive.coach.id)} /></div>}
              {tab === 'data' && <DataSourcesTab active={selectedActive} device={selectedDevice} quick={quick} progress={goalProgress} onQuick={() => setQuickOpen(true)} onPhoto={() => setPhotoOpen(true)} onSettings={onOpenSettings} />}
              {tab === 'coach' && <CoachFollowTab active={selectedActive} onOpenDossier={onOpenDossier} onContact={onContactCoach} />}
            </div>
          </section>
        ) : (
          <div className="eco-no-selection"><Icon name="compass" size={20} /><strong>{messages.ecosystem.noSelection}</strong><button className="eco-outline-action" onClick={onExplore}>Explorer les coachs <Icon name="arrow-right" size={12} /></button></div>
        )}
      </div>

      <QuickEntrySheet open={quickOpen} onClose={() => setQuickOpen(false)} program={program} />
      {photoOpen && <PhotoMealSheet onClose={() => setPhotoOpen(false)} />}
    </>
  )
}
