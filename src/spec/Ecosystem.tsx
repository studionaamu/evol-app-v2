import { useEffect, useMemo, useRef, useState } from 'react'
import { Avatar } from '../bits'
import { Icon } from '../Icon'
import { useStore } from '../store'
import {
  SPEC_DOMAINS, SPEC_EVOLIA_TEAM, SPEC_EXTRA_COACHES, SPEC_GOALS, coachFor, dom,
  type SpecCoach, type SpecDomainId,
} from './data'
import { DomainPage } from './Domain'

/* ============================================================
   ÉCOSYSTÈME — coachs actifs, radar adaptatif et inspecteur
   d’objectifs. Le radar ne navigue plus : il sélectionne un axe.
   ============================================================ */

type Active = { coach: SpecCoach; secondary: boolean }

const EXTRA_KEY = 'evol-v1-extra-coaches'
const scoreFor = (coach: SpecCoach, secondary: boolean) => {
  const base = dom(coach.domainId).acquired
  return Math.max(28, Math.min(96, secondary ? base - 7 : base))
}

function initialExtras(): string[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(EXTRA_KEY)
    const parsed = raw ? JSON.parse(raw) : null
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : []
  } catch {
    return []
  }
}

const splitLabel = (coach: SpecCoach) => [coach.id === 'camille' ? 'Parcours' : dom(coach.domainId).shortLabel, coach.firstName]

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
      const k = Math.min(1, (now - start) / 520)
      const ease = 1 - Math.pow(1 - k, 3)
      const next: Record<string, number> = {}
      for (const id of Object.keys(targets)) {
        next[id] = (from[id] ?? 0) + ((targets[id] ?? 0) - (from[id] ?? 0)) * ease
      }
      setValues(next)
      if (k < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    /* repli si l’onglet est en arrière-plan (requestAnimationFrame suspendu) */
    const fallback = setTimeout(() => setValues(targets), 560)
    return () => { cancelAnimationFrame(raf); clearTimeout(fallback) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  return values
}

/* ---- 1 suivi : anneau dédié ---- */
function SingleGauge({ coach, selected, onSelect }: { coach: SpecCoach; selected: boolean; onSelect: () => void }) {
  const score = scoreFor(coach, false)
  const radius = 84
  const circumference = 2 * Math.PI * radius
  const [domainLabel, firstName] = splitLabel(coach)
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
        <circle cx="110" cy="110" r={radius} className="life-gauge-track" />
        <circle
          cx="110" cy="110" r={radius}
          className="life-gauge-arc"
          strokeDasharray={`${(circumference * score) / 100} ${circumference}`}
          transform="rotate(-90 110 110)"
        />
        <text x="110" y="108" textAnchor="middle" className="life-gauge-score">{score}</text>
        <text x="110" y="130" textAnchor="middle" className="life-gauge-unit">sur 100</text>
      </svg>
      <span className="life-gauge-label">{domainLabel} · {firstName}</span>
    </button>
  )
}

/* ---- 2 suivis : axe bipolaire ---- */
function BipolarAxis({ coaches, selected, onSelect }: {
  coaches: Active[]
  selected: number | null
  onSelect: (index: number) => void
}) {
  return (
    <div className="life-bipolar">
      {coaches.map(({ coach, secondary }, index) => {
        const score = scoreFor(coach, secondary)
        const [domainLabel, firstName] = splitLabel(coach)
        return (
          <button
            key={coach.id}
            className={'life-pole' + (index === 1 ? ' right' : '') + (selected === index ? ' sel' : '')}
            onClick={() => onSelect(index)}
            aria-label={`Inspecter l’objectif ${domainLabel} de ${firstName}`}
          >
            <span className="life-pole-score">{score}</span>
            <span className="life-pole-name">{domainLabel} · {firstName}</span>
          </button>
        )
      })}
      <span className="life-axis" aria-hidden>
        <i style={{ left: `${scoreFor(coaches[0].coach, coaches[0].secondary)}%` }} />
        <i style={{ left: `${scoreFor(coaches[1].coach, coaches[1].secondary)}%` }} />
      </span>
    </div>
  )
}

