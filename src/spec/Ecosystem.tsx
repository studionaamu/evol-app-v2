import { useEffect, useMemo, useRef, useState } from 'react'
import { Avatar } from '../bits'
import { Icon } from '../Icon'
import { useStore, type SpecDevice, type SpecQuickState } from '../store'
import {
  SPEC_GOALS, SPEC_NEXT_SESSIONS, dom, specActiveCoaches,
  type SpecActiveCoach, type SpecCoach,
} from './data'
import { QuickEntrySheet } from './QuickEntry'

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

const fallbackGoal = (coach: SpecCoach) => SPEC_GOALS[coach.id] ?? {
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
        <strong>Votre équipe<br />est encore vide.</strong>
        <button className="life-empty-cta" onClick={onExplore}>
          Choisir mon premier coach <Icon name="arrow-right" size={13} />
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
        <defs>
          <linearGradient id="gaugeGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FF5B4D" />
            <stop offset="55%" stopColor="#C98AF2" />
            <stop offset="100%" stopColor="#5B6BFF" />
          </linearGradient>
        </defs>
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
      <defs>
        <linearGradient id="doubleGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FF5B4D" />
          <stop offset="50%" stopColor="#C98AF2" />
          <stop offset="100%" stopColor="#5B6BFF" />
        </linearGradient>
      </defs>

      {coaches.map(({ coach }, index) => {
        const isRight = index === 1
        const score = scores[coach.id] ?? 0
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
            <path d={path} pathLength={100} className="life-half-arc" style={{ strokeDasharray: `${score} 100` }} />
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

  return (
    <svg className="life-radar" viewBox={`0 0 ${size} ${viewBoxHeight}`} role="img" aria-label={`Radar de vie sur ${count} suivis`}>
      <defs>
        <linearGradient id="lifeRadarStroke" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FF5B4D" />
          <stop offset="50%" stopColor="#C98AF2" />
          <stop offset="100%" stopColor="#5B6BFF" />
        </linearGradient>
        <linearGradient id="lifeRadarFill" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FF5B4D" stopOpacity="0.09" />
          <stop offset="50%" stopColor="#C98AF2" stopOpacity="0.09" />
          <stop offset="100%" stopColor="#5B6BFF" stopOpacity="0.09" />
        </linearGradient>
      </defs>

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

      <polygon
        points={coaches.map((_, index) => {
          const p = point(index, scoreAt(index))
          return `${p.x},${p.y}`
        }).join(' ')}
        className="life-radar-shape"
        fill="url(#lifeRadarFill)"
        stroke="url(#lifeRadarStroke)"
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
        const shortLabel = sameDomain > 1 ? firstName : domainLabel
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
function GoalCard({ active, progress, onAdvance }: {
  active: Active
  progress: Record<string, number>
  onAdvance: () => void
}) {
  const goal = fallbackGoal(active.coach)
  const done = Math.min(goal.total, progress[active.coach.id] ?? goal.done)
  const pct = Math.round((done / Math.max(1, goal.total)) * 100)
  const complete = done >= goal.total
  const [domainLabel, firstName] = splitLabel(active.coach)
  return (
    <section className="eco-detail-card eco-goal-card" aria-live="polite">
      <div className="eco-card-head">
        <div>
          <span className="eco-card-kicker">OBJECTIF CLÉ</span>
          <h3>{goal.objective}</h3>
        </div>
        <span className="eco-card-count">{done}/{goal.total}</span>
      </div>
      <div className="eco-progress"><i style={{ width: `${pct}%` }} /></div>
      <div className="eco-goal-foot">
        <span>{pct}% · {done}/{goal.total} {goal.unit}</span>
        <button className={'eco-advance' + (complete ? ' done' : '')} onClick={onAdvance} disabled={complete}>
          {complete
            ? <><Icon name="check" size={12} /> Palier atteint</>
            : <>Enregistrer une avancée <Icon name="arrow-right" size={12} /></>}
        </button>
      </div>
      <p className="eco-next-step"><span>Prochain palier</span> {goal.next}</p>
      <p className="eco-card-signature">{domainLabel} · {firstName}</p>
    </section>
  )
}

/* ---- carte 2 : métriques & capteurs du domaine ---- */
function MetricsCard({ active, device, quick, progress, onQuick, onSettings }: {
  active: Active
  device?: SpecDevice
  quick: SpecQuickState
  progress: Record<string, number>
  onQuick: () => void
  onSettings?: () => void
}) {
  const domainId = active.coach.domainId
  const goal = fallbackGoal(active.coach)
  const done = Math.min(goal.total, progress[active.coach.id] ?? goal.done)
  const tasksDone = quick.tasks.filter(task => task.done).length
  const connected = Boolean(device?.connected)
  const manual = domainId === 'organisation'
  const sleep = (() => {
    const h = Math.floor(quick.sleepHours)
    const m = Math.round((quick.sleepHours - h) * 60)
    return `${h} h ${String(m).padStart(2, '0')}`
  })()

  return (
    <section className="eco-detail-card eco-metrics-card">
      <div className="eco-card-head">
        <div>
          <span className="eco-card-kicker">MÉTRIQUES & CAPTEURS</span>
          <h3>Les repères de votre {dom(domainId).shortLabel.toLowerCase()}</h3>
        </div>
        {connected ? <span className="eco-live"><i /> Connecté</span> : null}
      </div>

      {(connected || manual) ? (
        <>
          <div className="eco-device-row">
            <span className="eco-device-ico"><Icon name={manual ? 'hand' : device?.icon ?? 'watch'} size={18} /></span>
            <div>
              <strong>{manual ? 'Aucun objet requis' : device?.name}</strong>
              <span>{manual ? 'Vos saisies manuelles suffisent.' : device?.detail}</span>
            </div>
            <em className={connected ? 'on' : ''}>{manual ? 'Manuel' : connected ? 'Synchronisé' : 'À connecter'}</em>
          </div>

          <div className="eco-metrics-grid">
            {domainId === 'sport' && (
              <>
                <div className="eco-metric"><span><Icon name="activity" size={15} /></span><strong>8 420</strong><em>pas aujourd’hui</em></div>
                <div className="eco-metric"><span><Icon name="calendar" size={15} /></span><strong>{done}/{goal.total}</strong><em>séances cette semaine</em></div>
                <div className="eco-metric"><span><Icon name="heart" size={15} /></span><strong>58 <small>bpm</small></strong><em>fréquence au repos</em></div>
              </>
            )}
            {domainId === 'nutrition' && (
              <>
                <div className="eco-metric"><span><Icon name="scale" size={15} /></span><strong>68,4 <small>kg</small></strong><em>poids du matin</em></div>
                <div className="eco-metric"><span><Icon name="heart" size={15} /></span><strong>21 <small>%</small></strong><em>masse grasse</em></div>
                <div className="eco-metric"><span><Icon name="activity" size={15} /></span><strong>31,8 <small>kg</small></strong><em>masse musculaire</em></div>
                <div className="eco-metric"><span><Icon name="heart" size={15} /></span><strong>{quick.hydration}<small>/8</small></strong><em>verres d’eau</em></div>
                <div className="eco-metric"><span><Icon name="camera" size={15} /></span><strong>{quick.calories.toLocaleString('fr-FR')}</strong><em>kcal estimées · photo IA</em></div>
              </>
            )}
            {domainId === 'mental' && (
              <>
                <div className="eco-metric"><span><Icon name="moon" size={15} /></span><strong>{sleep}</strong><em>sommeil cette nuit</em></div>
                <div className="eco-metric"><span><Icon name="sparkle" size={15} /></span><strong>{quick.mood ?? '—'}<small>/5</small></strong><em>humeur du jour</em></div>
                <div className="eco-metric"><span><Icon name="heart" size={15} /></span><strong>62 <small>ms</small></strong><em>variabilité cardiaque</em></div>
                <div className="eco-metric"><span><Icon name="activity" size={15} /></span><strong>{quick.energy ?? '—'}<small>/5</small></strong><em>énergie ressentie</em></div>
              </>
            )}
            {domainId === 'organisation' && (
              <>
                <div className="eco-metric"><span><Icon name="check" size={15} /></span><strong>{tasksDone}/{quick.tasks.length}</strong><em>tâches tenues</em></div>
                <div className="eco-metric"><span><Icon name="sparkle" size={15} /></span><strong>{quick.mood ?? '—'}<small>/5</small></strong><em>clarté mentale</em></div>
              </>
            )}
          </div>
          <button className="eco-text-action" onClick={onQuick}>
            <Icon name="plus" size={13} /> Compléter une donnée à la main
          </button>
        </>
      ) : (
        <div className="eco-sensor-empty">
          <span className="eco-sensor-empty-ico"><Icon name={domainId === 'nutrition' ? 'scale' : 'watch'} size={21} /></span>
          <strong>Aucun capteur connecté pour ce domaine.</strong>
          <p>Connectez votre montre ou votre balance pour remplir ces repères automatiquement. La saisie manuelle reste disponible.</p>
          <div className="eco-sensor-actions">
            {onSettings && <button className="eco-outline-action" onClick={onSettings}>Connecter dans Réglages <Icon name="arrow-right" size={13} /></button>}
            <button className="eco-text-action" onClick={onQuick}>Saisir à la main</button>
          </div>
        </div>
      )}
    </section>
  )
}

/* ---- carte 3 : régularité sur 7 jours & contact ---- */
function RegularityCard({ active, score, onContact }: {
  active: Active
  score: number
  onContact?: (coachId: string) => void
}) {
  const [domainLabel, firstName] = splitLabel(active.coach)
  const base = Math.max(0, Math.min(1, score / 100))
  const values = [0.58, 0.82, 0.35, 0.92, 0.62, 0.88, 0.74]
    .map((value, index) => Math.round(Math.min(1, 0.18 + value * 0.5 + base * 0.12 + (index === 6 ? 0.03 : 0)) * 100))
  const activeDays = values.filter(value => value >= 55).length
  const nextSession = SPEC_NEXT_SESSIONS[active.coach.id]
  const labels = ['L', 'M', 'M', 'J', 'V', 'S', 'D']

  return (
    <section className="eco-detail-card eco-regularity-card">
      <div className="eco-card-head">
        <div>
          <span className="eco-card-kicker">RÉGULARITÉ SUR 7 JOURS</span>
          <h3>{activeDays} jours actifs cette semaine</h3>
        </div>
        <span className="eco-card-count">{activeDays}/7</span>
      </div>
      <div className="eco-week" role="img" aria-label={`${activeDays} jours actifs sur les 7 derniers jours`}>
        {values.map((value, index) => (
          <div className={'eco-day' + (index === 6 ? ' today' : '')} key={labels[index] + index}>
            <span className="eco-day-track"><i style={{ height: `${value}%` }} /></span>
            <em>{labels[index]}</em>
          </div>
        ))}
      </div>
      <div className="eco-regularity-meta">
        <span><Icon name="calendar" size={12} /> {nextSession ? `${nextSession.date} · ${nextSession.time}` : 'Prochain rendez-vous à planifier'}</span>
        <span>{domainLabel} · {firstName}</span>
      </div>
      {onContact && (
        <button className="eco-contact-action" onClick={() => onContact(active.coach.id)}>
          <Icon name="chat" size={14} /> Contacter {firstName} dans Messages <Icon name="arrow-right" size={13} />
        </button>
      )}
    </section>
  )
}

export function EcosystemSpec({ program = false, onContactCoach, onExplore, onOpenSettings }: {
  program?: boolean
  onContactCoach?: (coachId: string) => void
  onExplore?: () => void
  onOpenSettings?: () => void
}) {
  const { goals, extraCoachIds, goalProgress, advanceGoal, emptyPreview, devices, quick } = useStore()
  const [selected, setSelected] = useState<number | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)
  const [quickOpen, setQuickOpen] = useState(false)
  const [radarDocked, setRadarDocked] = useState(false)
  const [radarHeight, setRadarHeight] = useState(0)
  const radarRef = useRef<HTMLElement>(null)
  const detailRef = useRef<HTMLElement>(null)
  const switcherRef = useRef<HTMLElement>(null)
  const swipeRef = useRef<HTMLDivElement>(null)

  const active = useMemo<Active[]>(
    () => emptyPreview ? [] : specActiveCoaches(goals, extraCoachIds, program),
    [goals, extraCoachIds, program, emptyPreview],
  )

  const scores = useMemo(() => {
    const out: Record<string, number> = {}
    for (const { coach, secondary } of active) out[coach.id] = scoreFor(coach, Boolean(secondary), goalProgress)
    return out
  }, [active, goalProgress])

  useEffect(() => {
    setSelected(current => {
      if (active.length === 0) return null
      return current === null || current >= active.length ? null : current
    })
    if (active.length === 0) setDetailOpen(false)
  }, [active.length])

  useEffect(() => {
    if (selected === null) setDetailOpen(false)
  }, [selected])

  useEffect(() => {
    if (!detailOpen) return
    const raf = requestAnimationFrame(() => {
      const detail = detailRef.current
      const switcher = switcherRef.current
      const scroller = detail?.closest<HTMLElement>('.tab-content')
      if (!detail || !scroller) return
      const target = switcher
        ? scroller.scrollTop + switcher.getBoundingClientRect().top - 8
        : scroller.scrollTop + detail.getBoundingClientRect().top - 64
      scroller.scrollTo({
        top: Math.max(0, target),
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      })
    })
    return () => cancelAnimationFrame(raf)
  }, [detailOpen])

  useEffect(() => {
    if (!detailOpen || selected === null) return
    const rail = swipeRef.current
    const slide = rail?.children[selected] as HTMLElement | undefined
    if (!rail || !slide) return
    const target = slide.offsetLeft - rail.offsetLeft
    if (Math.abs(rail.scrollLeft - target) > 6) {
      rail.scrollTo({ left: target, behavior: 'smooth' })
    }
  }, [detailOpen, selected])

  useEffect(() => {
    if (!detailOpen) {
      setRadarDocked(false)
      return
    }
    const card = radarRef.current
    const scroller = detailRef.current?.closest<HTMLElement>('.tab-content')
    if (!card || !scroller) return
    const measure = () => {
      setRadarHeight(card.getBoundingClientRect().height)
      setRadarDocked(card.getBoundingClientRect().top <= 65)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(card)
    scroller.addEventListener('scroll', measure, { passive: true })
    window.addEventListener('resize', measure)
    return () => {
      observer.disconnect()
      scroller.removeEventListener('scroll', measure)
      window.removeEventListener('resize', measure)
    }
  }, [detailOpen, active.length])

  const selectedActive = selected !== null ? active[selected] : null

  const openCoachDetail = (index: number) => {
    setSelected(index)
    setDetailOpen(true)
  }

  const closeDetail = () => {
    setDetailOpen(false)
    setSelected(null)
    const scroller = detailRef.current?.closest<HTMLElement>('.tab-content')
    requestAnimationFrame(() => scroller?.scrollTo({
      top: 0,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    }))
  }

  const syncFromSwipe = () => {
    const rail = swipeRef.current
    if (!rail) return
    const slides = Array.from(rail.children) as HTMLElement[]
    let nearest = 0
    let distance = Number.POSITIVE_INFINITY
    slides.forEach((slide, index) => {
      const next = Math.abs(slide.offsetLeft - rail.offsetLeft - rail.scrollLeft)
      if (next < distance) { distance = next; nearest = index }
    })
    if (nearest !== selected && nearest < active.length) {
      setSelected(nearest)
      setDetailOpen(true)
    }
  }

  return (
    <>
      <div className="tab-page spec-eco" data-zone="ecosystem">
        <header className="spec-eco-head">
          <div>
            <div className="kicker">ÉCOSYSTÈME</div>
            <h1>{program ? 'L’équipe EVOLIA' : 'Vos coachs'}</h1>
          </div>
          <span className="spec-eco-count">{active.length} suivi{active.length > 1 ? 's' : ''}</span>
        </header>

        <div className="spec-active-coaches" aria-label={program ? 'Votre équipe pluridisciplinaire' : 'Vos coachs actifs'}>
          {active.map(({ coach }, index) => (
            <button
              key={coach.id}
              className={'spec-coach' + (selected === index ? ' sel' : '')}
              onClick={() => openCoachDetail(index)}
              aria-expanded={detailOpen && selected === index}
              aria-controls="eco-detail"
              aria-label={`${dom(coach.domainId).label} avec ${coach.firstName}`}
            >
              <span className="spec-coach-photo">
                <Avatar hue={coach.hue} initials={coach.initials} photo={coach.photo} size={54} />
              </span>
              <strong>{coach.firstName}</strong>
              <em>{program ? (coach.id === 'camille' ? 'Référente' : dom(coach.domainId).shortLabel) : dom(coach.domainId).shortLabel}</em>
            </button>
          ))}
        </div>

        {program && (
          <div className="evol-team">
            {active.map(({ coach }) => (
              <div className="evol-team-row" key={coach.id}>
                <span className="evol-team-name">
                  <strong>{coach.name}</strong>
                  {coach.id === 'camille' && <span className="evol-team-badge">Référente</span>}
                </span>
                <span>{coach.role}</span>
              </div>
            ))}
          </div>
        )}

        <section ref={radarRef} className={'life-radar-card' + (detailOpen ? ' docked' : '')}>
          <div className="life-radar-top">
            <span className="kicker">RADAR DE VIE</span>
            <div className="life-radar-tools">
              <span className="life-radar-count">{active.length} axe{active.length > 1 ? 's' : ''}</span>
              {detailOpen && (
                <button className="life-radar-close" onClick={closeDetail} aria-label="Fermer le détail du coach">
                  <Icon name="close" size={13} />
                </button>
              )}
            </div>
          </div>
          <LifeRadar
            coaches={active}
            scores={scores}
            progress={goalProgress}
            selected={selected}
            onSelect={openCoachDetail}
            onExplore={onExplore}
          />
          {active.length === 0 ? (
            <p className="life-radar-hint">Un coach suffit pour dessiner votre premier axe.</p>
          ) : detailOpen && selectedActive ? (
            <p className="life-radar-hint">Détail du suivi ouvert ci-dessous · le radar reste votre vue d’ensemble.</p>
          ) : (
            <p className="life-radar-hint">Touchez un coach ou un sommet pour dérouler son suivi.</p>
          )}
        </section>

        {active.length > 0 && (
          <nav ref={switcherRef} className="eco-switcher" aria-label="Changer de domaine">
            <div className="eco-switcher-track">
              {active.map(({ coach }, index) => {
                const goal = fallbackGoal(coach)
                const done = Math.min(goal.total, goalProgress[coach.id] ?? goal.done)
                const pct = Math.round((done / Math.max(1, goal.total)) * 100)
                const sameDomain = active.filter(item => item.coach.domainId === coach.domainId).length > 1
                return (
                  <button
                    key={coach.id}
                    className={'eco-switch-pill' + (selected === index ? ' on' : '')}
                    onClick={() => openCoachDetail(index)}
                    aria-current={selected === index ? 'true' : undefined}
                    aria-controls="eco-detail"
                  >
                    <span>{sameDomain ? coach.firstName : dom(coach.domainId).shortLabel}</span>
                    <b>{pct}%</b>
                  </button>
                )
              })}
            </div>
          </nav>
        )}

        {detailOpen && selectedActive && (
          <section
            ref={detailRef}
            className="eco-detail"
            id="eco-detail"
            style={{ paddingTop: radarDocked ? radarHeight + 16 : undefined }}
            aria-label={`Détail du suivi ${dom(selectedActive.coach.domainId).label} avec ${selectedActive.coach.firstName}`}
          >
            <div className="eco-detail-head">
              <div>
                <span className="kicker">DÉTAIL DU SUIVI</span>
                <h2>{dom(selectedActive.coach.domainId).label} · {selectedActive.coach.firstName}</h2>
              </div>
              <button className="icon-btn" onClick={closeDetail} aria-label="Fermer le détail">
                <Icon name="close" size={16} />
              </button>
            </div>
            <div ref={swipeRef} className="eco-swipe" onScroll={syncFromSwipe} aria-label="Balayer pour changer de domaine">
              {active.map(item => {
                const device = devices.find(candidate => candidate.domainId === item.coach.domainId)
                return (
                  <div className="eco-slide" key={item.coach.id} aria-label={`${dom(item.coach.domainId).label} avec ${item.coach.firstName}`}>
                    <GoalCard
                      active={item}
                      progress={goalProgress}
                      onAdvance={() => advanceGoal(item.coach.id)}
                    />
                    <MetricsCard
                      active={item}
                      device={device}
                      quick={quick}
                      progress={goalProgress}
                      onQuick={() => setQuickOpen(true)}
                      onSettings={onOpenSettings}
                    />
                    <RegularityCard
                      active={item}
                      score={scores[item.coach.id] ?? 0}
                      onContact={(coachId) => onContactCoach?.(coachId)}
                    />
                  </div>
                )
              })}
            </div>
          </section>
        )}
      </div>

      <QuickEntrySheet open={quickOpen} onClose={() => setQuickOpen(false)} program={program} />
    </>
  )
}
