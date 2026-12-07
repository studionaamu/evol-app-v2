import {
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react'
import { Icon } from '../Icon'
import { cssVariables, tokens } from '../design/tokens'
import { DOMAINS, metricsForDomain, primaryMetricsForDomain } from '../config/metrics'
import { DOMAIN_PACKS } from '../config/packs'
import {
  MOCK_COACHES_BY_DOMAIN,
  MOCK_ENTRIES,
  MOCK_GOALS,
  MOCK_INACTIVE_DOMAIN,
  MOCK_REPORTS,
  MOCK_TODAY,
  MOCK_TODAY_ACTIONS,
} from '../data/mock'
import { buildRadarScores, entriesForDomain, type RadarDatum } from '../lib/radar'
import { dailyPhrase, stateMessage } from '../content/messages'
import type {
  DomainId,
  DomainState,
  EntryRecord,
  EvolCoach,
  MetricDef,
  MetricValue,
  TodayAction,
} from '../types/evol'

const stateLabels: Record<DomainState, string> = {
  active: 'Actif',
  calm: 'Calme',
  paused: 'En pause',
  resume: 'Reprise',
}

const stateClasses: Record<DomainState, string> = {
  active: 'is-active',
  calm: 'is-calm',
  paused: 'is-paused',
  resume: 'is-resume',
}

function greeting(): string {
  const hour = new Date().getHours()
  if (hour < 12) return 'Bonjour'
  if (hour < 18) return 'Bel après-midi'
  return 'Bonsoir'
}

function dateLine(): string {
  return new Date().toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
}

function coachFor(domainId: DomainId): EvolCoach {
  return MOCK_COACHES_BY_DOMAIN[domainId]
}

function latestEntry(entries: EntryRecord[], metricId: string): EntryRecord | undefined {
  return entries
    .filter(entry => entry.metricId === metricId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]
}

function numberValue(value: MetricValue | undefined): number | null {
  if (typeof value === 'number') return value
  if (typeof value === 'boolean') return value ? 1 : 0
  if (Array.isArray(value)) return value.length
  return null
}

function unitLabel(unit: string | undefined, value: number): string {
  if (!unit) return ''
  const countable = ['séance', 'repas', 'action', 'verre']
  return countable.includes(unit) && value > 1 && !unit.endsWith('s') ? `${unit}s` : unit
}

function displayValue(metric: MetricDef, value: MetricValue | undefined): string {
  if (value === undefined) return 'Non renseigné'
  if (Array.isArray(value)) return `${value.length} ${unitLabel(metric.unit, value.length)}`.trim()
  if (typeof value === 'boolean') return value ? 'Fait' : 'Non'
  if (metric.unit === '/5') return `${value}/5`
  if (metric.unit === '/10') return `${value}/10`
  const unit = typeof value === 'number' ? unitLabel(metric.unit, value) : metric.unit
  const formatted = typeof value === 'number'
    ? value.toLocaleString('fr-FR', { maximumFractionDigits: 2 })
    : String(value)
  return `${formatted}${unit ? ` ${unit}` : ''}`
}

function trendValues(entries: EntryRecord[], metricId: string): number[] {
  return entries
    .filter(entry => entry.metricId === metricId)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .slice(-7)
    .map(entry => numberValue(entry.value) ?? 0)
}

function domainMetric(domainId: DomainId): MetricDef | undefined {
  return primaryMetricsForDomain(domainId)[0]
}

function domainMetricValue(entries: EntryRecord[], domainId: DomainId): string {
  const metric = domainMetric(domainId)
  if (!metric) return '—'
  return displayValue(metric, latestEntry(entries, metric.id)?.value)
}

function domainGoal(domainId: DomainId) {
  return MOCK_GOALS.find(goal => goal.domainId === domainId)
}

/* ---------- primitives ---------- */

export function CoachAvatar({
  coach,
  size = 48,
}: {
  coach: EvolCoach
  size?: number
}) {
  return (
    <span className="v2-avatar" style={{ width: size, height: size }}>
      <img src={coach.photo} alt={coach.name} loading="lazy" />
    </span>
  )
}

export function StatePill({ state }: { state: DomainState }) {
  return (
    <span className={`v2-state-pill ${stateClasses[state]}`}>
      <i aria-hidden />
      {stateLabels[state]}
    </span>
  )
}

export function ProgressBar({ value, label }: { value: number; label?: string }) {
  return (
    <div className="v2-progress">
      {label && <div className="v2-progress-label"><span>{label}</span><strong>{Math.round(value)} %</strong></div>}
      <div className="v2-progress-track" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value)} aria-label={label ?? 'Progression'}>
        <i style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
      </div>
    </div>
  )
}

export function StateMessage({ children, onClose }: { children: ReactNode; onClose?: () => void }) {
  return (
    <div className="v2-state-message">
      <Icon name="sparkle" size={13} />
      <p>{children}</p>
      {onClose && <button type="button" onClick={onClose} aria-label="Fermer le message"><Icon name="close" size={12} /></button>}
    </div>
  )
}

export function IntegrationConnectCard({
  connected,
  onConnect,
}: {
  connected: boolean
  onConnect: () => void
}) {
  return (
    <div className={`v2-integration ${connected ? 'is-connected' : ''}`}>
      <div className="v2-integration-icon"><Icon name="activity" size={18} /></div>
      <div>
        <strong>{connected ? 'Montre connectée' : 'Connecter ma montre'}</strong>
        <p>{connected ? 'Lecture seule · révocable à tout moment' : 'Sommeil, fréquence cardiaque et activité.'}</p>
      </div>
      <button type="button" className="v2-btn v2-btn-ghost v2-btn-sm" onClick={onConnect}>
        {connected ? 'Gérer' : 'Connecter'}
      </button>
    </div>
  )
}

export function EmptyState({
  title,
  body,
  actionLabel,
  onAction,
}: {
  title: string
  body: string
  actionLabel?: string
  onAction?: () => void
}) {
  return (
    <div className="v2-empty">
      <span className="v2-empty-icon"><Icon name="sparkle" size={20} /></span>
      <strong>{title}</strong>
      <p>{body}</p>
      {actionLabel && onAction && <button type="button" className="v2-btn v2-btn-soft" onClick={onAction}>{actionLabel}</button>}
    </div>
  )
}

/* ---------- radar ---------- */