/* ---- 3 suivis et plus : polygone à N sommets ---- */
function PolygonRadar({ coaches, selected, onSelect, bump }: {
  coaches: Active[]
  selected: number | null
  onSelect: (index: number) => void
  bump: Record<string, number>
}) {
  const size = 340
  const cx = size / 2
  const cy = size / 2
  const radius = 98
  const count = coaches.length
  const angles = coaches.map((_, index) => (-90 + (index * 360) / count) * Math.PI / 180)
  const animated = useTween(bump)
  const point = (index: number, percent: number) => ({
    x: cx + Math.cos(angles[index]) * (radius * Math.min(100, percent)) / 100,
    y: cy + Math.sin(angles[index]) * (radius * Math.min(100, percent)) / 100,
  })
  const scoreAt = (index: number) => {
    const { coach, secondary } = coaches[index]
    return scoreFor(coach, secondary) + (animated[coach.id] ?? 0)
  }

  return (
    <svg className="life-radar" viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`Radar de vie sur ${count} suivis`}>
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
              aria-label={`Inspecter l’axe ${dom(coach.domainId).label}`}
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
        const lx = cx + Math.cos(angle) * (radius + 27)
        const ly = cy + Math.sin(angle) * (radius + 27)
        const anchor = Math.cos(angle) > 0.35 ? 'start' : Math.cos(angle) < -0.35 ? 'end' : 'middle'
        const above = Math.sin(angle) < -0.4
        const [domainLabel, firstName] = splitLabel(coach)
        return (
          <g
            key={'label-' + coach.id}
            className={'life-radar-label-group' + (selected === index ? ' sel' : '')}
            onClick={() => onSelect(index)}
            role="button"
            aria-label={`Inspecter ${domainLabel} · ${firstName}`}
          >
            <text x={lx} y={ly + (above ? -6 : 0)} textAnchor={anchor} className="life-radar-label">
              <tspan x={lx}>{domainLabel}</tspan>
              <tspan x={lx} dy="11" className="life-radar-sublabel">{firstName}</tspan>
            </text>
          </g>
        )
      })}
    </svg>
  )
}

function LifeRadar({ coaches, selected, onSelect, bump }: {
  coaches: Active[]
  selected: number | null
  onSelect: (index: number) => void
  bump: Record<string, number>
}) {
  if (coaches.length === 1) {
    return <SingleGauge coach={coaches[0].coach} selected={selected === 0} onSelect={() => onSelect(0)} />
  }
  if (coaches.length === 2) return <BipolarAxis coaches={coaches} selected={selected} onSelect={onSelect} />
  return <PolygonRadar coaches={coaches} selected={selected} onSelect={onSelect} bump={bump} />
}

/* ---- inspecteur compact : objectif clé du domaine ---- */
function GoalInspector({ active, checks, onValidate }: {
  active: Active
  checks: number
  onValidate: () => void
}) {
  const goal = SPEC_GOALS[active.coach.id] ?? { objective: 'Avancer à votre rythme', done: 1, total: 3, unit: 'étapes' }
  const done = Math.min(goal.total, goal.done + checks)
  const pct = Math.round((done / goal.total) * 100)
  const complete = done >= goal.total
  const [domainLabel, firstName] = splitLabel(active.coach)
  return (
    <div className="life-inspect" aria-live="polite">
      <div className="life-inspect-top">
        <span className="life-inspect-axis">{domainLabel} · {firstName}</span>
        <span className="life-inspect-count">{done}/{goal.total}</span>
      </div>
      <strong>{goal.objective}</strong>
      <div className="life-inspect-bar"><i style={{ width: `${pct}%` }} /></div>
      <div className="life-inspect-foot">
        <span>{done}/{goal.total} {goal.unit}</span>
        <button className={'life-inspect-btn' + (complete ? ' done' : '')} onClick={onValidate} disabled={complete}>
          {complete ? <><Icon name="check" size={12} /> Objectif atteint</> : <>Valider l’étape <Icon name="arrow-right" size={12} /></>}
        </button>
      </div>
    </div>
  )
}

export function EcosystemSpec({ program = false, onContactCoach }: {
  program?: boolean
  onContactCoach?: (coachId: string) => void
}) {
  const { goals } = useStore()
  const [extras, setExtras] = useState<string[]>(initialExtras)
  const [openDomain, setOpenDomain] = useState<SpecDomainId | null>(null)
  const [selected, setSelected] = useState<number | null>(0)
  const [checks, setChecks] = useState<Record<string, number>>({})

  useEffect(() => {
    try { window.localStorage.setItem(EXTRA_KEY, JSON.stringify(extras)) } catch { /* stockage indisponible */ }
  }, [extras])

  const domains = useMemo<SpecDomainId[]>(() => {
    const valid = goals.filter((goal): goal is SpecDomainId => SPEC_DOMAINS.some(domain => domain.id === goal))
    return valid.length > 0 ? valid : ['sport', 'mental']
  }, [goals])

  const active = useMemo<Active[]>(() => {
    if (program) return SPEC_EVOLIA_TEAM.map(member => ({ coach: member.coach, secondary: !member.referent }))
    return [
      ...domains.map(domainId => ({ coach: coachFor(domainId), secondary: false })),
      ...extras
        .map(id => SPEC_EXTRA_COACHES.find(coach => coach.id === id))
        .filter((coach): coach is SpecCoach => Boolean(coach) && domains.includes(coach!.domainId))
        .map(coach => ({ coach, secondary: true })),
    ]
  }, [domains, extras, program])

  const bump = useMemo(() => {
    const out: Record<string, number> = {}
    for (const { coach } of active) out[coach.id] = (checks[coach.id] ?? 0) * 7
    return out
  }, [active, checks])

  useEffect(() => {
    setSelected(current => (current === null || current >= active.length ? 0 : current))
  }, [active.length])

  const followedIds = active.map(item => item.coach.id)
  const selectedActive = selected !== null ? active[selected] : null

  const toggleExtra = (coachId: string) => {
    setExtras(current => current.includes(coachId) ? current.filter(id => id !== coachId) : [...current, coachId])
  }

  const openCoachPage = (coach: SpecCoach) => {
    if (program) {
      const index = active.findIndex(item => item.coach.id === coach.id)
      if (index >= 0) setSelected(index)
      return
    }
    setOpenDomain(coach.domainId)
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
              onClick={() => openCoachPage(coach)}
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
            {SPEC_EVOLIA_TEAM.map(member => (
              <div className="evol-team-row" key={member.coach.id}>
                <span className="evol-team-name">
                  <strong>{member.coach.name}</strong>
                  {member.referent && <span className="evol-team-badge">Référente</span>}
                </span>
                <span>{member.role}</span>
              </div>
            ))}
          </div>
        )}

        <section className="life-radar-card">
          <div className="life-radar-top">
            <span className="kicker">RADAR DE VIE</span>
            <span className="life-radar-count">{active.length} axe{active.length > 1 ? 's' : ''}</span>
          </div>
          <LifeRadar
            coaches={active}
            selected={selected}
            onSelect={index => setSelected(index)}
            bump={bump}
          />
          {selectedActive ? (
            <GoalInspector
              active={selectedActive}
              checks={checks[selectedActive.coach.id] ?? 0}
              onValidate={() => setChecks(current => ({
                ...current,
                [selectedActive.coach.id]: (current[selectedActive.coach.id] ?? 0) + 1,
              }))}
            />
          ) : (
            <p className="life-radar-hint">Touchez un sommet pour afficher son objectif clé.</p>
          )}
        </section>
      </div>

      {openDomain && (
        <DomainPage
          domainId={openDomain}
          followedIds={followedIds}
          onBack={() => setOpenDomain(null)}
          onContact={(coachId) => { setOpenDomain(null); onContactCoach?.(coachId) }}
          onToggleFollow={toggleExtra}
        />
      )}
    </>
  )
}