export function RadarChart({
  data,
  onSelect,
  selectedDomainId,
}: {
  data: RadarDatum[]
  onSelect?: (domainId: DomainId) => void
  selectedDomainId?: DomainId | null
}) {
  const cx = 150
  const cy = 132
  const radius = 91
  const n = Math.max(data.length, 1)
  const point = (index: number, value: number) => {
    const angle = -Math.PI / 2 + (index * Math.PI * 2) / n
    return [cx + Math.cos(angle) * value, cy + Math.sin(angle) * value] as const
  }
  const ring = (fraction: number) => data.map((_, index) => point(index, radius * fraction).join(',')).join(' ')
  const polygon = (key: 'acquired' | 'momentum') => data.map((datum, index) => point(index, (datum[key] / 100) * radius).join(',')).join(' ')

  return (
    <div className="v2-radar-wrap">
      <svg viewBox="0 0 300 275" className="v2-radar" role="img" aria-label="Radar de vie à cinq domaines">
        <defs>
          <linearGradient id="v2RadarFill" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={tokens.color.radar.warm} stopOpacity=".24" />
            <stop offset="48%" stopColor={tokens.color.radar.violet} stopOpacity=".18" />
            <stop offset="100%" stopColor={tokens.color.radar.cool} stopOpacity=".16" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75, 1].map(fraction => <polygon key={fraction} points={ring(fraction)} className="v2-radar-ring" />)}
        {data.map((datum, index) => {
          const [x, y] = point(index, radius)
          return (
            <line
              key={datum.domain.id}
              x1={cx}
              y1={cy}
              x2={x}
              y2={y}
              className={'v2-radar-axis' + (selectedDomainId === datum.domain.id ? ' is-selected' : '')}
            />
          )
        })}
        <polygon points={polygon('acquired')} className="v2-radar-acquired" />
        <polygon points={polygon('momentum')} className="v2-radar-momentum" />
        <polygon points={polygon('momentum')} className="v2-radar-fill" />
        {data.map((datum, index) => {
          const [x, y] = point(index, radius)
          const [lx, ly] = point(index, radius + 27)
          return (
            <g
              key={datum.domain.id}
              className={'v2-radar-node' + (selectedDomainId === datum.domain.id ? ' is-selected' : '')}
              onClick={() => onSelect?.(datum.domain.id)}
              onKeyDown={event => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  onSelect?.(datum.domain.id)
                }
              }}
              tabIndex={0}
              role="button"
              aria-label={`Ouvrir ${datum.domain.label}`}
            >
              <circle cx={x} cy={y} r="15" className="v2-radar-hit" />
              <circle cx={x} cy={y} r="4" className="v2-radar-dot" />
              <text x={lx} y={ly} textAnchor="middle" dominantBaseline="middle" className="v2-radar-label">
                {datum.domain.shortLabel}
              </text>
            </g>
          )
        })}
      </svg>
      <details className="v2-radar-table">
        <summary>Voir les scores du radar</summary>
        <table>
          <thead><tr><th>Domaine</th><th>Acquis</th><th>Élan</th><th>État</th></tr></thead>
          <tbody>
            {data.map(datum => (
              <tr key={datum.domain.id}>
                <td>{datum.domain.label}</td>
                <td>{datum.acquired}</td>
                <td>{datum.momentum}</td>
                <td>{stateLabels[datum.state]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  )
}

/* ---------- domain cards & today ---------- */

export function DomainCard({
  datum,
  coach,
  entries,
  message,
  onOpen,
  onDismiss,
}: {
  datum: RadarDatum
  coach: EvolCoach
  entries: EntryRecord[]
  message?: string | null
  onOpen: () => void
  onDismiss?: () => void
}) {
  const metric = domainMetric(datum.domain.id)
  return (
    <article className="v2-domain-card">
      <button type="button" className="v2-domain-main" onClick={onOpen}>
        <div className="v2-domain-top">
          <CoachAvatar coach={coach} size={50} />
          <StatePill state={datum.state} />
        </div>
        <strong>{datum.domain.label}</strong>
        <span className="v2-domain-metric">
          {metric?.label} · <b>{domainMetricValue(entries, datum.domain.id)}</b>
        </span>
        <span className="v2-domain-more">Ouvrir l’espace <Icon name="arrow-right" size={13} /></span>
      </button>
      {message && <StateMessage onClose={onDismiss}>{message}</StateMessage>}
    </article>
  )
}

export function TodayList({
  actions,
  done,
  snoozed,
  onDone,
  onSnooze,
  onEntry,
  onOpenCoach,
}: {
  actions: TodayAction[]
  done: string[]
  snoozed: string[]
  onDone: (action: TodayAction) => void
  onSnooze: (action: TodayAction) => void
  onEntry: (domainId: DomainId) => void
  onOpenCoach: (domainId: DomainId) => void
}) {
  return (
    <div className="v2-today-list">
      {actions.slice(0, 3).map(action => {
        const coach = coachFor(action.domainId)
        const isDone = done.includes(action.id)
        const isSnoozed = snoozed.includes(action.id)
        return (
          <article key={action.id} className={`v2-today-row ${isDone ? 'is-done' : ''} ${isSnoozed ? 'is-snoozed' : ''}`}>
            <button type="button" className="v2-today-who" onClick={() => onOpenCoach(action.domainId)} aria-label={`Ouvrir l’espace de ${coach.name}`}>
              <CoachAvatar coach={coach} size={40} />
              <span>
                <strong>{action.label}</strong>
                <small>{coach.name.split(' ')[0]} · {action.durationMin} min</small>
              </span>
            </button>
            <div className="v2-today-actions">
              <button
                type="button"
                className="v2-snooze"
                onClick={() => onSnooze(action)}
                disabled={isDone}
              >
                {isSnoozed ? 'Reporté' : 'Reporter'}
              </button>
              {action.kind === 'entry' ? (
                <button type="button" className="v2-btn v2-btn-soft v2-btn-sm" onClick={() => onEntry(action.domainId)}>Saisir</button>
              ) : (
                <button type="button" className="v2-btn v2-btn-soft v2-btn-sm" onClick={() => onDone(action)}>
                  {isDone ? <><Icon name="check" size={13} /> Fait</> : 'Fait'}
                </button>
              )}
            </div>
          </article>
        )
      })}
    </div>
  )
}

export function MetricCard({
  metric,
  value,
  trend,
}: {
  metric: MetricDef
  value: string
  trend: number[]
}) {
  const max = Math.max(...trend, metric.target ?? 1, 1)
  return (
    <article className="v2-metric-card">
      <span className="v2-metric-kicker">{metric.label}</span>
      <strong>{value}</strong>
      <span className="v2-metric-target">{metric.target ? `Repère ${displayValue(metric, metric.target)}` : 'Sans objectif chiffré'}</span>
      <div className="v2-sparkline" aria-hidden>
        {trend.map((point, index) => <i key={index} style={{ height: `${Math.max(14, (point / max) * 100)}%` }} />)}
      </div>
    </article>
  )
}

/* ---------- entry sheet ---------- */

type EntryState = {
  domainId: DomainId
  mode: 'single' | 'checkin'
  list: DomainId[]
  index: number
  metricIds?: string[]
}

export function Field({
  metric,
  value,
  onChange,
}: {
  metric: MetricDef
  value: MetricValue
  onChange: (value: MetricValue) => void
}) {
  const numeric = typeof value === 'number' ? value : 0
  const boolean = typeof value === 'boolean' ? value : false
  const list = Array.isArray(value) ? value : []
  const min = metric.min ?? 0
  const max = metric.max ?? 100
  const step = metric.step ?? 1

  if (metric.inputType === 'checklist') {
    return (
      <div className="v2-checklist">
        {(metric.options ?? []).map(option => {
          const active = list.includes(option)
          return (
            <button
              type="button"
              key={option}
              className={'v2-check' + (active ? ' on' : '')}
              aria-pressed={active}
              onClick={() => onChange(active ? list.filter(item => item !== option) : [...list, option])}
            >
              <span>{active ? <Icon name="check" size={12} /> : null}</span>
              {option}
            </button>
          )
        })}
      </div>
    )
  }

  if (metric.inputType === 'scale5') {
    return (
      <div className="v2-scale" role="group" aria-label={metric.label}>
        {[1, 2, 3, 4, 5].map(level => (
          <button
            type="button"
            key={level}
            className={numeric === level ? 'on' : ''}
            aria-pressed={numeric === level}
            aria-label={`${level} sur 5`}
            onClick={() => onChange(level)}
          >
            {level}
          </button>
        ))}
      </div>
    )
  }

  if (metric.inputType === 'toggle') {
    return (
      <button type="button" className={'v2-switch' + (boolean ? ' on' : '')} aria-pressed={boolean} onClick={() => onChange(!boolean)}>
        <i />
        <span>{boolean ? 'Oui' : 'Non'}</span>
      </button>
    )
  }

  if (metric.inputType === 'slider') {
    return (
      <div className="v2-slider-wrap">
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={numeric}
          onChange={event => onChange(Number(event.target.value))}
          aria-label={metric.label}
        />
        <span>{displayValue(metric, numeric)}</span>
      </div>
    )
  }

  if (metric.inputType === 'stepper') {
    return (
      <div className="v2-stepper">
        <button type="button" onClick={() => onChange(Math.max(min, numeric - step))} aria-label="Diminuer">−</button>
        <strong>{displayValue(metric, numeric)}</strong>
        <button type="button" onClick={() => onChange(Math.min(max, numeric + step))} aria-label="Augmenter">+</button>
      </div>
    )
  }

  return (
    <div className="v2-number-wrap">
      <input
        type="number"
        min={min}
        max={max}
        step={step}
        value={numeric}
        onChange={event => onChange(Number(event.target.value))}
        aria-label={metric.label}
        inputMode="decimal"
      />
      <span>{metric.unit}</span>
    </div>
  )
}

export function QuickEntrySheet({
  domainId,
  entries,
  mode,
  step,
  metricIds,
  onClose,
  onSave,
  onSkip,
}: {
  domainId: DomainId
  entries: EntryRecord[]
  mode: 'single' | 'checkin'
  step: { index: number; total: number }
  metricIds?: string[]
  onClose: () => void
  onSave: (values: Record<string, MetricValue>) => void
  onSkip: () => void
}) {
  const domain = DOMAINS.find(item => item.id === domainId)!
  const coach = coachFor(domainId)
  const metrics = metricsForDomain(domainId).filter(metric => !metricIds || metricIds.includes(metric.id))
  const [values, setValues] = useState<Record<string, MetricValue>>(() => {
    const initial: Record<string, MetricValue> = {}
    for (const metric of metrics) {
      const latest = latestEntry(entries, metric.id)
      initial[metric.id] = latest?.value ?? metric.defaultValue
    }
    return initial
  })

  return (
    <section className="v2-sheet" aria-label={`Saisie ${domain.label}`}>
      <header className="v2-sheet-head">
        <button type="button" className="v2-icon-btn" onClick={onClose} aria-label="Fermer"><Icon name="close" size={19} /></button>
        <div>
          <span className="v2-kicker">{mode === 'checkin' ? `CHECK-IN · ${step.index + 1}/${step.total}` : 'SAISIR AUJOURD’HUI'}</span>
          <h2>{domain.label}</h2>
        </div>
        <CoachAvatar coach={coach} size={40} />
      </header>

      <div className="v2-sheet-body">
        <p className="v2-lede">Un geste rapide, sans obligation. Une donnée laissée vide reste « non renseignée ».</p>
        {metrics.map(metric => (
          <div className="v2-field" key={metric.id}>
            <div className="v2-field-head">
              <label>{metric.label}</label>
              <span>{metric.unit || '—'}</span>
            </div>
            <Field metric={metric} value={values[metric.id]} onChange={value => setValues(current => ({ ...current, [metric.id]: value }))} />
            <small>{metric.help.how}</small>
          </div>
        ))}
      </div>

      <footer className="v2-sheet-foot">
        {mode === 'checkin' && <button type="button" className="v2-btn v2-btn-ghost" onClick={onSkip}>Passer ce domaine</button>}
        <button type="button" className="v2-btn v2-btn-primary" onClick={() => onSave(values)}>
          <Icon name="check" size={16} /> Enregistrer
        </button>
      </footer>
    </section>
  )
}

/* ---------- activation ---------- */

export function ActivationFlow({
  domainId,
  onClose,
  onComplete,
  connected,
  onConnect,
}: {
  domainId: DomainId
  onClose: () => void
  onComplete: () => void
  connected: boolean
  onConnect: () => void
}) {
  const domain = DOMAINS.find(item => item.id === domainId)!
  const coach = coachFor(domainId)
  const pack = DOMAIN_PACKS[domainId].subTracks[0]
  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState<Record<string, string>>({})

  return (
    <section className="v2-sheet v2-activation" aria-label={`Activation ${domain.label}`}>
      <header className="v2-sheet-head">
        <button type="button" className="v2-icon-btn" onClick={onClose} aria-label="Fermer"><Icon name="close" size={19} /></button>
        <div>
          <span className="v2-kicker">ACTIVATION · {step + 1}/3</span>
          <h2>{domain.label}</h2>
        </div>
        <CoachAvatar coach={coach} size={40} />
      </header>
      <div className="v2-steps-bar" aria-hidden>
        {[0, 1, 2].map(index => <i key={index} className={index <= step ? 'on' : ''} />)}
      </div>

      <div className="v2-sheet-body">
        {step === 0 && (
          <>
            <p className="v2-lede">Choisir {coach.name.split(' ')[0]} active tout le domaine. Vous pourrez ajuster ensuite.</p>
            {pack ? (
              <div className="v2-choice-card on">
                <span className="v2-choice-icon"><Icon name="compass" size={18} /></span>
                <strong>{pack.label}</strong>
                <p>{pack.description}</p>
              </div>
            ) : <EmptyState title="Pack à compléter" body="Le contenu de ce domaine sera ajouté depuis l’annexe." />}
            {pack?.onboardingQuestions.map(question => (
              <div className="v2-onboarding" key={question.id}>
                <strong>{question.label}</strong>
                {question.kind === 'choice' ? (
                  <div className="v2-chip-row">
                    {question.options?.map(option => (
                      <button
                        type="button"
                        className={'v2-chip' + (answers[question.id] === option ? ' on' : '')}
                        aria-pressed={answers[question.id] === option}
                        key={option}
                        onClick={() => setAnswers(current => ({ ...current, [question.id]: option }))}
                      >{option}</button>
                    ))}
                  </div>
                ) : (
                  <input
                    className="v2-text-input"
                    type={question.kind === 'date' ? 'date' : 'number'}
                    placeholder="Facultatif"
                    value={answers[question.id] ?? ''}
                    onChange={event => setAnswers(current => ({ ...current, [question.id]: event.target.value }))}
                    aria-label={question.label}
                  />
                )}
              </div>
            ))}
          </>
        )}

        {step === 1 && (
          <>
            <p className="v2-lede">Vos données restent les vôtres. Vous pouvez aussi tout saisir à la main.</p>
            <IntegrationConnectCard connected={connected} onConnect={onConnect} />
            <div className="v2-fallback">
              <Icon name="edit" size={16} />
              <p>La saisie manuelle reste toujours disponible en un geste, même sans montre.</p>
            </div>
          </>
        )}

        {step === 2 && pack && (
          <>
            <p className="v2-lede">{pack.starterProgram.label}.</p>
            <div className="v2-program-list">
              {pack.starterProgram.weeklyTemplate.map(action => (
                <div className="v2-program-row" key={action.id}>
                  <span>{action.dayRule}</span>
                  <div><strong>{action.label}</strong><p>{action.instructions}</p></div>
                  <small>{action.durationMin ? `${action.durationMin} min` : 'quotidien'}</small>
                </div>
              ))}
            </div>
            <div className="v2-activation-note"><Icon name="sparkle" size={14} /> Votre première semaine est prête. Chaque étape reste ignorable.</div>
          </>
        )}
      </div>

      <footer className="v2-sheet-foot">
        {step > 0 && <button type="button" className="v2-btn v2-btn-ghost" onClick={() => setStep(current => current - 1)}>Retour</button>}
        <button type="button" className="v2-btn v2-btn-primary" onClick={() => step < 2 ? setStep(current => current + 1) : onComplete()}>
          {step === 2 ? 'Commencer' : 'Continuer'} <Icon name="arrow-right" size={16} />
        </button>
      </footer>
    </section>
  )
}

/* ---------- coach space ---------- */

function CoachSpace({
  datum,
  entries,
  onClose,
  onEntry,
  onNotify,
  onPause,
}: {
  datum: RadarDatum
  entries: EntryRecord[]
  onClose: () => void
  onEntry: (domainId: DomainId) => void
  onNotify: (message: string) => void
  onPause: () => void
}) {
  const domainId = datum.domain.id
  const coach = coachFor(domainId)
  const goal = domainGoal(domainId)
  const metrics = primaryMetricsForDomain(domainId)
  const pack = DOMAIN_PACKS[domainId].subTracks[0]
  const reports = MOCK_REPORTS.filter(report => report.domainId === domainId)
  const historyMetric = metrics[0]
  const history = historyMetric ? trendValues(entriesForDomain(entries, domainId), historyMetric.id) : []
  const [showAllMetrics, setShowAllMetrics] = useState(false)

  return (
    <section className="v2-sheet v2-coach-sheet" aria-label={`Espace de ${coach.name}`}>
      <div className="v2-coach-hero">
        <img src={coach.photo} alt={coach.name} />
        <div className="v2-coach-shade" />
        <button type="button" className="v2-icon-btn v2-on-photo" onClick={onClose} aria-label="Retour"><Icon name="chevron-left" size={19} /></button>
        <div className="v2-coach-heading">
          <span className="v2-kicker">{datum.domain.shortLabel.toUpperCase()}</span>
          <h2>{coach.name}</h2>
          <p>{coach.specialty} · {coach.nextSession}</p>
        </div>
      </div>

      <div className="v2-coach-body">
        <div className="v2-actions-row">
          <button type="button" className="v2-btn v2-btn-soft" onClick={() => onNotify('La messagerie sera ouverte dans la prochaine version.')}><Icon name="send" size={14} /> Message</button>
          <button type="button" className="v2-btn v2-btn-soft" onClick={() => onNotify('Les créneaux de réservation arrivent bientôt.')}><Icon name="calendar" size={14} /> Réserver</button>
          <StatePill state={datum.state} />
        </div>

        <div className="v2-section-heading">
          <div><span className="v2-kicker">MES MÉTRIQUES</span><h3>Ce qui compte cette semaine.</h3></div>
          <button type="button" className="v2-link" onClick={() => setShowAllMetrics(current => !current)}>{showAllMetrics ? 'Réduire' : 'Voir tout'}</button>
        </div>
        <div className="v2-metric-grid">
          {metrics.map(metric => (
            <MetricCard
              key={metric.id}
              metric={metric}
              value={displayValue(metric, latestEntry(entries, metric.id)?.value)}
              trend={trendValues(entriesForDomain(entries, domainId), metric.id)}
            />
          ))}
        </div>
        {showAllMetrics && <p className="v2-small-note">Les métriques optionnelles apparaissent ici lorsque votre coach les active, sans modifier l’espace.</p>}

        <button type="button" className="v2-btn v2-btn-primary v2-wide" onClick={() => onEntry(domainId)}>
          <Icon name="edit" size={16} /> Saisir aujourd’hui
        </button>

        <div className="v2-section-heading"><div><span className="v2-kicker">MON PROGRAMME</span><h3>{pack?.label ?? 'À construire ensemble'}</h3></div><span className="v2-small-note">Semaine 1</span></div>
        <div className="v2-program-list">
          {pack?.starterProgram.weeklyTemplate.slice(0, 4).map(action => (
            <div className="v2-program-row" key={action.id}>
              <span>{action.dayRule}</span>
              <div><strong>{action.label}</strong><p>{action.instructions}</p></div>
              <small>{action.durationMin ? `${action.durationMin} min` : 'quotidien'}</small>
            </div>
          ))}
        </div>

        <details className="v2-help">
          <summary><span><Icon name="sparkle" size={14} /> Comment ça marche ?</span><Icon name="chevron-right" size={15} /></summary>
          <div className="v2-help-body">
            {metrics.map(metric => (
              <div key={metric.id}>
                <strong>{metric.label}</strong>
                <p><b>Quoi saisir.</b> {metric.help.what}</p>
                <p><b>Comment.</b> {metric.help.how}</p>
                <p><b>Quand.</b> {metric.help.when}</p>
                <p><b>Pourquoi.</b> {metric.help.why}</p>
                <p className="v2-help-example">Exemple : {metric.help.example}</p>
              </div>
            ))}
          </div>
        </details>

        <div className="v2-section-heading"><div><span className="v2-kicker">OBJECTIFS & JALONS</span><h3>{goal?.title ?? 'Votre cap'}</h3></div><span className="v2-score-badge">{goal?.progress ?? 0} %</span></div>
        <ProgressBar value={goal?.progress ?? 0} />
        <div className="v2-milestones">
          {goal?.milestones.map(milestone => (
            <div key={milestone.id} className={milestone.done ? 'done' : ''}>
              <span>{milestone.done ? <Icon name="check" size={12} /> : null}</span>
              <p>{milestone.label}</p>
            </div>
          ))}
        </div>

        <div className="v2-section-heading"><div><span className="v2-kicker">HISTORIQUE</span><h3>Sept derniers jours.</h3></div><span className="v2-small-note">Sans jugement</span></div>
        <div className="v2-history">
          {history.length > 0 ? history.map((value, index) => (
            <div key={index}><i style={{ height: `${Math.max(18, (value / Math.max(...history, 1)) * 100)}%` }} /><span>{value}</span></div>
          )) : <p className="v2-small-note">Aucune donnée pour le moment.</p>}
        </div>

        <div className="v2-section-heading"><div><span className="v2-kicker">COMPTES-RENDUS</span><h3>Derniers partages.</h3></div><span className="v2-small-note">Lecture seule</span></div>
        {reports.length > 0 ? reports.map(report => (
          <article className="v2-report" key={report.id}>
            <span>{report.date}</span>
            <strong>{report.title}</strong>
            <p>{report.body}</p>
          </article>
        )) : <EmptyState title="Rien à partager pour l’instant" body="Les comptes-rendus de votre coach apparaîtront ici après vos séances." />}

        <button type="button" className="v2-pause-link" onClick={onPause}>
          {datum.state === 'paused' ? 'Reprendre ce domaine en douceur' : 'Mettre ce domaine en pause'}
        </button>
      </div>
    </section>
  )
}

/* ---------- screens ---------- */

function HomeScreen({
  radar,
  entries,
  done,
  snoozed,
  dismissed,
  onOpenCoach,
  onEntry,
  onDone,
  onSnooze,
  onCheckin,
  onExplore,
  onOpenSettings,
  onDismissMessage,
}: {
  radar: RadarDatum[]
  entries: EntryRecord[]
  done: string[]
  snoozed: string[]
  dismissed: DomainId[]
  onOpenCoach: (domainId: DomainId) => void
  onEntry: (domainId: DomainId) => void
  onDone: (action: TodayAction) => void
  onSnooze: (action: TodayAction) => void
  onCheckin: () => void
  onExplore: () => void
  onOpenSettings: () => void
  onDismissMessage: (domainId: DomainId) => void
}) {
  const pausedDomain = radar.find(datum => datum.state === 'paused' && !dismissed.includes(datum.domain.id))
  return (
    <main className="v2-screen v2-home">
      <header className="v2-home-head">
        <div>
          <div className="v2-date">{dateLine()}</div>
          <h1 className="v2-greeting">{greeting()}, <span>Alex</span></h1>
        </div>
        <button type="button" className="v2-icon-btn" onClick={onOpenSettings} aria-label="Ouvrir les réglages"><Icon name="gear" size={18} /></button>
      </header>
      <p className="v2-phrase">{dailyPhrase(new Date().getDate())}</p>

      <section className="v2-hero-block">
        <div className="v2-section-heading">
          <div><span className="v2-kicker">RADAR DE VIE</span><h2>Votre équilibre, en un regard.</h2></div>
          <span className="v2-legend"><i /> Acquis <i /> Élan</span>
        </div>
        <RadarChart data={radar} onSelect={onOpenCoach} />
      </section>

      <section className="v2-section">
        <div className="v2-section-heading">
          <div><span className="v2-kicker">AUJOURD’HUI</span><h2>Trois gestes, pas plus.</h2></div>
          <span className="v2-count">3 max</span>
        </div>
        <TodayList
          actions={MOCK_TODAY_ACTIONS}
          done={done}
          snoozed={snoozed}
          onDone={onDone}
          onSnooze={onSnooze}
          onEntry={onEntry}
          onOpenCoach={onOpenCoach}
        />
      </section>

      <section className="v2-section">
        <div className="v2-section-heading">
          <div><span className="v2-kicker">VOS DOMAINES</span><h2>Une équipe autour de vous.</h2></div>
          <button type="button" className="v2-link" onClick={onExplore}>Explorer <Icon name="arrow-right" size={13} /></button>
        </div>
        <div className="v2-domain-grid">
          {radar.map(datum => {
            const message = datum.state !== 'active' && datum.state !== 'resume'
              ? stateMessage(datum.state, datum.domain.label, coachFor(datum.domain.id).name, 0)
              : null
            return (
              <DomainCard
                key={datum.domain.id}
                datum={datum}
                coach={coachFor(datum.domain.id)}
                entries={entries}
                message={dismissed.includes(datum.domain.id) ? undefined : message}
                onOpen={() => onOpenCoach(datum.domain.id)}
                onDismiss={() => onDismissMessage(datum.domain.id)}
              />
            )
          })}
        </div>
        {pausedDomain && <p className="v2-small-note">Un domaine peut rester en pause sans rien perdre de ce que vous avez construit.</p>}
      </section>

      <section className="v2-explore-teaser">
        <div>
          <span className="v2-kicker">PAS ENCORE DE COACH ?</span>
          <strong>Trouvez la bonne personne pour votre prochain domaine.</strong>
        </div>
        <button type="button" className="v2-btn v2-btn-soft v2-btn-sm" onClick={onExplore}>Explorer</button>
      </section>

      <div className="v2-home-bottom-space" />
      <button type="button" className="v2-checkin-cta" onClick={onCheckin}>
        <span><Icon name="sparkle" size={18} /> Check-in du jour</span>
        <small>Moins de 45 secondes</small>
      </button>
    </main>
  )
}

function EcosystemScreen({
  radar,
  entries,
  onBack,
  onOpenCoach,
  onEntry,
  onExplore,
}: {
  radar: RadarDatum[]
  entries: EntryRecord[]
  onBack: () => void
  onOpenCoach: (domainId: DomainId) => void
  onEntry: (domainId: DomainId, metricIds?: string[]) => void
  onExplore: () => void
}) {
  const [openDomains, setOpenDomains] = useState<DomainId[]>(['sport'])
  const activeCount = radar.filter(datum => datum.state === 'active').length

  const toggleDomain = (domainId: DomainId) => {
    setOpenDomains(current => current.includes(domainId)
      ? current.filter(id => id !== domainId)
      : [...current, domainId])
  }

  return (
    <main className="v2-screen v2-secondary-screen v2-ecosystem-screen">
      <header className="v2-page-head">
        <button type="button" className="v2-icon-btn" onClick={onBack} aria-label="Retour"><Icon name="chevron-left" size={18} /></button>
        <div><span className="v2-kicker">ÉCOSYSTÈME</span><h1>Votre équipe,<br />domaine par domaine.</h1></div>
        <span className="v2-count">{activeCount} actifs</span>
      </header>
      <p className="v2-lede">Le radar donne la vue d’ensemble. Dépliez un domaine pour retrouver ses métriques, les données déjà saisies et les points à compléter.</p>

      <section className="v2-hero-block v2-eco-radar">
        <div className="v2-section-heading">
          <div><span className="v2-kicker">RADAR DE VIE</span><h2>Votre équilibre, en un regard.</h2></div>
          <span className="v2-legend"><i /> Acquis <i /> Élan</span>
        </div>
        <RadarChart
          data={radar}
          onSelect={domainId => setOpenDomains(current => current.includes(domainId) ? current : [...current, domainId])}
        />
      </section>

      <section className="v2-section">
        <div className="v2-section-heading">
          <div><span className="v2-kicker">VOS DOMAINES</span><h2>Une équipe, cinq lectures.</h2></div>
          <button type="button" className="v2-link" onClick={onExplore}>Explorer <Icon name="arrow-right" size={13} /></button>
        </div>
        <div className="v2-eco-list">
          {radar.map(datum => {
            const coach = coachFor(datum.domain.id)
            const metrics = metricsForDomain(datum.domain.id)
            const primary = metrics.filter(metric => metric.isPrimary)
            const open = openDomains.includes(datum.domain.id)
            return (
              <article className={`v2-eco-domain ${open ? 'is-open' : ''}`} key={datum.domain.id}>
                <button
                  type="button"
                  className="v2-eco-domain-head"
                  onClick={() => toggleDomain(datum.domain.id)}
                  aria-expanded={open}
                  aria-controls={`eco-domain-${datum.domain.id}`}
                >
                  <CoachAvatar coach={coach} size={52} />
                  <span className="v2-eco-domain-main">
                    <span className="v2-eco-domain-title">
                      <strong>{datum.domain.label}</strong>
                      <StatePill state={datum.state} />
                    </span>
                    <span className="v2-eco-domain-coach">{coach.name} · {coach.nextSession}</span>
                    <span className="v2-eco-domain-preview">
                      {primary.slice(0, 3).map(metric => (
                        <span key={metric.id}>
                          <small>{metric.label}</small>
                          <b>{displayValue(metric, latestEntry(entries, metric.id)?.value)}</b>
                        </span>
                      ))}
                    </span>
                  </span>
                  <span className="v2-eco-chev"><Icon name="chevron-right" size={17} /></span>
                </button>

                {open && (
                  <div className="v2-eco-domain-body" id={`eco-domain-${datum.domain.id}`}>
                    <div className="v2-eco-domain-actions">
                      <button type="button" className="v2-btn v2-btn-soft v2-btn-sm" onClick={() => onOpenCoach(datum.domain.id)}>
                        Espace coach <Icon name="arrow-right" size={13} />
                      </button>
                      <button type="button" className="v2-btn v2-btn-primary v2-btn-sm" onClick={() => onEntry(datum.domain.id)}>
                        <Icon name="plus" size={13} /> Saisir
                      </button>
                    </div>
                    <div className="v2-eco-metric-list">
                      {metrics.map(metric => {
                        const value = latestEntry(entries, metric.id)?.value
                        return (
                          <button
                            type="button"
                            className="v2-eco-metric"
                            key={metric.id}
                            onClick={() => onEntry(datum.domain.id, [metric.id])}
                            aria-label={`Saisir ${metric.label}`}
                          >
                            <span className="v2-eco-metric-label">
                              <span>{metric.isPrimary ? 'PRIORITAIRE' : 'SUIVI'}</span>
                              <strong>{metric.label}</strong>
                              <small>{metric.help.what}</small>
                            </span>
                            <span className="v2-eco-metric-value">
                              <b>{displayValue(metric, value)}</b>
                              <small>{metric.target ? `Repère ${displayValue(metric, metric.target)}` : 'Sans repère'}</small>
                            </span>
                            <span className="v2-eco-metric-add"><Icon name="plus" size={14} /></span>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}
              </article>
            )
          })}
        </div>
      </section>

      <section className="v2-eco-legacy">
        <span className="v2-kicker">ESPACE COMPLET</span>
        <strong>Carnet, messages, profil et mode coach.</strong>
        <p>L’ancien espace reste intact, avec l’accueil, le quiz, le carnet et la messagerie.</p>
        <a href="/classic?app=1">Ouvrir mon espace complet <Icon name="arrow-right" size={14} /></a>
      </section>
    </main>
  )
}

function ExplorerScreen({
  radar,
  paused,
  onBack,
  onOpenCoach,
  onActivate,
}: {
  radar: RadarDatum[]
  paused: DomainId[]
  onBack: () => void
  onOpenCoach: (domainId: DomainId) => void
  onActivate: (domainId: DomainId) => void
}) {
  const [query, setQuery] = useState('')
  const [domainFilter, setDomainFilter] = useState<DomainId | 'all'>('all')

  const results = radar.filter(datum => {
    if (domainFilter !== 'all' && datum.domain.id !== domainFilter) return false
    const needle = query.trim().toLowerCase()
    if (!needle) return true
    const coach = coachFor(datum.domain.id)
    return [coach.name, coach.specialty, datum.domain.label, coach.nextSession]
      .join(' ')
      .toLowerCase()
      .includes(needle)
  })

  return (
    <main className="v2-screen v2-secondary-screen">
      <header className="v2-page-head">
        <button type="button" className="v2-icon-btn" onClick={onBack} aria-label="Retour"><Icon name="chevron-left" size={18} /></button>
        <div><span className="v2-kicker">EXPLORER</span><h1>Trouver un coach.</h1></div>
        <span className="v2-count">{results.length} {results.length === 1 ? 'coach' : 'coachs'}</span>
      </header>
      <p className="v2-lede">Cherchez par nom, spécialité ou domaine. Chaque espace réunit le programme, les métriques et les rendez-vous.</p>

      <label className="v2-search">
        <Icon name="search" size={17} />
        <input
          type="search"
          value={query}
          onChange={event => setQuery(event.target.value)}
          placeholder="Rechercher un coach, un domaine…"
          aria-label="Rechercher un coach"
        />
      </label>

      <div className="v2-filter-row" role="group" aria-label="Filtrer par domaine">
        <button type="button" className={'v2-filter-chip' + (domainFilter === 'all' ? ' on' : '')} aria-pressed={domainFilter === 'all'} onClick={() => setDomainFilter('all')}>Tous</button>
        {radar.map(datum => (
          <button
            type="button"
            className={'v2-filter-chip' + (domainFilter === datum.domain.id ? ' on' : '')}
            aria-pressed={domainFilter === datum.domain.id}
            key={datum.domain.id}
            onClick={() => setDomainFilter(datum.domain.id)}
          >
            {datum.domain.shortLabel}
          </button>
        ))}
      </div>

      {results.length === 0 ? (
        <EmptyState title="Aucun coach trouvé" body="Essayez un autre mot ou affichez tous les domaines." actionLabel="Réinitialiser" onAction={() => { setQuery(''); setDomainFilter('all') }} />
      ) : (
        <div className="v2-coach-list">
          {results.map(datum => {
            const coach = coachFor(datum.domain.id)
            const isPaused = paused.includes(datum.domain.id)
            return (
              <article className="v2-coach-card" key={datum.domain.id}>
                <CoachAvatar coach={coach} size={62} />
                <div className="v2-coach-card-main">
                  <div className="v2-coach-card-top">
                    <span className="v2-kicker">{datum.domain.label}</span>
                    <StatePill state={datum.state} />
                  </div>
                  <strong>{coach.name}</strong>
                  <p>{coach.specialty} · {coach.nextSession}</p>
                  <div className="v2-coach-card-actions">
                    <button type="button" className="v2-btn v2-btn-primary v2-btn-sm" onClick={() => onOpenCoach(datum.domain.id)}>Voir l’espace</button>
                    {isPaused && (
                      <button type="button" className="v2-btn v2-btn-soft v2-btn-sm" onClick={() => onActivate(datum.domain.id)}>Relancer</button>
                    )}
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </main>
  )
}

function SettingsScreen({
  connected,
  onConnect,
  onBack,
}: {
  connected: boolean
  onConnect: () => void
  onBack: () => void
}) {
  return (
    <main className="v2-screen v2-secondary-screen">
      <header className="v2-page-head">
        <button type="button" className="v2-icon-btn" onClick={onBack} aria-label="Retour"><Icon name="chevron-left" size={18} /></button>
        <div><span className="v2-kicker">RÉGLAGES</span><h1>Votre espace.</h1></div>
        <span className="v2-avatar-fallback">A</span>
      </header>
      <IntegrationConnectCard connected={connected} onConnect={onConnect} />
      <section className="v2-settings-card">
        <span className="v2-kicker">CONFIDENTIALITÉ</span>
        <strong>Vous décidez de ce qui est partagé.</strong>
        <p>Les données de sommeil, de fréquence cardiaque et de variabilité cardiaque sont sensibles. Elles restent en lecture seule et aucun partage au coach n’est activé sans votre accord par catégorie.</p>
      </section>
      <section className="v2-settings-card">
        <span className="v2-kicker">REPÈRE IMPORTANT</span>
        <strong>EVOL accompagne le bien-être.</strong>
        <p>Ce n’est pas un dispositif médical ni un service d’urgence. En cas de besoin, le 3114, le 15 et le 112 restent disponibles.</p>
      </section>
      <section className="v2-settings-card">
        <span className="v2-kicker">POUR LA REVUE</span>
        <a href="/design-system">Ouvrir le design system <Icon name="arrow-right" size={14} /></a>
        <a href="/classic?app=1">Ouvrir l’espace complet (carnet, messages, coach) <Icon name="arrow-right" size={14} /></a>
      </section>
    </main>
  )
}

/* ---------- main app ---------- */

export function EvolV2() {
  const [route, setRoute] = useState<'home' | 'ecosystem' | 'explorer' | 'settings'>('home')
  const [coachDomain, setCoachDomain] = useState<DomainId | null>(null)
  const [entry, setEntry] = useState<EntryState | null>(null)
  const [activation, setActivation] = useState<DomainId | null>(null)
  const [entries, setEntries] = useState<EntryRecord[]>(MOCK_ENTRIES)
  const [paused, setPaused] = useState<DomainId[]>([MOCK_INACTIVE_DOMAIN])
  const [done, setDone] = useState<string[]>([])
  const [snoozed, setSnoozed] = useState<string[]>([])
  const [dismissed, setDismissed] = useState<DomainId[]>([])
  const [connected, setConnected] = useState(false)
  const [toast, setToast] = useState<{ message: string; undo?: () => void } | null>(null)

  const rootStyle = cssVariables as CSSProperties
  const radar = useMemo(
    () => buildRadarScores({
      domains: DOMAINS,
      goals: MOCK_GOALS,
      entries,
      today: MOCK_TODAY,
      pausedDomainIds: paused,
    }),
    [entries, paused],
  )
  const activeDomainIds = radar.filter(datum => datum.state !== 'paused').map(datum => datum.domain.id)

  useEffect(() => {
    document.documentElement.classList.add('dark')
    document.documentElement.dataset.theme = 'dark'
    document.documentElement.style.colorScheme = 'dark'
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 5000)
    return () => window.clearTimeout(timer)
  }, [toast])

  const notify = (message: string, undo?: () => void) => setToast({ message, undo })

  const openEntry = (domainId: DomainId, metricIds?: string[]) => {
    setCoachDomain(null)
    setEntry({ domainId, mode: 'single', list: [domainId], index: 0, metricIds })
  }

  const openCheckin = () => {
    if (activeDomainIds.length === 0) {
      notify('Tous vos domaines sont en pause. Vous pouvez en reprendre un quand vous voulez.')
      return
    }
    setEntry({ domainId: activeDomainIds[0], mode: 'checkin', list: activeDomainIds, index: 0 })
  }

  const advanceEntry = () => {
    if (!entry) return
    if (entry.mode === 'checkin' && entry.index + 1 < entry.list.length) {
      const nextIndex = entry.index + 1
      setEntry({ ...entry, index: nextIndex, domainId: entry.list[nextIndex] })
    } else {
      setEntry(null)
    }
  }

  const saveEntry = (values: Record<string, MetricValue>) => {
    if (!entry) return
    const coach = coachFor(entry.domainId)
    const snapshot = entries
    const newEntries: EntryRecord[] = Object.entries(values).map(([metricId, value], index) => ({
      id: `local-${Date.now()}-${index}`,
      metricId,
      coachId: coach.id,
      value,
      date: MOCK_TODAY,
      createdAt: new Date().toISOString(),
      source: 'manual',
    }))
    setEntries(current => [...newEntries, ...current])
    notify('C’est noté. Votre radar s’ajuste.', () => setEntries(snapshot))
    advanceEntry()
  }

  const togglePause = (domainId: DomainId) => {
    const isPaused = paused.includes(domainId)
    setPaused(current => isPaused ? current.filter(id => id !== domainId) : [...current, domainId])
    notify(isPaused ? 'Reprise douce. Une petite étape à la fois.' : 'Domaine en pause. Ce que vous avez construit reste là.')
  }

  const openCoach = (domainId: DomainId) => setCoachDomain(domainId)
  const coachDatum = coachDomain ? radar.find(datum => datum.domain.id === coachDomain) : null

  return (
    <div className="v2-root" style={rootStyle}>
      <div className="v2-phone">
        {route === 'home' && (
          <HomeScreen
            radar={radar}
            entries={entries}
            done={done}
            snoozed={snoozed}
            dismissed={dismissed}
            onOpenCoach={openCoach}
            onEntry={openEntry}
            onDone={action => setDone(current => current.includes(action.id) ? current : [...current, action.id])}
            onSnooze={action => setSnoozed(current => current.includes(action.id) ? current : [...current, action.id])}
            onCheckin={openCheckin}
            onExplore={() => setRoute('explorer')}
            onOpenSettings={() => setRoute('settings')}
            onDismissMessage={domainId => setDismissed(current => [...current, domainId])}
          />
        )}
        {route === 'explorer' && (
          <ExplorerScreen
            radar={radar}
            paused={paused}
            onBack={() => setRoute('home')}
            onOpenCoach={openCoach}
            onActivate={setActivation}
          />
        )}
        {route === 'ecosystem' && (
          <EcosystemScreen
            radar={radar}
            entries={entries}
            onBack={() => setRoute('home')}
            onOpenCoach={openCoach}
            onEntry={openEntry}
            onExplore={() => setRoute('explorer')}
          />
        )}
        {route === 'settings' && (
          <SettingsScreen connected={connected} onConnect={() => setConnected(current => !current)} onBack={() => setRoute('home')} />
        )}

        <nav className="v2-tabbar" aria-label="Navigation principale">
          {([
            { id: 'home', icon: 'home', label: 'Accueil' },
            { id: 'ecosystem', icon: 'grid', label: 'Écosystème' },
            { id: 'explorer', icon: 'compass', label: 'Explorer' },
            { id: 'settings', icon: 'gear', label: 'Réglages' },
          ] as const).map(tab => (
            <button
              type="button"
              key={tab.id}
              className={route === tab.id ? 'on' : ''}
              aria-current={route === tab.id ? 'page' : undefined}
              onClick={() => setRoute(tab.id)}
            >
              <Icon name={tab.icon} size={20} filled={route === tab.id} />
              <span>{tab.label}</span>
            </button>
          ))}
        </nav>

        {coachDatum && (
          <CoachSpace
            datum={coachDatum}
            entries={entries}
            onClose={() => setCoachDomain(null)}
            onEntry={openEntry}
            onNotify={notify}
            onPause={() => togglePause(coachDatum.domain.id)}
          />
        )}

        {entry && (
          <QuickEntrySheet
            key={`${entry.domainId}-${entry.index}-${entry.metricIds?.join('-') ?? 'all'}`}
            domainId={entry.domainId}
            entries={entries}
            mode={entry.mode}
            metricIds={entry.metricIds}
            step={{ index: entry.index, total: entry.list.length }}
            onClose={() => setEntry(null)}
            onSave={saveEntry}
            onSkip={advanceEntry}
          />
        )}

        {activation && (
          <ActivationFlow
            domainId={activation}
            connected={connected}
            onConnect={() => setConnected(current => !current)}
            onClose={() => setActivation(null)}
            onComplete={() => {
              setPaused(current => current.filter(id => id !== activation))
              setActivation(null)
              setRoute('home')
              notify('Votre domaine prend vie. Le programme est prêt.')
            }}
          />
        )}

        {toast && (
          <div className="v2-toast" role="status">
            <span>{toast.message}</span>
            {toast.undo && <button type="button" onClick={() => { toast.undo?.(); setToast(null) }}>Annuler</button>}
            <button type="button" className="v2-toast-close" onClick={() => setToast(null)} aria-label="Fermer"><Icon name="close" size={13} /></button>
          </div>
        )}
      </div>
    </div>
  )
}

/* ---------- design system ---------- */

export function DesignSystemPage() {
  const rootStyle = cssVariables as CSSProperties
  const radar = buildRadarScores({
    domains: DOMAINS,
    goals: MOCK_GOALS,
    entries: MOCK_ENTRIES,
    today: MOCK_TODAY,
    pausedDomainIds: [MOCK_INACTIVE_DOMAIN],
  })
  const sampleCoach = MOCK_COACHES_BY_DOMAIN.sport
  const sampleMetric = primaryMetricsForDomain('sport')[0]
  const sampleAction = MOCK_TODAY_ACTIONS[0]

  return (
    <div className="v2-root v2-design-root" style={rootStyle}>
      <div className="v2-design-page">
        <header className="v2-design-head">
          <a href="/" className="v2-link">← Retour à la maquette</a>
          <span className="v2-kicker">EVOL / DESIGN SYSTEM</span>
          <h1>Les fondations de l’interface.</h1>
          <p>Tokens, composants et états prêts pour la revue et l’import Figma.</p>
        </header>

        <section className="v2-design-section">
          <h2>Tokens</h2>
          <div className="v2-swatches">
            {[
              ['bg/base', tokens.color.bg.base],
              ['bg/elevated', tokens.color.bg.elevated],
              ['bg/soft', tokens.color.bg.soft],
              ['text/primary', tokens.color.text.primary],
              ['accent/warm', tokens.color.accent.warm],
              ['accent/violet', tokens.color.accent.violet],
              ['accent/cool', tokens.color.accent.cool],
            ].map(([name, color]) => (
              <div key={name}><i style={{ background: color }} /><span>{name}</span><small>{color}</small></div>
            ))}
          </div>
          <div className="v2-gradient-token"><span>gradient/brand</span><i /></div>
          <p className="v2-small-note">Espacements 4 / 8 / 12 / 16 / 20 / 24 / 32 / 40 / 48 px · rayons 10 / 14 / 18 / 24 / 30 px · mobile 390 × 844.</p>
        </section>

        <section className="v2-design-section">
          <h2>Actions & états</h2>
          <div className="v2-design-row">
            <button type="button" className="v2-btn v2-btn-primary">Action principale</button>
            <button type="button" className="v2-btn v2-btn-soft">Action douce</button>
            <button type="button" className="v2-btn v2-btn-ghost">Action neutre</button>
          </div>
          <div className="v2-design-row">
            {(['active', 'calm', 'paused', 'resume'] as DomainState[]).map(state => <StatePill key={state} state={state} />)}
          </div>
          <ProgressBar value={72} label="Progression de l’objectif" />
          <StateMessage>Un parcours n’est jamais une ligne droite. Votre domaine vous attend, à votre rythme.</StateMessage>
        </section>

        <section className="v2-design-section">
          <h2>Radar & domaines</h2>
          <RadarChart data={radar} />
          <div className="v2-domain-grid">
            {radar.slice(0, 2).map(datum => (
              <DomainCard
                key={datum.domain.id}
                datum={datum}
                coach={coachFor(datum.domain.id)}
                entries={MOCK_ENTRIES}
                message={datum.state === 'paused' ? 'Prendre du recul, c’est aussi avancer.' : undefined}
                onOpen={() => {}}
                onDismiss={() => {}}
              />
            ))}
          </div>
        </section>

        <section className="v2-design-section">
          <h2>Cartes métriques</h2>
          <div className="v2-metric-grid">
            <MetricCard metric={sampleMetric} value="3 séances" trend={[1, 2, 1, 2, 3]} />
            <MetricCard metric={primaryMetricsForDomain('sommeil')[0]} value="7 h 30" trend={[6.5, 7, 7.2, 7.6, 7.5]} />
          </div>
          <div className="v2-design-row">
            <CoachAvatar coach={sampleCoach} size={56} />
            <CoachAvatar coach={coachFor('sommeil')} size={56} />
          </div>
        </section>

        <section className="v2-design-section">
          <h2>Action du jour</h2>
          <TodayList
            actions={[sampleAction]}
            done={[]}
            snoozed={[]}
            onDone={() => {}}
            onSnooze={() => {}}
            onEntry={() => {}}
            onOpenCoach={() => {}}
          />
        </section>

        <section className="v2-design-section">
          <h2>Connexion & états vides</h2>
          <IntegrationConnectCard connected={false} onConnect={() => {}} />
          <EmptyState title="Aucune métrique activée" body="Votre coach peut compléter cet espace à tout moment, sans recréer le domaine." actionLabel="Explorer" onAction={() => {}} />
        </section>

        <section className="v2-design-section">
          <h2>Écrans</h2>
          <div className="v2-screen-list">
            <a href="/">Écosystème · usage normal</a>
            <a href="/">Espace coach · métriques & programme</a>
            <a href="/">Activation en 3 étapes</a>
            <a href="/">Saisie rapide & check-in</a>
            <a href="/classic">Version classique (existante)</a>
          </div>
          <p className="v2-small-note">L’ANNEXE des packs n’ayant pas été fournie, chaque domaine possède un sous-parcours de démonstration concret, remplaçable dans `config/packs.ts`.</p>
        </section>
      </div>
    </div>
  )
}
