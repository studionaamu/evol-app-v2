import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from './Icon'
import { Avatar, EvaAvatar } from './bits'
import { useStore, type Personalization } from './store'
import { QuickEntrySheet, RadarChart as RadarChartV2, CoachAvatar as CoachAvatarV2, StatePill as StatePillV2, Field } from './v2/EvolV2'
import { DOMAINS, metricsForDomain, primaryMetricsForDomain } from './config/metrics'
import { MOCK_COACHES_BY_DOMAIN, MOCK_GOALS } from './data/mock'
import { buildRadarScores, localDayKey, type RadarDatum } from './lib/radar'
import { cssVariables } from './design/tokens'
import type { DomainId, EntryRecord, MetricDef, MetricValue } from './types/evol'
import {
  COACHES, SESSIONS, QUOTES, IMAGES, EVENTS, HOME_ANNOUNCEMENTS,
  EVA_SESSION_REPORTS, STORIES, HORIZON_GOALS,
  COACH_TEAM, INITIAL_SHARED_DOCS,
  type Coach, type CommunityEvent, type SharedDocument,
} from './data'

function todayLabel() {
  return new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
}
function greeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Bonjour'
  if (h < 18) return 'Bel après-midi'
  return 'Bonsoir'
}

const EVA_GRADIENT = 'linear-gradient(135deg, #1E3A5F 0%, #272B40 100%)'

/* Les composants V2 gardent leur structure et leurs états ; seuls les tokens
   de couleur sont ramenés sur la palette V1 d'origine. */
const V2_SCOPE_STYLE = {
  ...cssVariables,
  '--color-bg-base': 'var(--bg)',
  '--color-bg-elevated': 'var(--bg-elev)',
  '--color-bg-soft': 'var(--bg-soft)',
  '--color-text-primary': 'var(--ink)',
  '--color-text-secondary': 'var(--ink-2)',
  '--color-text-muted': 'var(--ink-3)',
  '--color-text-inverse': '#FFFFFF',
  '--color-border-subtle': 'var(--line)',
  '--color-border-strong': 'var(--line-strong)',
  '--color-accent-mint': '#334155',
  '--gradient-brand': EVA_GRADIENT,
  '--font-sans': 'var(--sans)',
  '--font-display': 'var(--disp)',
} as CSSProperties

function latestMetricRecord(entries: EntryRecord[], metricId: string): EntryRecord | undefined {
  return entries
    .filter(entry => entry.metricId === metricId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]
}

function displayMetricValue(metric: MetricDef, value: MetricValue | undefined): string {
  if (value === undefined) return '—'
  if (Array.isArray(value)) return `${value.length}${metric.unit ? ` ${metric.unit}` : ''}`
  if (typeof value === 'boolean') return value ? 'Oui' : 'Non'
  if (typeof value === 'number') {
    const formatted = value.toLocaleString('fr-FR', { maximumFractionDigits: 2 })
    return metric.unit === '/5' || metric.unit === '/10'
      ? `${formatted}${metric.unit}`
      : `${formatted}${metric.unit ? ` ${metric.unit}` : ''}`
  }
  return String(value)
}

function buildLiveRadar(entries: EntryRecord[]): RadarDatum[] {
  const today = localDayKey()
  const base = buildRadarScores({ domains: DOMAINS, goals: MOCK_GOALS, entries, today })

  return base.map(datum => {
    const metricIds = new Set(metricsForDomain(datum.domain.id).map(metric => metric.id))
    const filledToday = new Set(
      entries
        .filter(entry => entry.id.startsWith('live-') && entry.date === today && metricIds.has(entry.metricId))
        .map(entry => entry.metricId),
    ).size

    return {
      ...datum,
      momentum: Math.min(100, datum.momentum + Math.min(12, filledToday * 2)),
    }
  })
}

function CheckInFlow({ open, onClose, onComplete }: {
  open: boolean
  onClose: () => void
  onComplete: () => void
}) {
  const { entries, addEntries, setCheckinDate } = useStore()
  const [index, setIndex] = useState(0)

  useEffect(() => {
    if (open) setIndex(0)
  }, [open])

  if (!open) return null
  const domain = DOMAINS[index]
  const total = DOMAINS.length

  const advance = () => {
    if (index + 1 < total) {
      setIndex(index + 1)
      return
    }
    setCheckinDate(localDayKey())
    onComplete()
    onClose()
  }

  const save = (values: Record<string, MetricValue>) => {
    const coach = MOCK_COACHES_BY_DOMAIN[domain.id]
    const records: EntryRecord[] = Object.entries(values).map(([metricId, value], position) => ({
      id: `live-${Date.now()}-${position}`,
      metricId,
      coachId: coach.id,
      value,
      date: localDayKey(),
      createdAt: new Date().toISOString(),
      source: 'manual',
    }))
    addEntries(records)
    advance()
  }

  return createPortal(
    <div className="v1-v2-scope" style={V2_SCOPE_STYLE}>
      <QuickEntrySheet
        key={`${domain.id}-${index}`}
        domainId={domain.id}
        entries={entries}
        mode="checkin"
        step={{ index, total }}
        onClose={onClose}
        onSave={save}
        onSkip={advance}
      />
    </div>,
    document.body,
  )
}

function SingleEntrySheet({ domainId, metricIds, onClose, onSaved }: {
  domainId: DomainId
  metricIds?: string[]
  onClose: () => void
  onSaved: () => void
}) {
  const { entries, addEntries } = useStore()

  const save = (values: Record<string, MetricValue>) => {
    const coach = MOCK_COACHES_BY_DOMAIN[domainId]
    const records: EntryRecord[] = Object.entries(values).map(([metricId, value], position) => ({
      id: `live-${Date.now()}-${position}`,
      metricId,
      coachId: coach.id,
      value,
      date: localDayKey(),
      createdAt: new Date().toISOString(),
      source: 'manual',
    }))
    addEntries(records)
    onSaved()
    onClose()
  }

  return createPortal(
    <div className="v1-v2-scope" style={V2_SCOPE_STYLE}>
      <QuickEntrySheet
        key={`${domainId}-${metricIds?.join('-') ?? 'all'}`}
        domainId={domainId}
        entries={entries}
        mode="single"
        step={{ index: 0, total: 1 }}
        metricIds={metricIds}
        onClose={onClose}
        onSave={save}
        onSkip={onClose}
      />
    </div>,
    document.body,
  )
}

function CheckInDock({ done, onOpen }: { done: boolean; onOpen: () => void }) {
  return (
    <button type="button" className="v1-checkin-cta" onClick={onOpen} aria-label={done ? 'Ajuster le check-in du jour' : 'Faire le check-in du jour'}>
      <span><EvaAvatar size={22} /> {done ? 'Check-in du jour · fait' : 'Check-in du jour'}</span>
      <small>{done ? 'Ajuster' : 'Moins de 45 secondes'}</small>
    </button>
  )
}

type SourceOption = { id: string; label: string; detail: string }

const DOMAIN_SOURCES: Record<DomainId, SourceOption[]> = {
  sport: [
    { id: 'apple-health', label: 'Apple Santé', detail: 'Pas, séances et fréquence cardiaque' },
    { id: 'garmin', label: 'Garmin', detail: 'Montre, activités et récupération' },
    { id: 'strava', label: 'Strava', detail: 'Sorties et séances enregistrées' },
  ],
  nutrition: [
    { id: 'photo-eva', label: 'Photo EVA', detail: 'Analyser un repas en une photo' },
    { id: 'yazio', label: 'Yazio', detail: 'Repas et hydratation' },
    { id: 'myfitnesspal', label: 'MyFitnessPal', detail: 'Repas et apports estimés' },
  ],
  mental: [
    { id: 'apple-health', label: 'Apple Santé', detail: 'Minutes de pleine conscience' },
    { id: 'google-fit', label: 'Google Fit', detail: 'Activité et bien-être' },
    { id: 'checkin-eva', label: 'Check-in EVA', detail: 'Humeur, stress et respiration' },
  ],
  sommeil: [
    { id: 'apple-health', label: 'Apple Santé', detail: 'Sommeil et récupération' },
    { id: 'oura', label: 'Oura', detail: 'Sommeil, VFC et température' },
    { id: 'withings', label: 'Withings', detail: 'Sommeil et fréquence cardiaque' },
  ],
  coaching: [
    { id: 'google-calendar', label: 'Google Agenda', detail: 'Séances et temps de recul' },
    { id: 'notion', label: 'Notion', detail: 'Objectifs et notes de suivi' },
  ],
}

function readConnectedSources(): Record<string, string> {
  if (typeof window === 'undefined') return {}
  try {
    const raw = window.localStorage.getItem('evol-v1-sources')
    if (!raw) return {}
    const saved = JSON.parse(raw) as unknown
    if (!saved || typeof saved !== 'object') return {}
    return Object.fromEntries(
      Object.entries(saved).filter((entry): entry is [string, string] => typeof entry[1] === 'string'),
    )
  } catch {
    return {}
  }
}

function SourceSheet({ domainId, connected, onClose, onConnect, onManual }: {
  domainId: DomainId
  connected?: string
  onClose: () => void
  onConnect: (label: string) => void
  onManual: () => void
}) {
  const domain = DOMAINS.find(item => item.id === domainId)!

  return createPortal(
    <div className="checkin-layer v1-source-layer" onClick={onClose}>
      <div className="checkin-sheet v1-source-sheet" role="dialog" aria-modal="true" aria-labelledby="source-title" onClick={event => event.stopPropagation()}>
        <div className="checkin-sheet-head">
          <div>
            <div className="card-kicker"><Icon name="activity" size={13} /> SOURCE DE DONNÉES</div>
            <h2 id="source-title">Connecter {domain.label.toLowerCase()}</h2>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Fermer les sources"><Icon name="close" size={17} /></button>
        </div>
        <p className="checkin-intro">Choisissez ce qui vous évite la double saisie. La saisie manuelle reste toujours disponible.</p>
        <div className="v1-source-options">
          {DOMAIN_SOURCES[domainId].map(source => (
            <button
              type="button"
              key={source.id}
              className={'v1-source-option' + (connected === source.label ? ' on' : '')}
              aria-pressed={connected === source.label}
              onClick={() => onConnect(source.label)}
            >
              <span className="v1-source-icon"><Icon name={domainId === 'nutrition' ? 'camera' : 'activity'} size={16} /></span>
              <span className="v1-source-copy"><strong>{source.label}</strong><small>{source.detail}</small></span>
              <span className="v1-source-state">{connected === source.label ? 'Connecté' : 'Connecter'}</span>
            </button>
          ))}
        </div>
        <div className="v1-source-note"><Icon name="shield" size={13} /><span>Lecture seule, révocable à tout moment. Vous décidez de ce qui est partagé avec votre coach.</span></div>
        <button className="btn btn-primary checkin-submit" onClick={onManual}><Icon name="edit" size={15} /><span>Saisir à la main</span></button>
        <button className="btn btn-ghost checkin-skip" onClick={onClose}>Fermer</button>
      </div>
    </div>,
    document.body,
  )
}

const RADAR_COACH_STATES: Record<string, string> = {
  active: 'Actif',
  calm: 'Calme',
  paused: 'En pause',
  resume: 'Reprise',
}

function initialDomainValues(domainId: DomainId, entries: EntryRecord[]): Record<string, MetricValue> {
  const values: Record<string, MetricValue> = {}
  for (const metric of primaryMetricsForDomain(domainId)) {
    values[metric.id] = latestMetricRecord(entries, metric.id)?.value ?? metric.defaultValue
  }
  return values
}

function DomainCheckIn({ domainId, entries, onSave, onFullEntry }: {
  domainId: DomainId
  entries: EntryRecord[]
  onSave: (domainId: DomainId, values: Record<string, MetricValue>) => void
  onFullEntry: () => void
}) {
  const domain = DOMAINS.find(item => item.id === domainId)!
  const coach = MOCK_COACHES_BY_DOMAIN[domainId]
  const [values, setValues] = useState<Record<string, MetricValue>>(() => initialDomainValues(domainId, entries))
  const today = localDayKey()
  const sessionDone = domainId === 'sport' && entries.some(entry =>
    entry.metricId === 'sport_sessions' && entry.date === today && Number(entry.value) > 0,
  )
  const fields = primaryMetricsForDomain(domainId).filter(metric => domainId !== 'sport' || metric.id !== 'sport_sessions')

  const save = (nextValues: Record<string, MetricValue>) => {
    setValues(nextValues)
    onSave(domainId, nextValues)
  }

  const markSessionDone = () => {
    if (sessionDone) return
    save({
      ...values,
      sport_sessions: 1,
      sport_duration: 45,
      sport_rpe: 6,
    })
  }

  return (
    <div className="v1-radar-checkin">
      <div className="v1-radar-checkin-head">
        <div>
          <span className="v1-radar-checkin-kicker"><Icon name="check" size={11} /> CHECK-IN RAPIDE</span>
          <strong>{domain.label}</strong>
        </div>
        <span className="v1-radar-checkin-day">Aujourd’hui</span>
      </div>

      {domainId === 'sport' && (
        <div className="v1-radar-session">
          <div className="v1-radar-session-copy">
            <span className="v1-radar-session-kicker">SÉANCE DU JOUR</span>
            <strong>Séance dos</strong>
            <small>Mobilité & renforcement · avec {coach.name.split(' ')[0]}</small>
          </div>
          <button
            type="button"
            className={'v1-radar-session-action' + (sessionDone ? ' is-done' : '')}
            onClick={markSessionDone}
            disabled={sessionDone}
          >
            {sessionDone ? <><Icon name="check" size={12} /> Fait</> : 'Marquer fait'}
          </button>
        </div>
      )}

      <div className="v1-radar-fields">
        {fields.map(metric => (
          <div className="v1-radar-field" key={metric.id}>
            <div className="v1-radar-field-head">
              <span>{metric.label}</span>
            </div>
            <Field
              metric={metric}
              value={values[metric.id]}
              onChange={value => setValues(current => ({ ...current, [metric.id]: value }))}
            />
          </div>
        ))}
      </div>

      <div className="v1-radar-checkin-actions">
        <button type="button" className="v1-radar-detail" onClick={onFullEntry}>
          <Icon name="edit" size={12} /> Saisie complète
        </button>
        <button type="button" className="btn btn-primary sm v1-radar-validate" onClick={() => save(values)}>
          <Icon name="check" size={13} /> Valider
        </button>
      </div>
    </div>
  )
}

function LiveRadarPanel({ radar, entries, selectedDomain, connectedSources, analyzingMeal, mealAnalysis, onSelectDomain, onSaveDomain, onFullEntry, onConnect, onOpenCoach, onPhotoMeal }: {
  radar: RadarDatum[]
  entries: EntryRecord[]
  selectedDomain: DomainId | null
  connectedSources: Record<string, string>
  analyzingMeal: boolean
  mealAnalysis: string | null
  onSelectDomain: (domainId: DomainId | null) => void
  onSaveDomain: (domainId: DomainId, values: Record<string, MetricValue>) => void
  onFullEntry: (domainId: DomainId) => void
  onConnect: (domainId: DomainId) => void
  onOpenCoach: (coach: Coach) => void
  onPhotoMeal: () => void
}) {
  const coachStripRef = useRef<HTMLDivElement>(null)
  const selectedDatum = selectedDomain ? radar.find(item => item.domain.id === selectedDomain) : undefined
  const selectedCoach = selectedDomain ? MOCK_COACHES_BY_DOMAIN[selectedDomain] : undefined
  const selectedSource = selectedDomain ? connectedSources[selectedDomain] : undefined
  const v1Coach = selectedCoach ? COACHES.find(item => item.id === selectedCoach.id) : undefined

  useEffect(() => {
    if (!selectedDomain) return
    const strip = coachStripRef.current
    const card = strip?.querySelector<HTMLElement>(`[data-domain="${selectedDomain}"]`)
    if (!strip || !card) return
    const left = card.offsetLeft - strip.clientWidth / 2 + card.clientWidth / 2
    strip.scrollTo({ left: Math.max(0, left), behavior: 'smooth' })
  }, [selectedDomain])

  const selectDomain = (domainId: DomainId) => {
    onSelectDomain(selectedDomain === domainId ? null : domainId)
  }

  return (
    <section className="card v1-live-radar" data-zone="radar">
      <div className="v1-live-radar-head">
        <div className="card-kicker"><Icon name="activity" size={13} /> RADAR DE VIE</div>
        <h2>Votre écosystème grandit avec vous.</h2>
      </div>

      <div className="v1-radar-coaches-head">
        <span className="card-kicker">VOS COACHS ACTIFS</span>
        <span>{radar.length} accompagnants</span>
      </div>
      <div className="v1-radar-coach-strip" ref={coachStripRef} role="group" aria-label="Choisir un coach">
        {radar.map(datum => {
          const coach = MOCK_COACHES_BY_DOMAIN[datum.domain.id]
          const active = selectedDomain === datum.domain.id
          return (
            <button
              type="button"
              key={datum.domain.id}
              data-domain={datum.domain.id}
              className={'v1-radar-coach' + (active ? ' is-active' : '')}
              onClick={() => selectDomain(datum.domain.id)}
              aria-pressed={active}
              title={`${coach.name} · ${coach.specialty}`}
            >
              <span className="v1-radar-coach-photo">
                <CoachAvatarV2 coach={coach} size={54} />
                <i className={'v1-radar-coach-dot ' + datum.state} aria-hidden />
              </span>
              <strong>{coach.name.split(' ')[0]}</strong>
              <span>{datum.domain.shortLabel}</span>
              <em><i className={'v1-radar-coach-state-dot ' + datum.state} aria-hidden /> {RADAR_COACH_STATES[datum.state]}</em>
            </button>
          )
        })}
      </div>

      <div className="v1-v2-scope v1-live-radar-scope" style={V2_SCOPE_STYLE}>
        <RadarChartV2 data={radar} selectedDomainId={selectedDomain} onSelect={selectDomain} />
        <div className="v1-live-legend">
          <span><i className="acquired" /> Acquis</span>
          <span><i className="momentum" /> Élan</span>
          <span className="v1-live-legend-note">Mis à jour à chaque saisie</span>
        </div>
      </div>

      {selectedDatum && selectedCoach ? (
        <div className="v1-v2-scope v1-radar-context-scope" style={V2_SCOPE_STYLE}>
          <article className="v1-radar-context" key={selectedDatum.domain.id}>
            <div className="v1-radar-context-head">
              <CoachAvatarV2 coach={selectedCoach} size={50} />
              <div className="v1-radar-context-who">
                <span className="v1-radar-context-kicker">COACH {selectedDatum.domain.shortLabel.toUpperCase()}</span>
                <h3>{selectedCoach.name}</h3>
                <p>{selectedCoach.specialty}</p>
                <small><Icon name="calendar" size={11} /> {selectedCoach.nextSession}</small>
              </div>
              <div className="v1-radar-context-side">
                <StatePillV2 state={selectedDatum.state} />
                <button type="button" className="v1-radar-collapse" onClick={() => onSelectDomain(null)} aria-label="Replier le panneau">
                  <Icon name="close" size={15} />
                </button>
              </div>
            </div>

            <div className="v1-radar-metrics">
              {metricsForDomain(selectedDatum.domain.id).map(metric => {
                const value = latestMetricRecord(entries, metric.id)?.value
                return (
                  <div className={'v1-radar-metric' + (metric.isPrimary ? ' is-primary' : '')} key={metric.id}>
                    <span>{metric.label}</span>
                    <strong>{displayMetricValue(metric, value)}</strong>
                  </div>
                )
              })}
            </div>

            {selectedDatum.domain.id === 'nutrition' && (
              <div className="v1-radar-nutrition">
                <button type="button" className="v1-radar-photo-btn" onClick={onPhotoMeal} disabled={analyzingMeal}>
                  <Icon name="camera" size={16} />
                  <span>
                    <strong>{analyzingMeal ? 'EVA analyse votre plat…' : 'Prendre un plat en photo (Analyse IA)'}</strong>
                    <small>{analyzingMeal ? 'Quelques secondes' : 'Calories et apports estimés automatiquement'}</small>
                  </span>
                </button>
                {mealAnalysis && !analyzingMeal && (
                  <p className="v1-radar-meal-note"><Icon name="sparkle" size={11} /> Repas analysé : 520 kcal et apports ajoutés à votre suivi.</p>
                )}
                <div className="v1-radar-balance">
                  <span className="v1-radar-balance-ico"><Icon name="check" size={12} /></span>
                  <div>
                    <strong>Balance connectée</strong>
                    <span>72,4 kg · dernière pesée aujourd’hui à 07:42</span>
                  </div>
                  <em>Synchronisée</em>
                </div>
              </div>
            )}

            <DomainCheckIn
              key={selectedDatum.domain.id}
              domainId={selectedDatum.domain.id}
              entries={entries}
              onSave={onSaveDomain}
              onFullEntry={() => onFullEntry(selectedDatum.domain.id)}
            />

            <div className="v1-radar-context-actions">
              <button type="button" className="btn btn-soft sm" onClick={() => onConnect(selectedDatum.domain.id)}>
                <Icon name="activity" size={13} /><span>{selectedSource ?? 'Connecter une source'}</span>
              </button>
              {v1Coach && (
                <button type="button" className="btn btn-ghost sm" onClick={() => onOpenCoach(v1Coach)}>
                  <Icon name="user" size={13} /><span>Espace coach</span>
                </button>
              )}
            </div>
          </article>
        </div>
      ) : (
        <div className="v1-radar-empty">
          <span className="v1-radar-empty-ico"><Icon name="sparkle" size={16} /></span>
          <div>
            <strong>Ouvrez un coach ou un axe.</strong>
            <p>Touchez un profil ou un domaine du radar pour afficher son check-in ici.</p>
          </div>
        </div>
      )}
    </section>
  )
}

/* =====================================================
   EVOLIA — réservation directe d'un appel depuis l'accueil
   ===================================================== */

const CALL_SLOTS = [
  { id: 'demain-09', day: 'Demain', time: '09:00', coach: 'Camille' },
  { id: 'demain-14', day: 'Demain', time: '14:00', coach: 'Nora' },
  { id: 'jeudi-11', day: 'Jeudi', time: '11:00', coach: 'Karim' },
]

function ProgramCallCard() {
  const [open, setOpen] = useState(false)
  const [slot, setSlot] = useState<string | null>(null)
  const [booked, setBooked] = useState<string | null>(null)
  const chosen = CALL_SLOTS.find(s => s.id === booked)

  return (
    <section className="card program-call-card" data-zone="program-call">
      <div className="card-kicker"><Icon name="phone" size={13} /> PROGRAMME EVOLIA</div>
      <h2>Un appel, quand vous en avez besoin.</h2>
      <p>Quinze minutes avec un coach du programme pour faire le point.</p>

      {chosen ? (
        <div className="call-booked" aria-live="polite">
          <span className="call-booked-ico"><Icon name="check" size={16} /></span>
          <div>
            <strong>Appel confirmé · {chosen.day} à {chosen.time}</strong>
            <span>15 min en visio avec {chosen.coach} · ajouté à votre agenda EVOLIA.</span>
          </div>
        </div>
      ) : (
        <button className="btn btn-primary program-call-cta" onClick={() => setOpen(true)}>
          <Icon name="phone" size={16} /><span>Réserver un appel</span>
        </button>
      )}

      {open && createPortal(
        <div className="checkin-layer" onClick={() => setOpen(false)}>
          <div className="checkin-sheet call-sheet" role="dialog" aria-modal="true" aria-labelledby="call-title" onClick={e => e.stopPropagation()}>
            <div className="checkin-sheet-head">
              <div>
                <div className="card-kicker"><Icon name="phone" size={13} /> APPEL EVOLIA</div>
                <h2 id="call-title">Réserver un appel</h2>
              </div>
              <button className="icon-btn" onClick={() => setOpen(false)} aria-label="Fermer la réservation">
                <Icon name="close" size={17} />
              </button>
            </div>
            <p className="checkin-intro">Choisissez un créneau de 15 minutes. Votre coach vous confirme l’appel dans Messages.</p>
            <div className="call-slots">
              {CALL_SLOTS.map(s => (
                <button
                  type="button"
                  key={s.id}
                  className={'call-slot' + (slot === s.id ? ' on' : '')}
                  aria-pressed={slot === s.id}
                  onClick={() => setSlot(s.id)}
                >
                  <span>{s.day}</span>
                  <strong>{s.time}</strong>
                  <em>{s.coach}</em>
                </button>
              ))}
            </div>
            <button className="btn btn-primary checkin-submit" disabled={!slot} onClick={() => { setBooked(slot); setOpen(false) }}>
              <Icon name="calendar" size={15} /><span>Confirmer l’appel</span>
            </button>
            <button className="btn btn-ghost checkin-skip" onClick={() => setOpen(false)}>Annuler</button>
          </div>
        </div>,
        document.body
      )}
    </section>
  )
}

/* =====================================================
   HUB — dashboard holistique + radar cliquable + coachs adaptatifs
   ===================================================== */

export const RADAR = [
  { axis: 'Corps', v: 72, delta: '+6%', coachId: 'marc', insight: 'Mobilité scapulaire en progrès. 8 420 pas quotidiens maintenus.', rec: 'Séance mobilité 12 min avec Marc' },
  { axis: 'Mind', v: 55, delta: '+4%', coachId: 'elodie', insight: 'Charge cognitive modérée en fin de journée. Clarté matinale stable.', rec: 'Cohérence cardiaque 5 min à 18h30' },
  { axis: 'Social', v: 80, delta: '+9%', coachId: 'ines', insight: 'Interactions professionnelles fluides et limites mieux posées.', rec: 'Maintenir le créneau sans réunion du jeudi' },
  { axis: 'Énergie', v: 38, delta: '-8%', coachId: 'nora', insight: 'Creux énergétique vers 15h lié aux nuits écourtées cette semaine.', rec: 'Protocole hydratation & petit-déjeuner protéiné' },
  { axis: 'Pro', v: 60, delta: '+3%', coachId: 'ines', insight: 'Focus profond tenu sur 3 matinées, dispersion en fin d’après-midi.', rec: 'Bloc deep work 90 min avant 11h' },
  { axis: 'Sommeil', v: 34, delta: '-11%', coachId: 'camille', insight: 'Endormissement retardé et réveil léger vers 3h. Priorité n°1.', rec: 'Respiration 4-7-8 au coucher avec Camille' },
]

export function RadarChart({
  scores,
  selectedAxis,
  onSelectAxis,
  expanded = false,
}: {
  scores: typeof RADAR
  selectedAxis: string | null
  onSelectAxis: (axis: string) => void
  expanded?: boolean
}) {
  const cx = 150, cy = 136, R = expanded ? 96 : 88
  const n = scores.length
  const pt = (i: number, r: number) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / n
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as const
  }
  const ring = (r: number) => scores.map((_, i) => pt(i, r).join(',')).join(' ')
  const shape = scores.map((s, i) => {
    const boost = selectedAxis === s.axis ? Math.min(100, s.v + 5) : s.v
    return pt(i, (boost / 100) * R).join(',')
  }).join(' ')

  return (
    <div className={'radar-wrap' + (expanded ? ' expanded' : '')}>
      <svg viewBox="0 0 300 280" className="radar-svg" role="group" aria-label="Radar de vie interactif">
        <defs>
          <linearGradient id="radarFill" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" className="radar-fill-start" stopOpacity="0.16" />
            <stop offset="50%" className="radar-fill-mid" stopOpacity="0.12" />
            <stop offset="100%" className="radar-fill-end" stopOpacity="0.08" />
          </linearGradient>
          <linearGradient id="radarStroke" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" className="radar-stroke-start" />
            <stop offset="52%" className="radar-stroke-mid" />
            <stop offset="100%" className="radar-stroke-end" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75, 1].map(f => <polygon key={f} points={ring(R * f)} className="radar-ring" />)}
        {scores.map((s, i) => {
          const [x, y] = pt(i, R)
          const isSel = selectedAxis === s.axis
          return <line key={i} x1={cx} y1={cy} x2={x} y2={y} className={'radar-spoke' + (isSel ? ' active' : '')} />
        })}
        <polygon points={shape} className="radar-area" />
        <polygon points={shape} className="radar-data" />
        {scores.map((s, i) => {
          if (selectedAxis !== s.axis) return null
          const [x, y] = pt(i, (Math.min(100, s.v + 5) / 100) * R)
          return (
            <g key={'axis-' + s.axis} className="radar-axis-reveal" aria-hidden="true">
              <line x1={cx} y1={cy} x2={x} y2={y} pathLength={1} className="radar-axis-beam" />
              <circle cx={x} cy={y} r={7} className="radar-axis-ring" />
            </g>
          )
        })}
        {scores.map((s, i) => {
          const boost = selectedAxis === s.axis ? Math.min(100, s.v + 5) : s.v
          const [x, y] = pt(i, (boost / 100) * R)
          const [lx, ly] = pt(i, R + 27)
          const isSel = selectedAxis === s.axis
          return (
            <g
              key={s.axis}
              className={'radar-node' + (isSel ? ' active' : '')}
              onClick={e => { e.stopPropagation(); onSelectAxis(s.axis) }}
              style={{ cursor: 'pointer' }}
            >
              <circle cx={x} cy={y} r={isSel ? 13 : 9} className="radar-dot-halo" />
              <circle cx={x} cy={y} r={isSel ? 5.5 : 4} className="radar-dot" />
              <circle cx={lx} cy={ly} r={22} fill="transparent" />
              <text x={lx} y={ly} className={'radar-label' + (isSel ? ' active' : '')} textAnchor="middle" dominantBaseline="middle">
                {s.axis}
              </text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}

export function Hub({ onOpenCoach, onOpenChat, onOpenEva }: {
  onOpenCoach: (c: Coach) => void
  onOpenChat: (coachId: string) => void
  onOpenEva: (prefill?: string) => void
}) {
  const { name, avatar, quizDomains, program, setThreads, setTab, checkinDate } = useStore()
  const [event, setEvent] = useState<CommunityEvent | null>(null)
  const [joinedEvents, setJoinedEvents] = useState<string[]>([])
  const [joined, setJoined] = useState<string[]>(['a1'])
  const [homeTab, setHomeTab] = useState<'week' | 'events'>('week')
  const [invite, setInvite] = useState<'open' | 'joined' | 'declined'>('open')
  const [quoteIdx, setQuoteIdx] = useState(() => Math.floor(Math.random() * QUOTES.length))
  const [checkinOpen, setCheckinOpen] = useState(false)
  const [checkinToast, setCheckinToast] = useState<string | null>(null)
  const quote = QUOTES[quoteIdx]

  useEffect(() => {
    if (!checkinToast) return
    const timer = window.setTimeout(() => setCheckinToast(null), 3400)
    return () => window.clearTimeout(timer)
  }, [checkinToast])

  /* fin de séance : les élèves peuvent se retrouver en extérieur, puis continuer dans un groupe de chat */
  const joinSessionGroup = () => {
    setThreads(ts => [{
      id: 'g-session-' + Date.now(),
      coachId: 'camille',
      unread: 1,
      messages: [
        { from: 'coach', text: 'Bienvenue dans le groupe de la séance ! Ici on se donne rendez-vous pour marcher ensemble après le cours. Aucune obligation : restez à votre rythme.', time: 'maintenant', author: 'Camille' },
        { from: 'coach', text: 'Je suis libre samedi à 10h pour une marche au parc Monceau, ça tente quelqu’un ?', time: 'maintenant', author: 'Leïla' },
      ],
      group: {
        name: 'Marche du parc · Cohérence cardiaque',
        memberIds: [],
        students: [{ name: 'Leïla B.', hue: '268' }, { name: 'David K.', hue: '208' }, { name: 'Sofia M.', hue: '8' }],
      },
    }, ...ts])
    setInvite('joined')
  }

  /* flux vidéo horizontal, filtré sur les objectifs du parcours */
  const [storyFilter, setStoryFilter] = useState<'objectifs' | 'tous'>('objectifs')
  const stories = useMemo(() => {
    const mine = quizDomains ?? []
    if (storyFilter === 'tous' || mine.length === 0) return STORIES
    const match = STORIES.filter(s => mine.includes(s.domain))
    const rest = STORIES.filter(s => !match.includes(s))
    return [...match, ...rest]
  }, [quizDomains, storyFilter])
  const eventWeekIds = new Set(EVENTS.map(ev => ev.id))
  const myWeek = [
    ...HOME_ANNOUNCEMENTS.filter(a => joined.includes(a.id)),
    ...EVENTS.filter(ev => joinedEvents.includes(ev.id)).map(ev => ({
      id: ev.id,
      title: ev.title,
      host: ev.host,
      when: `${ev.day} ${ev.month.toLowerCase()}`,
      time: ev.time,
      mode: ev.mode,
      tag: ev.tag,
      seats: `${ev.seats} places`,
      place: ev.place,
      note: ev.desc.split('. ')[0],
      img: ev.img,
    })),
  ]

  if (event) {
    return (
      <EventScreen
        ev={event}
        joined={joinedEvents.includes(event.id)}
        onJoin={() => setJoinedEvents(js => js.includes(event.id) ? js.filter(x => x !== event.id) : [...js, event.id])}
        onBack={() => setEvent(null)}
      />
    )
  }

  return (
    <div className="tab-page" data-zone="hub">
      <header className="page-head">
        <div>
          <div className="date-line">{todayLabel()}</div>
          <h1 className="hub-greeting">{greeting()}, {name}</h1>
        </div>
        <div className="head-user">
          <span className="user-presence" aria-hidden />
          <Avatar hue="152" initials={name.slice(0, 1).toUpperCase()} photo={avatar ?? IMAGES.userPhoto} size={44} ring />
        </div>
      </header>

      <section className="card card-quote">
        <div className="quote-mark">“</div>
        <p key={quoteIdx}>{quote.text}</p>
        <div className="quote-src">— {quote.src}</div>
        <button className="quote-refresh" onClick={() => setQuoteIdx((quoteIdx + 1 + Math.floor(Math.random() * (QUOTES.length - 1))) % QUOTES.length)} aria-label="Nouvelle citation">
          <Icon name="refresh" size={15} />
        </button>
      </section>

      {/* APPEL EVOLIA — uniquement dans le parcours dédié */}
      {program && <ProgramCallCard />}

      {/* NOTIFICATIONS — la fin de séance arrive ici, avec le choix de rejoindre ou non le groupe */}
      {!program && (
      <section className="card" data-zone="alerts">
        <div className="feed-head">
          <h2>Notifications</h2>
          <span className="tag mini">{invite === 'open' ? 2 : 1} nouvelle{invite === 'open' ? 's' : ''}</span>
        </div>

        <div className="alert-feed">
          {invite === 'open' && (
            <article className="alert-item glass-lite">
              <div className="alert-item-head">
                <span className="alert-ico"><Icon name="users" size={15} /></span>
                <div>
                  <strong>Votre séance vient de se terminer.</strong>
                  <span>Cohérence cardiaque · 20 min · Camille Durand</span>
                </div>
              </div>
              <p>Souhaitez-vous être ajouté au groupe de chat de la séance ?</p>
              <div className="row">
                <button className="btn btn-ghost sm" onClick={joinSessionGroup}>
                  <Icon name="users" size={13} /><span>Rejoindre le groupe</span>
                </button>
                <button className="btn btn-ghost sm" onClick={() => setInvite('declined')}>
                  <span>Non merci</span>
                </button>
              </div>
            </article>
          )}

          {invite === 'joined' && (
            <article className="alert-item glass-lite on">
              <div className="alert-item-head">
                <span className="alert-ico ok"><Icon name="check" size={15} /></span>
                <div>
                  <strong>Vous avez rejoint le groupe de la séance.</strong>
                  <span>Les messages arrivent dans l’onglet Messages.</span>
                </div>
              </div>
              <div className="row">
                <button className="btn btn-soft sm" onClick={() => setTab('synergy')}>
                  <Icon name="chat" size={13} /><span>Ouvrir la conversation</span>
                </button>
              </div>
            </article>
          )}

          {invite === 'declined' && (
            <article className="alert-item glass-lite muted">
              <div className="alert-item-head">
                <span className="alert-ico"><Icon name="shield" size={15} /></span>
                <div>
                  <strong>Vous restez hors du groupe de cette séance.</strong>
                  <span>Vous pourrez rejoindre une prochaine séance, sans engagement.</span>
                </div>
              </div>
            </article>
          )}

          <article className="alert-item glass-lite">
            <div className="alert-item-head">
              <span className="alert-ico"><Icon name="chat" size={15} /></span>
              <div>
                <strong>Camille vous a répondu.</strong>
                <span>Il y a 12 min · dans votre onglet Messages</span>
              </div>
            </div>
            <div className="row">
              <button className="btn btn-ghost sm" onClick={() => onOpenChat('camille')}>
                <Icon name="send" size={12} /><span>Répondre</span>
              </button>
            </div>
          </article>
        </div>
      </section>
      )}

      {/* CE QUI SE PASSE CETTE SEMAINE — parcours EVOLIA */}
      {program && (
        <section className="card" data-zone="home-feed">
          <div className="feed-head">
            <h2>Ce qui se passe cette semaine</h2>
            <div className="subtabs feed-tabs">
              {([['week', 'Ma semaine'], ['events', 'Événements']] as const).map(([id, label]) => (
                <button key={id} className={'subtab' + (homeTab === id ? ' on' : '')} onClick={() => setHomeTab(id)}>
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="feed-list">
            {homeTab === 'week' && myWeek.map(a => {
              const isEvent = eventWeekIds.has(a.id)
              const on = isEvent ? joinedEvents.includes(a.id) : joined.includes(a.id)
              const toggleWeek = () => {
                if (isEvent) {
                  setJoinedEvents(js => on ? js.filter(x => x !== a.id) : [...js, a.id])
                } else {
                  setJoined(js => on ? js.filter(x => x !== a.id) : [...js, a.id])
                }
              }
              return (
                <article className={'feed-item glass-lite' + (on ? ' on' : '')} key={a.id}>
                  <img className="feed-img" src={a.img} alt="" loading="lazy" />
                  <div className="feed-body">
                    <div className="feed-meta">
                      <span className="tag mini">{a.tag}</span>
                      <span className="feed-time">
                        <Icon name={a.mode === 'Visio' ? 'video' : 'location'} size={11} /> {a.when} · {a.time}
                      </span>
                    </div>
                    <strong>{a.title}</strong>
                    <span className="feed-sub">{a.host} · {a.place} · {a.seats}</span>
                    <p className="feed-note">{a.note}</p>
                    <button
                      className={'feed-join' + (on ? ' on' : '')}
                      onClick={toggleWeek}
                      aria-pressed={on}
                    >
                      <Icon name={on ? 'check' : 'plus'} size={13} />
                      <span>{on ? 'Inscrit' : 'Rejoindre'}</span>
                    </button>
                  </div>
                </article>
              )
            })}
            {homeTab === 'week' && myWeek.length === 0 && (
              <div className="empty">
                <Icon name="calendar" size={26} />
                <p>Aucun événement inscrit cette semaine.</p>
                <button className="link-btn" onClick={() => setHomeTab('events')}>Voir les événements</button>
              </div>
            )}
            {homeTab === 'events' && EVENTS.map(ev => {
              const on = joinedEvents.includes(ev.id)
              return (
                <article className={'feed-item glass-lite' + (on ? ' on' : '')} key={ev.id} onClick={() => setEvent(ev)}>
                  <img className="feed-img" src={ev.img} alt="" loading="lazy" />
                  <div className="feed-body">
                    <div className="feed-meta">
                      <span className="tag mini">{ev.tag}</span>
                      <span className="feed-time">
                        <Icon name={ev.mode === 'Visio' ? 'video' : 'location'} size={11} /> {ev.day} {ev.month} · {ev.time}
                      </span>
                    </div>
                    <strong>{ev.title}</strong>
                    <span className="feed-sub">{ev.host} · {ev.place} · {ev.seats} places</span>
                    <p className="feed-note">{ev.desc}</p>
                    <button
                      className={'feed-join' + (on ? ' on' : '')}
                      onClick={e => { e.stopPropagation(); setJoinedEvents(js => on ? js.filter(x => x !== ev.id) : [...js, ev.id]) }}
                      aria-pressed={on}
                    >
                      <Icon name={on ? 'check' : 'plus'} size={13} />
                      <span>{on ? 'Inscrit' : 'S’inscrire'}</span>
                    </button>
                  </div>
                </article>
              )
            })}
          </div>

          <div className="feed-sessions">
            <div className="block-title" style={{ marginTop: 0 }}>Vos prochains rendez-vous</div>
            <div className="sessions">
              {SESSIONS.map(s => {
                const c = COACHES.find(x => x.id === s.coachId)!
                return (
                  <button className="session" key={s.id} onClick={() => onOpenCoach(c)}>
                    <div className="date-box"><strong>{s.day}</strong><span>{s.month}</span></div>
                    <div className="session-info">
                      <div className="session-time"><Icon name="clock" size={12} /> {s.time} · {s.mode}</div>
                      <strong>{c.name}</strong>
                      <span>{s.title} · {s.duration} min</span>
                    </div>
                    <span className="chev"><Icon name="chevron-right" size={15} /></span>
                  </button>
                )
              })}
            </div>
          </div>
        </section>
      )}

      {/* RENDEZ-VOUS — parcours classique */}
      {!program && (
      <section className="card card-sessions" data-zone="sessions">
        <h2>Vos prochains rendez-vous</h2>
        <div className="sessions" style={{ marginTop: 10 }}>
          {SESSIONS.map(s => {
            const c = COACHES.find(x => x.id === s.coachId)!
            return (
              <button className="session" key={s.id} onClick={() => onOpenCoach(c)}>
                <div className="date-box"><strong>{s.day}</strong><span>{s.month}</span></div>
                <div className="session-info">
                  <div className="session-time"><Icon name="clock" size={12} /> {s.time} · {s.mode}</div>
                  <strong>{c.name}</strong>
                  <span>{s.title} · {s.duration} min</span>
                </div>
                <span className="chev"><Icon name="chevron-right" size={15} /></span>
              </button>
            )
          })}
        </div>
      </section>
      )}

      {program && (
      <section className="card" data-zone="stories">
        <h2>Des parcours qui ressemblent au vôtre</h2>
        <div className="msg-filters" style={{ marginTop: 8 }}>
          {([['objectifs', 'Pour vous'], ['tous', 'Tout le fil']] as const).map(([id, label]) => (
            <button key={id} className={'msg-filter' + (storyFilter === id ? ' on' : '')} onClick={() => setStoryFilter(id)}>
              {label}
            </button>
          ))}
        </div>
        <div className="story-feed">
          {stories.map(s => (
            <article className="story-slide" key={s.id}>
              <img className="story-img" src={s.poster} alt="" loading="lazy" />
              <span className="story-wash" aria-hidden />
              <div className="story-body">
                <div className="story-top">
                  <span className="story-kind">
                    <Icon name={s.kind === 'Podcast' ? 'mic' : 'video'} size={11} /> {s.kind}
                  </span>
                  <span className="story-dur">{s.duration}</span>
                </div>
                <h3>{s.title}</h3>
                <p className="story-quote">{s.quote}</p>
                <span className="story-by">{s.author}</span>
              </div>
            </article>
          ))}
        </div>
      </section>
      )}
      {!program && <EvolutionJournal onOpenChat={onOpenChat} onOpenEva={onOpenEva} />}

      <div className="v1-checkin-space" aria-hidden />
      <CheckInFlow
        open={checkinOpen}
        onClose={() => setCheckinOpen(false)}
        onComplete={() => setCheckinToast('C’est noté. Votre radar s’ajuste.')}
      />
      {createPortal(
        <>
          <CheckInDock done={checkinDate === localDayKey()} onOpen={() => setCheckinOpen(true)} />
          {checkinToast && (
            <div className="v1-checkin-toast" role="status">
              <Icon name="check" size={13} /><span>{checkinToast}</span>
            </div>
          )}
        </>,
        document.body,
      )}
    </div>
  )
}

/* =====================================================
   CARNET D'ÉVOLUTION — composant partagé (Hub & onglet dédié)
   ===================================================== */

const CARNET_MOODS = ['Léger', 'Fatigué', 'Tendu', 'Motivé']
const CARNET_PROMPTS = [
  'Qu’est-ce qui vous a redonné de l’énergie aujourd’hui ?',
  'Quel moment de la journée mérite d’être répété demain ?',
  'Qu’avez-vous appris sur vous cette semaine ?',
]

export function EvolutionJournal({ onOpenChat, onOpenEva, rich = false }: {
  onOpenChat: (coachId: string) => void
  onOpenEva: (prefill?: string) => void
  rich?: boolean
}) {
  const [entries, setEntries] = useState<{ id: string; date: string; text: string; tag: string }[]>([
    { id: 'j1', date: 'Aujourd’hui · 08:15', text: 'Réveil plus clair après 4 cycles de 4-7-8 hier soir. Moins de raideur dans la nuque.', tag: 'Sommeil' },
    { id: 'j2', date: 'Hier · 21:40', text: 'Journée dense mais pas d’épuisement en fin d’après-midi grâce au protocole de Nora.', tag: 'Énergie' },
  ])
  const [draft, setDraft] = useState('')
  const [recording, setRecording] = useState(false)
  const [secs, setSecs] = useState(0)
  const [transcribing, setTranscribing] = useState(false)
  const [mood, setMood] = useState<string | null>(null)
  const [promptIdx, setPromptIdx] = useState(0)
  const [shareOpen, setShareOpen] = useState(false)
  const areaRef = useRef<HTMLTextAreaElement>(null)
  const timer = useRef<ReturnType<typeof setInterval> | null>(null)
  useEffect(() => () => { if (timer.current) clearInterval(timer.current) }, [])

  const toggleRec = () => {
    if (recording) {
      setRecording(false)
      if (timer.current) clearInterval(timer.current)
      if (secs > 0) {
        setTranscribing(true)
        setTimeout(() => {
          setTranscribing(false)
          setDraft(d => (d ? d + ' ' : '') + 'Note vocale transcrite par EVA : la respiration m’a aidé à stabiliser mon attention avant les réunions.')
        }, 1000)
      }
      setSecs(0)
    } else {
      setRecording(true)
      timer.current = setInterval(() => setSecs(s => s + 1), 1000)
    }
  }

  const saveEntry = () => {
    if (!draft.trim()) return
    setEntries(es => [{ id: 'j' + Date.now(), date: 'À l’instant', text: draft.trim(), tag: mood ?? 'Journal' }, ...es])
    setDraft('')
    setMood(null)
  }

  return (
    <section className="card" data-zone="journal">
      <div className="row between" style={{ marginTop: 0, marginBottom: rich ? 10 : 0 }}>
        <h2 style={{ margin: 0 }}>{rich ? 'Écrire dans mon carnet' : 'Carnet d’évolution'}</h2>
        {rich && <span className="tag mini">{entries.length} notes</span>}
      </div>

      {rich && (
        <>
          <div className="journal-mood">
            <span className="journal-mood-q">Comment vous sentez-vous ?</span>
            <div className="mood-row">
              {CARNET_MOODS.map(m => (
                <button
                  key={m}
                  className={'mood-chip' + (mood === m ? ' on' : '')}
                  onClick={() => setMood(mood === m ? null : m)}
                  aria-pressed={mood === m}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
          <div className="journal-prompt glass-lite">
            <div className="journal-prompt-head">
              <span><Icon name="sparkle" size={12} /> QUESTION DU SOIR</span>
              <button className="link-btn" onClick={() => setPromptIdx(i => (i + 1) % CARNET_PROMPTS.length)}>Autre</button>
            </div>
            <p>{CARNET_PROMPTS[promptIdx]}</p>
            <button className="link-btn" onClick={() => areaRef.current?.focus()}>Répondre dans mon carnet</button>
          </div>
        </>
      )}

      <textarea
        ref={areaRef}
        className="journal"
        rows={3}
        placeholder={rich ? 'Écrire librement, ou répondre à la question du soir…' : 'Noter une prise de conscience, un ressenti ou dicter…'}
        value={draft}
        onChange={e => setDraft(e.target.value)}
      />

      <div className="row" style={{ marginTop: 10, marginBottom: 14 }}>
        <button className={'mic-btn' + (recording ? ' rec' : '')} onClick={toggleRec} aria-label="Dicter une note">
          <Icon name={recording ? 'pause' : 'mic'} size={18} />
          {recording && <span className="mic-wave"><i /><i /><i /></span>}
          {recording && <em>{String(Math.floor(secs / 60)).padStart(2, '0')}:{String(secs % 60).padStart(2, '0')}</em>}
        </button>
        {transcribing
          ? <span className="ai-status"><i className="dot pulsing" /> Transcription IA…</span>
          : recording
            ? <span className="ai-status">J’écoute…</span>
            : null}
        <div style={{ flex: 1 }} />
        <button className="btn btn-primary sm" onClick={saveEntry}>
          <Icon name="check" size={14} /><span>Enregistrer</span>
        </button>
      </div>

      <div className="eco-journal-list">
        {entries.map(j => (
          <div key={j.id} className="eco-journal-item glass-lite">
            <div className="row between" style={{ marginTop: 0, marginBottom: 4 }}>
              <span className="dim" style={{ fontSize: 11 }}>{j.date}</span>
              <span className="tag mini">{j.tag}</span>
            </div>
            <p style={{ fontSize: 13 }}>{j.text}</p>
          </div>
        ))}
      </div>

      <div className="row" style={{ marginTop: 12 }}>
        <button className="btn btn-soft sm" onClick={() => onOpenEva('Analyse mon journal de la semaine')}>
          <Icon name="sparkle" size={13} /><span>Faire synthétiser par EVA</span>
        </button>
        <button className="btn btn-ghost sm" onClick={() => setShareOpen(v => !v)} aria-expanded={shareOpen}>
          <Icon name="chat" size={13} /><span>Partager avec mon coach</span>
        </button>
      </div>

      {shareOpen && (
        <div className="journal-share glass-lite">
          <div className="row between" style={{ marginTop: 0, marginBottom: 6 }}>
            <span className="card-kicker" style={{ margin: 0 }}>PARTAGER AVEC</span>
            <button className="link-btn" onClick={() => setShareOpen(false)}>Annuler</button>
          </div>
          <div className="journal-share-row">
            {COACH_TEAM.map(t => {
              const c = COACHES.find(x => x.id === t.coachId)
              if (!c) return null
              return (
                <button
                  key={c.id}
                  className="journal-share-coach"
                  onClick={() => { setShareOpen(false); onOpenChat(c.id) }}
                >
                  <Avatar hue={c.hue} initials={c.initials} photo={c.photo} size={26} />
                  <span>{c.name.split(' ')[0]}</span>
                </button>
              )
            })}
          </div>
        </div>
      )}
    </section>
  )
}

/* =====================================================
   CARNET — onglet dédié du parcours EVOLIA
   ===================================================== */

export function Carnet({ onOpenChat, onOpenEva }: {
  onOpenChat: (coachId: string) => void
  onOpenEva: (prefill?: string) => void
}) {
  const { name, program } = useStore()
  const next = SESSIONS[0]
  const nextCoach = COACHES.find(c => c.id === next.coachId)!
  const week = [
    { label: 'L', on: false }, { label: 'M', on: false }, { label: 'M', on: false },
    { label: 'J', on: true }, { label: 'V', on: true }, { label: 'S', on: false }, { label: 'D', on: false },
  ]
  return (
    <div className="tab-page carnet-page" data-zone="carnet">
      <header className="page-head">
        <div>
          <div className="date-line">CARNET D’ÉVOLUTION · {program ? 'PROGRAMME EVOLIA' : name.toUpperCase()}</div>
          <h1>Votre carnet,<br />vos mots.</h1>
          <p>Deux minutes pour poser ce qui compte. EVA relie vos notes à votre cap, et vous choisissez ce qui est partagé.</p>
        </div>
      </header>

      <section className="card carnet-hero" data-zone="carnet-week">
        <div className="carnet-hero-top">
          <div>
            <div className="card-kicker"><Icon name="sparkle" size={12} /> CETTE SEMAINE</div>
            <h2>Deux jours de suite. Bravo!</h2>
            <p>La régularité compte plus que la longueur. Une ligne suffit.</p>
          </div>
          <div className="carnet-score"><strong>2</strong><span>jours</span></div>
        </div>

        <div className="carnet-week" aria-label="Jours notés cette semaine">
          {week.map((d, k) => (
            <span key={k} className={'carnet-day' + (d.on ? ' on' : '')}>
              <i />
              <em>{d.label}</em>
            </span>
          ))}
        </div>

        <div className="carnet-themes">
          <span className="carnet-theme"><i className="dot" /> Sommeil · 2 notes</span>
          <span className="carnet-theme"><i className="dot" /> Énergie · 1 note</span>
        </div>

        <div className="carnet-eva glass-lite">
          <EvaAvatar size={22} />
          <div>
            <strong>Ce que EVA retient</strong>
            <p>Vos notes relient le sommeil à votre énergie du matin. Le rituel du soir semble faire effet : on le garde cette semaine.</p>
          </div>
          <button className="btn btn-soft sm carnet-eva-btn" onClick={() => onOpenEva('Fais la synthèse de mon carnet de la semaine')}>Approfondir</button>
        </div>

        <div className="carnet-next">
          <Icon name="calendar" size={13} />
          <span>Prochain point : <strong>{nextCoach.name.split(' ')[0]} · {next.day} {next.month.toLowerCase()} · {next.time}</strong></span>
          <button className="btn btn-ghost sm carnet-next-btn" onClick={() => onOpenChat(next.coachId)}>Préparer</button>
        </div>
      </section>

      <EvaCarnetActions />

      <EvolutionJournal onOpenChat={onOpenChat} onOpenEva={onOpenEva} rich />
    </div>
  )
}

/* =====================================================
   EXPLORER — recherche + filtres
   ===================================================== */

/* Vignettes vidéo des coachs — format vertical, défilement automatique de 2 s */
function CoachShorts({ onOpenCoach }: { onOpenCoach: (c: Coach) => void }) {
  const shorts = useMemo(() => COACHES.filter(c => c.video), [])
  const [active, setActive] = useState(0)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    if (paused || shorts.length === 0) return
    const t = setTimeout(() => setActive(v => (v + 1) % shorts.length), 2000)
    return () => clearTimeout(t)
  }, [active, paused, shorts.length])

  if (shorts.length === 0) return null

  return (
    <section className="shorts-block" data-zone="shorts">
      <div className="shorts-head">
        <h2>Découvrir</h2>
      </div>
      <div
        className="shorts-row"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onTouchStart={() => setPaused(true)}
      >
        {shorts.map((c, i) => (
          <button
            key={c.id}
            className={'short-card' + (i === active ? ' on' : '')}
            onClick={() => { setActive(i); onOpenCoach(c) }}
            aria-label={`${c.name} — ${c.role}, vidéo ${c.video!.duration}`}
          >
            <img src={c.video!.thumb} alt="" loading="lazy" />
            <span className="short-shade" aria-hidden />
            {i === active && <span key={active} className="short-progress" aria-hidden><i /></span>}
            <span className="short-play"><Icon name="play" size={13} /></span>
            <span className="short-meta">
              <strong>{c.name.split(' ')[0]}</strong>
              <span>{c.domains[0]} · {c.video!.duration}</span>
            </span>
          </button>
        ))}
      </div>
    </section>
  )
}

export function LegacyExplorer({ onOpenCoach }: { onOpenCoach: (c: Coach) => void }) {
  const { quizDomains, followedCoachIds, guest, program } = useStore()
  const [q, setQ] = useState('')
  const [city, setCity] = useState<string | null>(null)
  const [showFilters, setShowFilters] = useState(false)
  const cities = [...new Set(COACHES.map(c => c.city))]
  /* accès invité : textes seuls, sans photos */
  const textOnly = guest
  const filterCount = city ? 1 : 0

  const results = useMemo(() => COACHES.filter(c => {
    const ql = q.toLowerCase()
    const matchQ = !ql || c.name.toLowerCase().includes(ql) || c.role.toLowerCase().includes(ql) || c.tags.some(t => t.toLowerCase().includes(ql))
    const matchC = !city || c.city === city
    return matchQ && matchC
  }), [q, city])

  return (
    <div className="tab-page">
      <header className="page-head">
        <div>
          <div className="date-line">{program ? 'L’ÉQUIPE' : 'EXPLORER'}</div>
          <h1 className={textOnly ? 'explorer-slogan' : undefined}>
            {program ? <>Votre équipe<br />d’accompagnement.</> : <>Les bonnes personnes<br />au bon moment.</>}
          </h1>
        </div>
      </header>

      <div className="search-toolbar">
        <div className="search glass-lite">
          <Icon name="search" size={17} />
          <input placeholder="Domaine, prénom, spécialité…" value={q} onChange={e => setQ(e.target.value)} />
        </div>
        <button
          className={'filter-btn glass-lite' + (showFilters || filterCount > 0 ? ' on' : '')}
          onClick={() => setShowFilters(v => !v)}
          aria-label="Filtrer par lieu et format"
          aria-expanded={showFilters}
        >
          <Icon name="grid" size={17} />
          {filterCount > 0 && <em>{filterCount}</em>}
        </button>
      </div>

      {showFilters && (
        <div className="filter-panel glass-lite">
          <div className="filter-sub">Lieu</div>
          <div className="chip-row" style={{ marginBottom: 0 }}>
            {cities.map(ci => (
              <button key={ci} className={'chip glass-lite' + (city === ci ? ' on' : '')} onClick={() => setCity(city === ci ? null : ci)}>{ci}</button>
            ))}
          </div>
        </div>
      )}

      {!textOnly && <CoachShorts onOpenCoach={onOpenCoach} />}

      <div className="count-line">Tous</div>

      <div className="coach-list">
        {results.map(c => {
          const isFollowed = followedCoachIds.includes(c.id)
          return (
            <article className={'coach-line' + (textOnly ? ' text-only' : '')} key={c.id} onClick={() => onOpenCoach(c)}>
              {!textOnly && <Avatar hue={c.hue} initials={c.initials} photo={c.photo} size={54} ring={isFollowed} />}
              <div className="coach-id">
                <strong>{c.name}{quizDomains.some(d => c.domains.includes(d as any)) && <em className="match-dot" />}</strong>
                <span>{c.role}</span>
                <div className="coach-meta">
                  <span className="rating"><Icon name="star" size={12} /> {c.rating}</span>
                  <span><Icon name="location" size={12} /> {c.city} · {c.mode}</span>
                </div>
              </div>
              {!program && <strong className="price-line-s">{c.price} €</strong>}
            </article>
          )
        })}
        {results.length === 0 && (
          <div className="empty">
            <Icon name="compass" size={30} />
            <p>Aucun accompagnant ne correspond.<br />Élargissez vos filtres.</p>
          </div>
        )}
      </div>

      <footer className="tab-footer">Coachs vérifiés et certifiés · paiement sécurisé</footer>
    </div>
  )
}

/* =====================================================
   EXPLORER — carte interactive & consultations visio
   ===================================================== */

const EXPLORER_DOMAIN_FILTERS = ['Stress', 'Sommeil', 'Nutrition', 'Mouvement', 'Mental', 'Confiance', 'Carrière']
const EXPLORER_TODAY_IDS = new Set(['camille', 'marc', 'ines', 'nora'])
const EXPLORER_PRICE_CAPS: Array<number | null> = [null, 65, 75, 85]
const EXPLORER_MAP_POSITIONS: Record<string, { x: number; y: number; distance: string }> = {
  marc: { x: 24, y: 37, distance: '1,2 km' },
  ines: { x: 73, y: 50, distance: '2,4 km' },
  karim: { x: 38, y: 55, distance: '3,1 km' },
}

type ExplorerMode = 'all' | 'presentiel' | 'distance'

function ExplorerMapArt() {
  return (
    <svg className="xmap-art" viewBox="0 0 430 640" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="430" height="640" className="xmap-ground" />
      <g className="xmap-blocks">
        <rect x="24" y="82" width="92" height="58" rx="7" />
        <rect x="130" y="64" width="62" height="76" rx="7" />
        <rect x="206" y="100" width="88" height="42" rx="7" />
        <rect x="310" y="76" width="80" height="70" rx="7" />
        <rect x="44" y="184" width="66" height="64" rx="7" />
        <rect x="124" y="178" width="92" height="42" rx="7" />
        <rect x="245" y="174" width="56" height="82" rx="7" />
        <rect x="327" y="184" width="62" height="56" rx="7" />
        <rect x="58" y="292" width="84" height="46" rx="7" />
        <rect x="172" y="270" width="54" height="72" rx="7" />
        <rect x="252" y="292" width="72" height="44" rx="7" />
        <rect x="342" y="278" width="54" height="64" rx="7" />
        <rect x="38" y="382" width="56" height="62" rx="7" />
        <rect x="118" y="386" width="78" height="42" rx="7" />
        <rect x="236" y="382" width="86" height="56" rx="7" />
        <rect x="342" y="378" width="48" height="68" rx="7" />
        <rect x="76" y="482" width="92" height="44" rx="7" />
        <rect x="204" y="474" width="58" height="64" rx="7" />
        <rect x="290" y="486" width="86" height="42" rx="7" />
      </g>
      <g className="xmap-parks">
        <rect x="252" y="232" width="82" height="44" rx="16" />
        <circle cx="278" cy="250" r="5" />
        <circle cx="300" cy="258" r="7" />
        <circle cx="314" cy="244" r="4" />
      </g>
      <path className="xmap-water" d="M-24 436 C 44 400, 80 470, 164 438 S 298 356, 454 408" />
      <g className="xmap-roads">
        <path d="M-30 166 C 70 190, 130 152, 214 184 S 354 226, 460 182" />
        <path d="M-24 356 C 74 334, 126 366, 210 344 S 358 300, 456 340" />
        <path d="M98 -20 C 120 86, 108 184, 166 258 S 226 410, 218 660" />
        <path d="M344 -20 C 318 98, 358 190, 326 276 S 292 450, 330 660" />
        <path d="M-20 520 C 88 494, 132 548, 224 518 S 354 470, 456 508" />
        <path className="xmap-footpath" d="M26 266 C 96 244, 144 278, 196 260 S 290 226, 358 250" />
      </g>
    </svg>
  )
}

function ExplorerCoachCard({ coach, active, textOnly, variant, quizDomains, onSelect, onOpenCoach }: {
  coach: Coach
  active: boolean
  textOnly: boolean
  variant: 'sheet' | 'list'
  quizDomains: string[]
  onSelect: (id: string) => void
  onOpenCoach: (c: Coach) => void
}) {
  const isVisio = coach.mode === 'À distance'
  const today = EXPLORER_TODAY_IDS.has(coach.id)
  const spot = EXPLORER_MAP_POSITIONS[coach.id]
  const isMatch = coach.domains.some(domain => quizDomains.includes(domain))

  return (
    <article
      className={'xcoach-card ' + variant + (active ? ' active' : '')}
      data-coach-card={coach.id}
      tabIndex={0}
      aria-label={`${coach.name}, ${coach.role}`}
      aria-current={active ? 'true' : undefined}
      onClick={() => onSelect(coach.id)}
      onKeyDown={event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          onSelect(coach.id)
        }
      }}
    >
      <div className="xcoach-top">
        <Avatar hue={coach.hue} initials={coach.initials} photo={textOnly ? undefined : coach.photo} size={46} />
        <div className="xcoach-id">
          <strong>
            {coach.name}
            {isMatch && <span className="xcoach-match" title="Correspond à votre profil" aria-label="Correspond à votre profil" />}
          </strong>
          <span>{coach.role}</span>
        </div>
        <span className={'xmode' + (isVisio ? ' visio' : '')}>
          <Icon name={isVisio ? 'video' : 'location'} size={11} /> {isVisio ? 'Visio' : 'Présentiel'}
        </span>
      </div>

      <div className="xcoach-meta">
        <span className="xcoach-rating"><Icon name="star" size={11} /> {coach.rating.toFixed(1).replace('.', ',')}</span>
        <span>{isVisio ? 'Sans déplacement' : `${spot?.distance ?? 'Secteur'} · près de vous`}</span>
        {today && <span className="xcoach-today"><i /> Aujourd’hui</span>}
      </div>

      <div className="xcoach-next">
        <Icon name="calendar" size={12} /> Prochain créneau <strong>{coach.slots[0]}</strong>
      </div>

      <div className="xcoach-foot">
        <span className="xcoach-price"><strong>{coach.price} €</strong><em> / séance</em></span>
        <button
          type="button"
          className="xreserve"
          onClick={event => { event.stopPropagation(); onOpenCoach(coach) }}
        >
          Réserver <Icon name="arrow-right" size={12} />
        </button>
      </div>
    </article>
  )
}

export function Explorer({ onOpenCoach }: { onOpenCoach: (c: Coach) => void }) {
  const { quizDomains, guest } = useStore()
  const [query, setQuery] = useState('')
  const [mode, setMode] = useState<ExplorerMode>('all')
  const [domain, setDomain] = useState<string | null>(null)
  const [domainOpen, setDomainOpen] = useState(false)
  const [todayOnly, setTodayOnly] = useState(false)
  const [priceCap, setPriceCap] = useState<number | null>(null)
  const [activeId, setActiveId] = useState<string | null>(null)
  const [sheetExpanded, setSheetExpanded] = useState(false)
  const [drag, setDrag] = useState(0)
  const dragStart = useRef<number | null>(null)
  const didDrag = useRef(false)
  const cardsRef = useRef<HTMLDivElement>(null)
  const textOnly = guest

  const results = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const matches = COACHES.filter(coach => {
      if (mode === 'presentiel' && coach.mode !== 'Présentiel') return false
      if (mode === 'distance' && coach.mode !== 'À distance') return false
      if (domain && !coach.domains.some(item => item === domain) && !coach.tags.includes(domain)) return false
      if (todayOnly && !EXPLORER_TODAY_IDS.has(coach.id)) return false
      if (priceCap !== null && coach.price > priceCap) return false
      if (!needle) return true
      return [coach.name, coach.role, coach.city, coach.mode, ...coach.tags, ...coach.domains]
        .join(' ')
        .toLowerCase()
        .includes(needle)
    })
    return mode === 'distance'
      ? matches
      : [...matches].sort((a, b) => Number(b.mode === 'Présentiel') - Number(a.mode === 'Présentiel'))
  }, [query, mode, domain, todayOnly, priceCap])

  useEffect(() => {
    if (results.length === 0) {
      if (activeId !== null) setActiveId(null)
      return
    }
    if (!activeId || !results.some(coach => coach.id === activeId)) setActiveId(results[0].id)
  }, [results, activeId])

  useEffect(() => {
    if (mode === 'distance') return
    const preferred = results.find(coach => coach.mode === 'Présentiel') ?? results[0]
    if (preferred) setActiveId(preferred.id)
  }, [mode])

  useEffect(() => {
    if (!activeId || mode === 'distance') return
    const row = cardsRef.current
    const card = row?.querySelector<HTMLElement>(`[data-coach-card="${activeId}"]`)
    if (!row || !card) return
    row.scrollTo({ left: card.offsetLeft - (row.clientWidth - card.clientWidth) / 2, behavior: 'auto' })
  }, [activeId, mode])

  const mapResults = results.filter(coach => coach.mode === 'Présentiel')
  const hasFilters = Boolean(query || domain || todayOnly || priceCap !== null)
  const changeMode = (next: ExplorerMode) => {
    setMode(next)
    setDomainOpen(false)
    if (next === 'distance') setSheetExpanded(false)
  }
  const nextPrice = () => {
    const index = EXPLORER_PRICE_CAPS.indexOf(priceCap)
    setPriceCap(EXPLORER_PRICE_CAPS[(index + 1) % EXPLORER_PRICE_CAPS.length])
  }
  const resetFilters = () => {
    setQuery('')
    setDomain(null)
    setTodayOnly(false)
    setPriceCap(null)
    setDomainOpen(false)
  }
  const onGripDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    dragStart.current = event.clientY
    didDrag.current = false
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  const onGripMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (dragStart.current === null) return
    const delta = event.clientY - dragStart.current
    if (Math.abs(delta) > 8) didDrag.current = true
    setDrag(delta)
  }
  const onGripUp = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (dragStart.current === null) return
    const delta = event.clientY - dragStart.current
    dragStart.current = null
    setDrag(0)
    if (delta < -32) setSheetExpanded(true)
    else if (delta > 32) setSheetExpanded(false)
    window.setTimeout(() => { didDrag.current = false }, 0)
  }

  const sheetTitle = mode === 'presentiel' ? 'Présentiel près de vous' : 'Autour de vous'

  return (
    <div className="explorer-screen" data-view={mode}>
      <header className="xheader">
        <div className="xheader-top">
          <div>
            <div className="xheader-kicker">EXPLORER</div>
            <h1 className="xheader-title">{mode === 'distance' ? 'En visio, partout.' : 'Trouvez votre coach.'}</h1>
          </div>
          <div className="xheader-count" aria-live="polite">
            <strong>{results.length}</strong>
            <span>coachs</span>
          </div>
        </div>

        <div className="xsearch">
          <Icon name="search" size={16} />
          <input
            type="search"
            value={query}
            onChange={event => setQuery(event.target.value)}
            placeholder="Nom, spécialité, ville…"
            aria-label="Rechercher un coach"
          />
          {query && (
            <button type="button" className="xsearch-clear" onClick={() => setQuery('')} aria-label="Effacer la recherche">
              <Icon name="close" size={13} />
            </button>
          )}
        </div>

        <div className="xseg" role="group" aria-label="Mode de consultation">
          {([['all', 'Tous'], ['presentiel', 'Présentiel'], ['distance', 'Distanciel']] as const).map(([value, label]) => (
            <button
              type="button"
              key={value}
              className={'xseg-btn' + (mode === value ? ' on' : '')}
              aria-pressed={mode === value}
              onClick={() => changeMode(value)}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="xfilters" aria-label="Filtres de recherche">
          <button
            type="button"
            className={'xpill' + (domain || domainOpen ? ' on' : '')}
            aria-expanded={domainOpen}
            aria-controls="explorer-domains"
            onClick={() => setDomainOpen(open => !open)}
          >
            <Icon name="grid" size={12} /> {domain ?? 'Domaine'}
            <span className={'xchevron' + (domainOpen ? ' up' : '')}><Icon name="chevron-right" size={10} /></span>
          </button>
          <button
            type="button"
            className={'xpill' + (todayOnly ? ' on' : '')}
            aria-pressed={todayOnly}
            onClick={() => setTodayOnly(value => !value)}
          >
            <i className="xdot-green" /> Aujourd’hui
          </button>
          <button
            type="button"
            className={'xpill' + (priceCap !== null ? ' on' : '')}
            aria-label={`Tarif maximum : ${priceCap === null ? 'tous les tarifs' : `${priceCap} euros`}. Cliquer pour changer.`}
            onClick={nextPrice}
          >
            Tarif {priceCap !== null && <em>≤ {priceCap} €</em>}
          </button>
          {hasFilters && (
            <button type="button" className="xreset" onClick={resetFilters}>
              <Icon name="refresh" size={11} /> Effacer
            </button>
          )}
        </div>

        {domainOpen && (
          <div className="xdomain-panel" id="explorer-domains" role="group" aria-label="Filtrer par domaine">
            <span className="xdomain-label">DOMAINE</span>
            <div className="xdomain-chips">
              <button
                type="button"
                className={'xchip' + (!domain ? ' on' : '')}
                aria-pressed={!domain}
                onClick={() => setDomain(null)}
              >
                Tous
              </button>
              {EXPLORER_DOMAIN_FILTERS.map(item => (
                <button
                  type="button"
                  key={item}
                  className={'xchip' + (domain === item ? ' on' : '')}
                  aria-pressed={domain === item}
                  onClick={() => setDomain(domain === item ? null : item)}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
        )}
      </header>

      {mode !== 'distance' ? (
        <>
          <div className="xmap" role="region" aria-label="Carte indicative des coachs en présentiel">
            <ExplorerMapArt />
            <span className="xmap-place xmap-place-park" aria-hidden="true">Parc</span>
            <span className="xmap-place xmap-place-center" aria-hidden="true">Centre</span>
            <span className="xmap-origin" aria-hidden="true"><i /><em>Vous</em></span>

            {mapResults.map(coach => {
              const spot = EXPLORER_MAP_POSITIONS[coach.id]
              if (!spot) return null
              const today = EXPLORER_TODAY_IDS.has(coach.id)
              const active = activeId === coach.id
              return (
                <button
                  type="button"
                  key={coach.id}
                  className={'xmarker' + (active ? ' active' : '')}
                  style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
                  aria-label={`${coach.name}, ${coach.tags[0]}, ${coach.price} euros${today ? ', disponible aujourd’hui' : ''}, à ${spot.distance}`}
                  aria-pressed={active}
                  onClick={() => setActiveId(coach.id)}
                >
                  <span className="xmarker-radius" aria-hidden="true" />
                  <span className="xmarker-pin">
                    {!textOnly && <Avatar hue={coach.hue} initials={coach.initials} photo={coach.photo} size={24} />}
                    <span className="xmarker-copy">
                      <strong>{coach.price} €</strong>
                      <em>{coach.tags[0]}</em>
                    </span>
                    {today && <span className="xmarker-live" aria-hidden="true" />}
                  </span>
                </button>
              )
            })}

            {mapResults.length === 0 && (
              <div className="xmap-empty" role="status">
                <Icon name="compass" size={22} />
                <strong>{results.length === 0 ? 'Aucun coach pour ces filtres.' : 'Aucun coach présentiel ici.'}</strong>
                <span>{results.length === 0 ? 'Élargissez vos filtres pour découvrir d’autres profils.' : 'Les consultations visio restent disponibles dans la liste.'}</span>
                {results.length > 0 && (
                  <button type="button" onClick={() => changeMode('distance')}>Voir les visios</button>
                )}
              </div>
            )}
          </div>

          <div
            id="explorer-sheet"
            className={'xsheet' + (sheetExpanded ? ' open' : '') + (drag ? ' dragging' : '')}
            style={drag ? { transform: `translateY(${Math.max(-36, Math.min(36, drag))}px)` } : undefined}
            role="region"
            aria-label={sheetTitle}
          >
            <button
              type="button"
              className="xsheet-grip"
              aria-label={sheetExpanded ? 'Réduire la liste des coachs' : 'Agrandir la liste des coachs'}
              aria-expanded={sheetExpanded}
              aria-controls="explorer-sheet-cards"
              onClick={() => { if (!didDrag.current) setSheetExpanded(open => !open) }}
              onPointerDown={onGripDown}
              onPointerMove={onGripMove}
              onPointerUp={onGripUp}
              onPointerCancel={onGripUp}
            >
              <span />
            </button>
            <div className="xsheet-head">
              <div>
                <strong>{sheetTitle}</strong>
                <span>{results.length} coach{results.length > 1 ? 's' : ''} · {mapResults.length} sur la carte</span>
              </div>
              <button type="button" className="xsheet-toggle" onClick={() => setSheetExpanded(open => !open)} aria-expanded={sheetExpanded}>
                {sheetExpanded ? 'Réduire' : 'Déployer'}
                <span className={sheetExpanded ? 'up' : ''}><Icon name="chevron-right" size={11} /></span>
              </button>
            </div>
            <p className="xsheet-note">
              <Icon name="shield" size={11} /> {mode === 'all' ? 'Les coachs visio sont dans la liste, sans épingle.' : 'Positions approximatives · adresses confidentielles.'}
            </p>
            <div className="xsheet-scroll" id="explorer-sheet-cards" ref={cardsRef}>
              {results.map(coach => (
                <ExplorerCoachCard
                  key={coach.id}
                  coach={coach}
                  active={activeId === coach.id}
                  textOnly={textOnly}
                  variant="sheet"
                  quizDomains={quizDomains}
                  onSelect={setActiveId}
                  onOpenCoach={onOpenCoach}
                />
              ))}
              {results.length === 0 && (
                <div className="xempty">
                  <Icon name="compass" size={24} />
                  <strong>Aucun coach ne correspond.</strong>
                  <span>Élargissez vos filtres pour voir plus de profils.</span>
                  <button type="button" onClick={resetFilters}>Réinitialiser</button>
                </div>
              )}
            </div>
          </div>
        </>
      ) : (
        <div className="xlist" role="region" aria-label="Consultations à distance" aria-live="polite">
          <div className="xlist-head">
            <div className="xheader-kicker">CONSULTATIONS VISIO</div>
            <h2>Sans déplacement.</h2>
            <p>Des accompagnants partout en France, en visio sécurisée.</p>
          </div>
          <div className="xlist-count">{results.length} coach{results.length > 1 ? 's' : ''} disponible{results.length > 1 ? 's' : ''}</div>
          <div className="xlist-cards">
            {results.map(coach => (
              <ExplorerCoachCard
                key={coach.id}
                coach={coach}
                active={activeId === coach.id}
                textOnly={textOnly}
                variant="list"
                quizDomains={quizDomains}
                onSelect={setActiveId}
                onOpenCoach={onOpenCoach}
              />
            ))}
            {results.length === 0 && (
              <div className="xempty xlist-empty">
                <Icon name="compass" size={24} />
                <strong>Aucun coach visio ne correspond.</strong>
                <span>Essayez un autre domaine ou élargissez vos filtres.</span>
                <button type="button" onClick={resetFilters}>Réinitialiser</button>
              </div>
            )}
          </div>
          <footer className="tab-footer">Coachs vérifiés et certifiés · paiement sécurisé</footer>
        </div>
      )}
    </div>
  )
}

/* =====================================================
   ÉVÈNEMENT COMMUNAUTÉ — page dédiée
   ===================================================== */

function EventScreen({ ev, joined, onJoin, onBack }: {
  ev: CommunityEvent
  joined: boolean
  onJoin: () => void
  onBack: () => void
}) {
  return (
    <div className="event-screen">
      <header className="chat-head">
        <button className="icon-btn" onClick={onBack} aria-label="Retour aux évènements">
          <Icon name="chevron-left" size={19} />
        </button>
        <strong style={{ fontSize: 15 }}>Évènement</strong>
        <span className="tag mini">{ev.tag}</span>
      </header>

      <div className="event-hero">
        <span className="event-mode">
          <Icon name={ev.mode === 'Visio' ? 'video' : 'location'} size={13} /> {ev.mode}
        </span>
        <h1>{ev.title}</h1>
        <div className="event-when">
          <strong>{ev.day} {ev.month}</strong>
          <span>· {ev.time}</span>
        </div>
      </div>

      <div className="event-body">
        <section className="card">
          <div className="client-lines">
            <div className="client-line"><Icon name="user" size={14} /><span>Animé par {ev.host}</span></div>
            <div className="client-line"><Icon name={ev.mode === 'Visio' ? 'video' : 'location'} size={14} /><span>{ev.place}</span></div>
            <div className="client-line"><Icon name="users" size={14} /><span>{ev.seats} places · élèves Evol</span></div>
          </div>
          <p style={{ marginTop: 12 }}>{ev.desc}</p>
        </section>

        <section className="card">
          <div className="card-kicker"><Icon name="sparkle" size={13} /> POURQUOI Y ALLER</div>
          <p>Un temps collectif pour pratiquer avec vos coachs et rencontrer les autres élèves — en visio ou en présentiel. EVA ajoute l’évènement à votre agenda dès l’inscription.</p>
        </section>

        <div className="privacy">
          <Icon name="shield" size={13} /> Réservé aux élèves Evol · annulation libre jusqu’à 24 h avant.
        </div>
      </div>

      <div className="event-cta">
        <button className={'btn ' + (joined ? 'btn-soft' : 'btn-primary')} onClick={onJoin}>
          <Icon name={joined ? 'check' : 'plus'} size={16} />
          <span>{joined ? 'Inscrit · ajouté à mon agenda' : 'Je participe'}</span>
        </button>
      </div>
    </div>
  )
}

/* Le radar suit les domaines réellement travaillés avec les coachs */
const DOMAIN_AXES: Record<string, { v: number; delta: string; insight: string; rec: string }> = {
  Stress: { v: 58, delta: '+7%', insight: 'Tension résiduelle en fin de journée, respiration courte avant les rendez-vous.', rec: 'Cohérence cardiaque 5 min à 18h30' },
  Sommeil: { v: 64, delta: '+9%', insight: 'Endormissement plus rapide, deux réveils nocturnes encore présents cette semaine.', rec: 'Rituel du soir 21h45 avec Camille' },
  Nutrition: { v: 61, delta: '+2%', insight: 'Repas réguliers, apports protéiques à renforcer au petit-déjeuner.', rec: 'Petit-déjeuner protéiné avec Nora' },
  Mouvement: { v: 55, delta: '+5%', insight: 'Mobilité scapulaire en progrès, amplitude encore limitée à droite.', rec: 'Séance mobilité 12 min avec Marc' },
  Mental: { v: 52, delta: '+3%', insight: 'Charge cognitive modérée, clarté stable le matin.', rec: 'Pause respiratoire avant chaque réunion' },
  Confiance: { v: 60, delta: '+8%', insight: 'Prise de parole plus posée, limites mieux exprimées.', rec: 'Préparer l’entretien avec Karim' },
}

/* Rapport de la dernière séance, accessible depuis la bulle du coach */
type LastSession = { date: string; title: string; duration: string; summary: string; points: string[] }
/* Le cap affiché vient du profil (priorités du quiz), pas d'un texte générique */
const DOMAIN_CAPS: Record<string, { cap: string; why: string }> = {
  Sommeil: { cap: 'Retrouver des nuits qui réparent.', why: 'Votre sommeil conditionne votre énergie, vos décisions et votre patience. C’est le premier levier de votre programme.' },
  Stress: { cap: 'Sortir du stress qui s’accumule.', why: 'Quand le système nerveux reste en alerte, tout coûte plus cher. On travaille la respiration et les limites avant d’ajouter des objectifs.' },
  Nutrition: { cap: 'Manger de façon stable, sans régime.', why: 'Des repas réguliers et protéinés soutiennent votre énergie et évitent les coups de fatigue de l’après-midi.' },
  Mouvement: { cap: 'Bouger sans douleur, durablement.', why: 'La mobilité revient par petites doses régulières, pas par des séances héroïques.' },
  Mental: { cap: 'Retrouver de la clarté mentale.', why: 'Un mental encombré rend chaque décision plus lourde. On allège avant d’accélérer.' },
  Confiance: { cap: 'Reprendre confiance dans vos décisions.', why: 'La confiance se reconstruit par des preuves concrètes, pas par la motivation.' },
}

type EvaDailyAction = {
  id: string
  domain: string
  label: string
  title: string
  body: string
  duration: 5 | 10 | 20
  meta: string
  why: string[]
  ingredients?: string[]
  steps: string[]
  avoid?: string[]
  avoidNotes?: { tag: string; note: string }[]
  prompt: string
  cta: string
  note?: string
}

const EVA_ACTIONS: Record<string, EvaDailyAction[]> = {
  Nutrition: [
    {
      id: 'nutrition-bowl',
      domain: 'Nutrition',
      label: 'RECETTE',
      title: 'Le bol protéiné du matin',
      body: 'Yaourt grec, flocons d’avoine, fruits rouges et amandes : un petit-déjeuner qui tient jusqu’au déjeuner.',
      duration: 5,
      meta: '28 g de protéines · sans sucre ajouté',
      why: ['Apports protéiques', 'Énergie stable'],
      ingredients: ['150 g de yaourt grec', '40 g de flocons d’avoine', '1 œuf mollet', '100 g de fruits rouges', '10 g d’amandes'],
      steps: ['Mélangez le yaourt et les flocons.', 'Ajoutez les fruits rouges et les amandes.', 'Complétez avec l’œuf mollet.'],
      avoid: ['Lactose', 'Œuf', 'Fruits à coque'],
      avoidNotes: [
        { tag: 'Lactose', note: 'Remplacez le yaourt grec par un yaourt de soja.' },
        { tag: 'Œuf', note: 'Remplacez l’œuf par 100 g de tofu.' },
        { tag: 'Fruits à coque', note: 'Remplacez les amandes par des graines de courge.' },
      ],
      prompt: 'Propose-moi une recette de petit-déjeuner protéiné, adaptée à mon objectif nutrition et à mes contraintes.',
      cta: 'Voir la recette',
    },
    {
      id: 'nutrition-toast',
      domain: 'Nutrition',
      label: 'RECETTE',
      title: 'Les tartines qui rassasient',
      body: 'Pain de seigle, avocat, œufs et tomates : un petit-déjeuner salé, riche en fibres et en protéines.',
      duration: 10,
      meta: '24 g de protéines · fibres',
      why: ['Petit-déjeuner salé', 'Rassasiement'],
      ingredients: ['2 tranches de pain de seigle', '1/2 avocat', '2 œufs', '1 tomate', 'Quelques graines'],
      steps: ['Toastez le pain.', 'Écrasez l’avocat et ajoutez les œufs.', 'Complétez avec la tomate et les graines.'],
      avoid: ['Gluten', 'Œuf'],
      avoidNotes: [
        { tag: 'Gluten', note: 'Remplacez le pain de seigle par un pain sans gluten.' },
        { tag: 'Œuf', note: 'Remplacez les œufs par du tofu brouillé.' },
      ],
      prompt: 'Propose-moi une recette de petit-déjeuner salé, riche en protéines et en fibres, adaptée à mes contraintes.',
      cta: 'Voir la recette',
    },
    {
      id: 'nutrition-batch',
      domain: 'Nutrition',
      label: 'RECETTE',
      title: 'Le batch de trois petits-déjeuners',
      body: 'Préparez trois portions le dimanche soir : les matins sans inspiration deviennent des matins sans décision.',
      duration: 20,
      meta: '3 portions · 22 g de protéines',
      why: ['Anticipation', 'Moins de décisions'],
      ingredients: ['120 g de flocons d’avoine', '450 g de yaourt de soja', '3 poignées de fruits rouges', '30 g de graines de courge', 'Cannelle'],
      steps: ['Répartissez les flocons et le yaourt dans trois pots.', 'Ajoutez les fruits, les graines et la cannelle.', 'Fermez et gardez au frais jusqu’au matin.'],
      avoid: ['Gluten'],
      avoidNotes: [{ tag: 'Gluten', note: 'Utilisez des flocons d’avoine certifiés sans gluten.' }],
      prompt: 'Propose-moi un batch de petits-déjeuners protéinés pour trois matins, avec des ingrédients simples.',
      cta: 'Voir la recette',
    },
  ],
  Sommeil: [
    {
      id: 'sleep-breath',
      domain: 'Sommeil',
      label: 'RESPIRATION',
      title: 'La respiration 4-7-8',
      body: 'Un cycle lent pour faire redescendre le système nerveux avant de fermer les yeux.',
      duration: 5,
      meta: '3 cycles · au lit',
      why: ['Endormissement', 'Réveils nocturnes'],
      steps: ['Inspirez par le nez pendant 4 secondes.', 'Retenez votre souffle 7 secondes.', 'Expirez lentement pendant 8 secondes.', 'Répétez trois fois, sans forcer.'],
      prompt: 'Guide-moi une respiration 4-7-8 pour mon endormissement et mes réveils nocturnes.',
      cta: 'Voir le rituel',
      note: 'Si les réveils persistent plus de trois semaines, parlez-en à Camille.',
    },
    {
      id: 'sleep-ritual',
      domain: 'Sommeil',
      label: 'RITUEL',
      title: 'Le rituel du soir en 3 temps',
      body: 'Lumière tamisée, écrans hors de la chambre, respiration : un sas de dix minutes pour couper la journée.',
      duration: 10,
      meta: '3 temps · 21h45',
      why: ['Rythme du soir', 'Moins d’écrans'],
      steps: ['Baissez les lumières et posez le téléphone hors de la chambre.', 'Préparez une tisane ou un verre d’eau.', 'Faites trois cycles de respiration lente au lit.'],
      prompt: 'Crée-moi un rituel du soir en trois étapes pour mes réveils nocturnes, adapté à mon objectif sommeil.',
      cta: 'Voir le rituel',
    },
    {
      id: 'sleep-winddown',
      domain: 'Sommeil',
      label: 'RITUEL',
      title: 'Le sas de 20 minutes',
      body: 'Une douche tiède, quelques pages, la lumière basse et la respiration : le corps comprend que la journée est finie.',
      duration: 20,
      meta: '20 min · sans écran',
      why: ['Récupération', 'Couper le mental'],
      steps: ['Douche tiède, sans écran.', 'Dix minutes de lecture papier, lumière basse.', 'Trois cycles de respiration au lit.', 'Si une pensée revient, notez-la pour demain.'],
      prompt: 'Construis-moi un rituel de 20 minutes pour couper le mental et améliorer mon sommeil.',
      cta: 'Voir le rituel',
    },
  ],
  Stress: [
    {
      id: 'stress-coherence',
      domain: 'Stress',
      label: 'RESPIRATION',
      title: 'Cohérence cardiaque 5-5',
      body: 'Cinq secondes à l’inspiration, cinq à l’expiration : le geste le plus court pour faire baisser la tension.',
      duration: 5,
      meta: '5 min · 6 cycles/min',
      why: ['Tension avant rendez-vous', 'Système nerveux'],
      steps: ['Asseyez-vous, épaules relâchées.', 'Inspirez 5 secondes par le nez.', 'Expirez 5 secondes par la bouche.', 'Continuez cinq minutes, sans performance.'],
      prompt: 'Guide-moi une cohérence cardiaque de cinq minutes pour faire baisser la tension avant un rendez-vous.',
      cta: 'Voir la pause',
    },
    {
      id: 'stress-walk',
      domain: 'Stress',
      label: 'PAUSE',
      title: 'La pause qui dénoue',
      body: 'Dix minutes dehors, une respiration longue et une seule phrase : ce qui peut attendre attendra.',
      duration: 10,
      meta: '10 min · debout',
      why: ['Charge mentale', 'Changer de rythme'],
      steps: ['Sortez ou changez de pièce.', 'Marchez lentement cinq minutes.', 'Faites trois respirations longues.', 'Notez la seule priorité de la prochaine heure.'],
      prompt: 'Propose-moi une pause active de dix minutes pour faire redescendre le stress dans ma journée.',
      cta: 'Voir la pause',
    },
    {
      id: 'stress-reset',
      domain: 'Stress',
      label: 'RESET',
      title: 'Le reset avant la journée',
      body: 'Trois respirations, deux priorités, zéro notification : un sas de vingt minutes pour ne pas subir la journée.',
      duration: 20,
      meta: '20 min · avant la journée',
      why: ['Anticiper', 'Poser un cadre'],
      steps: ['Coupez les notifications vingt minutes.', 'Écrivez les deux priorités du jour.', 'Faites cinq minutes de respiration.', 'Relâchez les épaules et commencez par la plus petite.'],
      prompt: 'Aide-moi à faire un reset de vingt minutes avant une journée chargée, avec deux priorités maximum.',
      cta: 'Voir le reset',
    },
  ],
  Mouvement: [
    {
      id: 'move-shoulders',
      domain: 'Mouvement',
      label: 'ROUTINE',
      title: 'Mobilité express épaules',
      body: 'Cinq minutes pour dénouer la nuque et les épaules, sans matériel et sans forcer.',
      duration: 5,
      meta: '5 min · debout',
      why: ['Épaule droite', 'Travail assis'],
      steps: ['Cercles d’épaules lents, 30 secondes.', 'Tête inclinée à droite puis à gauche, 30 secondes.', 'Ouverture des bras, 1 minute.', 'Respiration et relâchement, 3 minutes.'],
      prompt: 'Propose-moi une routine de mobilité de cinq minutes pour mes épaules, sans matériel.',
      cta: 'Voir la routine',
      note: 'Arrêtez si la douleur dépasse 3/10 et parlez-en à Marc.',
    },
    {
      id: 'move-back',
      domain: 'Mouvement',
      label: 'ROUTINE',
      title: 'Dos & épaules sans matériel',
      body: 'Une routine douce pour retrouver de l’amplitude et éviter les tensions de la journée.',
      duration: 10,
      meta: '10 min · sans matériel',
      why: ['Amplitude', 'Prévenir les tensions'],
      steps: ['Échauffement des épaules, 2 minutes.', 'Ouverture de la cage thoracique, 3 minutes.', 'Gainage doux, 3 minutes.', 'Étirement et respiration, 2 minutes.'],
      prompt: 'Propose-moi une routine de dix minutes pour le dos et les épaules, sans matériel, adaptée à mon objectif mouvement.',
      cta: 'Voir la routine',
      note: 'Restez sous 3/10 de douleur. En cas de douleur qui augmente, arrêtez.',
    },
    {
      id: 'move-full',
      domain: 'Mouvement',
      label: 'ROUTINE',
      title: 'La mobilité complète',
      body: 'Vingt minutes pour ouvrir les épaules, la hanche et le dos, à votre rythme.',
      duration: 20,
      meta: '20 min · doux',
      why: ['Mobilité globale', 'Récupération'],
      steps: ['Échauffement, 3 minutes.', 'Épaules et nuque, 5 minutes.', 'Hanche et dos, 6 minutes.', 'Gainage et respiration, 4 minutes.', 'Retour au calme, 2 minutes.'],
      prompt: 'Propose-moi une routine de mobilité complète de vingt minutes, douce et sans matériel.',
      cta: 'Voir la routine',
      note: 'La douleur est un signal : si elle augmente, arrêtez et parlez-en à Marc.',
    },
  ],
  Mental: [
    {
      id: 'mental-dump',
      domain: 'Mental',
      label: 'PAUSE',
      title: 'Le brain dump de 5 minutes',
      body: 'Videz tout ce qui tourne en tête sur une page. Le but n’est pas d’organiser, c’est de faire de la place.',
      duration: 5,
      meta: '5 min · papier',
      why: ['Charge cognitive', 'Clarté'],
      steps: ['Prenez une feuille, sans filtre.', 'Écrivez toutes les pensées qui tournent.', 'Entourez la seule action de la prochaine heure.', 'Fermez la page et respirez.'],
      prompt: 'Propose-moi une pause de clarté mentale de cinq minutes pour alléger ma charge cognitive.',
      cta: 'Voir la pause',
    },
    {
      id: 'mental-priority',
      domain: 'Mental',
      label: 'PAUSE',
      title: 'Trois priorités, pas dix',
      body: 'Dix minutes pour trier ce qui compte vraiment aujourd’hui et laisser le reste attendre.',
      duration: 10,
      meta: '10 min · 3 priorités',
      why: ['Décisions', 'Focus'],
      steps: ['Listez tout ce qui semble urgent.', 'Gardez trois éléments maximum.', 'Choisissez le premier pas de chacun.', 'Barrez le reste pour aujourd’hui.'],
      prompt: 'Aide-moi à trier mes priorités en dix minutes et à ne garder que trois actions pour la journée.',
      cta: 'Voir la pause',
    },
    {
      id: 'mental-plan',
      domain: 'Mental',
      label: 'PAUSE',
      title: 'Le plan de la prochaine heure',
      body: 'Vingt minutes pour sortir du brouillard : une page, un plan, une seule prochaine action.',
      duration: 20,
      meta: '20 min · plan',
      why: ['Brouillard mental', 'Reprendre le contrôle'],
      steps: ['Videz les pensées sur papier.', 'Regroupez-les en trois thèmes.', 'Choisissez la prochaine action utile.', 'Bloquez vingt minutes pour la faire.'],
      prompt: 'Construis-moi un plan de vingt minutes pour retrouver de la clarté et choisir ma prochaine action.',
      cta: 'Voir la pause',
    },
  ],
  Confiance: [
    {
      id: 'confidence-proof',
      domain: 'Confiance',
      label: 'MICRO-PREUVE',
      title: 'Une force, une preuve',
      body: 'Cinq minutes pour retrouver un fait concret : ce que vous savez faire, et la fois où vous l’avez fait.',
      duration: 5,
      meta: '5 min · 1 force',
      why: ['Preuve concrète', 'Prise de parole'],
      steps: ['Notez une force que vous assumez.', 'Trouvez une situation où elle a servi.', 'Écrivez-la en une phrase.', 'Relisez-la à voix haute.'],
      prompt: 'Aide-moi à trouver une force et une preuve concrète pour reprendre confiance avant un moment important.',
      cta: 'Voir la préparation',
    },
    {
      id: 'confidence-interview',
      domain: 'Confiance',
      label: 'PRÉPARATION',
      title: 'Préparer l’entretien en dix minutes',
      body: 'Une force, une preuve, une question à poser. Trois éléments suffisent pour arriver avec un cadre.',
      duration: 10,
      meta: '10 min · entretien',
      why: ['Entretien', 'Structurer'],
      steps: ['Choisissez une force liée au poste.', 'Préparez une preuve chiffrée.', 'Écrivez une question à poser.', 'Répétez les trois à voix haute.'],
      prompt: 'Aide-moi à préparer mon entretien avec une force, une preuve et une question à poser.',
      cta: 'Voir la préparation',
    },
    {
      id: 'confidence-rehearsal',
      domain: 'Confiance',
      label: 'PRÉPARATION',
      title: 'La répétition à voix haute',
      body: 'Vingt minutes pour entendre votre voix, ajuster le rythme et arriver sans réciter.',
      duration: 20,
      meta: '20 min · à voix haute',
      why: ['Répétition', 'Présence'],
      steps: ['Relisez votre force et votre preuve.', 'Enregistrez-vous une minute.', 'Réécoutez sans juger.', 'Répétez la version qui sonne juste.', 'Gardez seulement trois repères.'],
      prompt: 'Aide-moi à répéter à voix haute mon entretien et à garder seulement trois repères.',
      cta: 'Voir la préparation',
    },
  ],
}

function allEvaActions() {
  return Object.values(EVA_ACTIONS).flat()
}

function findEvaAction(id: string) {
  return allEvaActions().find(action => action.id === id)
}

function pickEvaAction(domain: string, personalization: Personalization): EvaDailyAction {
  const list = EVA_ACTIONS[domain] ?? EVA_ACTIONS.Nutrition
  const skipped = new Set(
    Object.entries(personalization.feedback)
      .filter(([, feedback]) => feedback.status === 'skipped')
      .map(([id]) => id),
  )
  const available = list.filter(action => !skipped.has(action.id))
  const pool = available.length > 0 ? available : list
  const exact = pool.filter(action => action.duration === personalization.time)
  const candidates = exact.length > 0
    ? exact
    : [...pool].sort((a, b) => Math.abs(a.duration - personalization.time) - Math.abs(b.duration - personalization.time))
  const compatible = candidates.filter(action => !(action.avoid ?? []).some(tag => personalization.avoid.includes(tag)))
  return compatible[0] ?? candidates[0] ?? pool[0] ?? list[0]
}

function actionAvoidNotes(action: EvaDailyAction, avoid: string[]) {
  return (action.avoidNotes ?? []).filter(note => avoid.includes(note.tag))
}

export function EvaRecommendation({ domain, onOpenEva }: { domain: string; onOpenEva: (prefill?: string) => void }) {
  const { personalization, setPersonalization } = useStore()
  const action = pickEvaAction(domain, personalization)
  const feedback = personalization.feedback[action.id]
  const [expanded, setExpanded] = useState(false)
  const [skipOpen, setSkipOpen] = useState(false)
  const [adaptOpen, setAdaptOpen] = useState(false)
  const [draftTime, setDraftTime] = useState<5 | 10 | 20>(personalization.time)
  const [draftAvoid, setDraftAvoid] = useState<string[]>(personalization.avoid)
  const sheetRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const notes = actionAvoidNotes(action, personalization.avoid)
  const isSaved = feedback?.status === 'saved'
  const isDone = feedback?.status === 'done'
  const isSkipped = feedback?.status === 'skipped'

  useEffect(() => {
    setExpanded(false)
    setSkipOpen(false)
  }, [action.id])

  useEffect(() => {
    if (!adaptOpen) return
    const previous = document.activeElement as HTMLElement | null
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const focusFrame = requestAnimationFrame(() => closeRef.current?.focus())
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setAdaptOpen(false)
        return
      }
      if (event.key !== 'Tab' || !sheetRef.current) return
      const focusable = Array.from(
        sheetRef.current.querySelectorAll<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'),
      ).filter(element => !element.hasAttribute('disabled'))
      if (focusable.length === 0) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      cancelAnimationFrame(focusFrame)
      window.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = overflow
      previous?.focus()
    }
  }, [adaptOpen])

  const updateFeedback = (status: 'saved' | 'done' | 'skipped' | null, reason?: string) => {
    setPersonalization(current => {
      const next = { ...current.feedback }
      if (status) next[action.id] = { status, at: Date.now(), ...(reason ? { reason } : {}) }
      else delete next[action.id]
      return { ...current, feedback: next }
    })
  }

  const openAdapt = () => {
    setDraftTime(personalization.time)
    setDraftAvoid(personalization.avoid)
    setAdaptOpen(true)
  }

  const applyAdapt = () => {
    setPersonalization(current => ({ ...current, time: draftTime, avoid: draftAvoid }))
    setAdaptOpen(false)
  }

  const toggleDraftAvoid = (tag: string) => {
    setDraftAvoid(current => current.includes(tag) ? current.filter(item => item !== tag) : [...current, tag])
  }

  const resetSkips = () => {
    setPersonalization(current => {
      const next = { ...current.feedback }
      ;(EVA_ACTIONS[domain] ?? []).forEach(item => {
        if (next[item.id]?.status === 'skipped') delete next[item.id]
      })
      return { ...current, feedback: next }
    })
  }

  return (
    <div className={'eva-reco' + (isDone ? ' is-done' : isSaved ? ' is-saved' : '')}>
      <div className="eva-reco-head">
        <div className="eva-reco-id">
          <EvaAvatar size={21} />
          <div>
            <em>EVA PROPOSE</em>
            <span>{action.label}</span>
          </div>
        </div>
        <button className="eva-reco-adapt" type="button" onClick={openAdapt}>Adapter</button>
      </div>

      <h3>{action.title}</h3>
      <p className="eva-reco-body">{action.body}</p>

      <div className="eva-reco-meta">
        <span><Icon name="clock" size={12} /> {action.duration} min</span>
        <span>{action.meta}</span>
      </div>

      <div className="eva-reco-why" aria-label="Pourquoi cette proposition">
        <em>POURQUOI</em>
        {action.why.slice(0, 2).map(item => <span key={item}>{item}</span>)}
        {personalization.avoid.filter(tag => (action.avoid ?? []).includes(tag)).map(tag => (
          <span key={tag} className="avoid">Sans {tag.toLowerCase()}</span>
        ))}
      </div>

      {notes.length > 0 && (
        <p className="eva-reco-adapt-note">{notes.map(note => note.note).join(' ')}</p>
      )}

      {isSkipped && (
        <div className="eva-reco-empty">
          <span>Vous avez écarté les propositions de cet axe.</span>
          <button className="link-btn" type="button" onClick={resetSkips}>Réinitialiser</button>
        </div>
      )}

      <div className="eva-reco-actions">
        <button className="btn btn-primary sm" type="button" onClick={() => setExpanded(value => !value)} aria-expanded={expanded}>
          {expanded ? 'Réduire' : action.cta}
        </button>
        {!isSaved && !isDone && (
          <button className="btn btn-soft sm" type="button" onClick={() => updateFeedback('saved')}>
            <Icon name="plus" size={13} /><span>Ajouter</span>
          </button>
        )}
        {(isSaved || isDone) && (
          <span className="eva-reco-state">
            <Icon name="check" size={12} /> {isDone ? 'Fait' : 'Au carnet'}
          </span>
        )}
        <button className="eva-reco-skip" type="button" onClick={() => setSkipOpen(value => !value)} aria-expanded={skipOpen}>
          Pas pour moi
        </button>
      </div>

      {expanded && (
        <div className="eva-reco-detail">
          {action.ingredients && (
            <div className="eva-reco-block">
              <span className="eva-reco-label">INGRÉDIENTS</span>
              <ul>{action.ingredients.map(item => <li key={item}>{item}</li>)}</ul>
            </div>
          )}
          <div className="eva-reco-block">
            <span className="eva-reco-label">ÉTAPES</span>
            <ol>{action.steps.map(item => <li key={item}>{item}</li>)}</ol>
          </div>
          {action.note && <p className="eva-reco-note"><Icon name="shield" size={12} /> {action.note}</p>}
          <div className="eva-reco-detail-actions">
            {isSaved && (
              <button className="btn btn-primary sm" type="button" onClick={() => updateFeedback('done')}>
                <Icon name="check" size={13} /><span>Marquer comme fait</span>
              </button>
            )}
            {isDone && (
              <button className="btn btn-ghost sm" type="button" onClick={() => updateFeedback(null)}>
                <span>Annuler</span>
              </button>
            )}
            <button className="btn btn-ghost sm" type="button" onClick={() => onOpenEva(action.prompt)}>
              <Icon name="sparkle" size={13} /><span>En parler à EVA</span>
            </button>
          </div>
        </div>
      )}

      {skipOpen && (
        <div className="eva-reco-reasons" role="group" aria-label="Pourquoi écarter cette proposition">
          <span>Pourquoi ?</span>
          {['Trop long', 'Pas mon goût', 'Pas maintenant'].map(reason => (
            <button key={reason} type="button" onClick={() => { updateFeedback('skipped', reason); setSkipOpen(false) }}>{reason}</button>
          ))}
        </div>
      )}

      {adaptOpen && (
        <div className="eva-adapt-layer" onClick={() => setAdaptOpen(false)}>
          <div
            ref={sheetRef}
            className="eva-adapt-sheet"
            role="dialog"
            aria-modal="true"
            aria-labelledby="eva-adapt-title"
            onClick={event => event.stopPropagation()}
          >
            <div className="eva-adapt-head">
              <div><span>ADAPTER</span><h2 id="eva-adapt-title">Votre proposition</h2></div>
              <button ref={closeRef} className="eva-adapt-close" type="button" onClick={() => setAdaptOpen(false)} aria-label="Fermer">
                <Icon name="close" size={16} />
              </button>
            </div>
            <p>EVA ajuste l’action à votre journée. Le reste du programme ne change pas.</p>

            <div className="eva-adapt-label">TEMPS DISPONIBLE</div>
            <div className="eva-adapt-chips">
              {([5, 10, 20] as const).map(value => (
                <button key={value} type="button" className={draftTime === value ? 'on' : ''} aria-pressed={draftTime === value} onClick={() => setDraftTime(value)}>
                  {value} min
                </button>
              ))}
            </div>

            {domain === 'Nutrition' ? (
              <>
                <div className="eva-adapt-label">À ÉVITER</div>
                <div className="eva-adapt-chips">
                  {['Œuf', 'Lactose', 'Fruits à coque', 'Gluten'].map(tag => (
                    <button key={tag} type="button" className={draftAvoid.includes(tag) ? 'on' : ''} aria-pressed={draftAvoid.includes(tag)} onClick={() => toggleDraftAvoid(tag)}>
                      {tag}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <p className="eva-adapt-hint">La durée suffit à adapter cette proposition. Pour une contrainte particulière, utilisez « En parler à EVA ».</p>
            )}

            <button className="btn btn-primary eva-adapt-apply" type="button" onClick={applyAdapt}>Mettre à jour</button>
          </div>
        </div>
      )}
    </div>
  )
}

function EvaCarnetActions() {
  const { personalization, setPersonalization } = useStore()
  const items = Object.entries(personalization.feedback)
    .filter(([, feedback]) => feedback.status === 'saved' || feedback.status === 'done')
    .flatMap(([id, feedback]) => {
      const action = findEvaAction(id)
      return action ? [{ id, feedback, action }] : []
    })
    .sort((a, b) => b.feedback.at - a.feedback.at)

  if (items.length === 0) return null

  const setStatus = (id: string, status: 'saved' | 'done' | null) => {
    setPersonalization(current => {
      const next = { ...current.feedback }
      if (status) next[id] = { status, at: Date.now() }
      else delete next[id]
      return { ...current, feedback: next }
    })
  }

  return (
    <section className="card eva-carnet-card">
      <div className="row between" style={{ marginTop: 0, marginBottom: 6 }}>
        <div className="card-kicker" style={{ margin: 0 }}><Icon name="sparkle" size={13} /> VOS ACTIONS EVA</div>
        <span className="tag mini">{items.length}</span>
      </div>
      <h2>Le quotidien, pas la théorie.</h2>
      <div className="eva-carnet-list">
        {items.map(({ id, action, feedback }) => {
          const done = feedback.status === 'done'
          return (
            <div className="eva-carnet-row" key={id}>
              <span className="eva-carnet-ico"><Icon name="sparkle" size={14} /></span>
              <div className="eva-carnet-copy">
                <span className={'tag mini' + (done ? ' done' : '')}>{done ? 'Fait' : 'À faire'}</span>
                <strong>{action.title}</strong>
                <em>{action.label} · {action.duration} min</em>
              </div>
              <div className="eva-carnet-actions">
                {done
                  ? <button className="btn btn-ghost sm" type="button" onClick={() => setStatus(id, 'saved')}>Annuler</button>
                  : <button className="btn btn-soft sm" type="button" onClick={() => setStatus(id, 'done')}>Fait</button>}
                <button className="eva-carnet-remove" type="button" onClick={() => setStatus(id, null)} aria-label={`Retirer ${action.title}`}>
                  <Icon name="close" size={12} />
                </button>
              </div>
            </div>
          )
        })}
      </div>
      <p className="eva-carnet-hint">Retrouvez ces actions dans le radar de vie, axe par axe.</p>
    </section>
  )
}

const LAST_SESSIONS: Record<string, LastSession> = {
  camille: { date: '18 nov.', title: 'Respiration #4', duration: '45 min', summary: 'Apnée portée à 29 s, endormissement à 15 min sur les quatre dernières nuits.', points: ['4-7-8 tenu 3 soirs sur 4', 'Rituel du soir calé à 21h45'] },
  marc: { date: '16 nov.', title: 'Mobilité épaule droite', duration: '45 min', summary: 'Amplitude gagnée de 12°, douleur passée de 4 à 2/10 en fin de séance.', points: ['Amplitude +12°', '12 min à domicile 3×/semaine'] },
  karim: { date: '14 nov.', title: 'Bilan de reprise', duration: '30 min', summary: 'Reprise à mi-temps validée, deux matinées par semaine à partir du 1er décembre.', points: ['Entretien employeur préparé', 'Deux matinées tenues'] },
  helene: { date: '19 nov.', title: 'Séance confidentielle', duration: '45 min', summary: 'Notes privées : le contenu de cette séance n’est partagé avec personne.', points: ['Espace confidentiel respecté'] },
}
const LAST_SESSION_DEFAULT: LastSession = { date: '12 nov.', title: 'Séance de suivi', duration: '45 min', summary: 'Point de suivi réalisé, prochain rendez-vous posé avec votre coach.', points: ['Objectifs revus ensemble'] }

/* =====================================================
   MON ÉCOSYSTÈME — espace centralisé en widgets/grille
   ===================================================== */

export function Ecosystem({ onOpenCoach, onOpenChat, onOpenEva }: {
  onOpenCoach: (c: Coach) => void
  onOpenChat: (coachId: string) => void
  onOpenEva: (prefill?: string) => void
}) {
  const { program, followedCoachIds, quizDomains, threads, entries, addEntries } = useStore()
  const [goalCoach, setGoalCoach] = useState<string | null>(null)
  const [docs, setDocs] = useState<SharedDocument[]>(INITIAL_SHARED_DOCS)
  const [docTitle, setDocTitle] = useState('')
  const [selectedRadarDomain, setSelectedRadarDomain] = useState<DomainId | null>(null)
  const [liveSheet, setLiveSheet] = useState<{ domainId: DomainId; metricIds?: string[] } | null>(null)
  const [sourceDomain, setSourceDomain] = useState<DomainId | null>(null)
  const [connectedSources, setConnectedSources] = useState<Record<string, string>>(readConnectedSources)
  const [ecoToast, setEcoToast] = useState<string | null>(null)

  const recordLiveValues = (domainId: DomainId, values: Record<string, MetricValue>) => {
    const coach = MOCK_COACHES_BY_DOMAIN[domainId]
    const records: EntryRecord[] = Object.entries(values).map(([metricId, value], position) => ({
      id: `live-${Date.now()}-${domainId}-${position}`,
      metricId,
      coachId: coach.id,
      value,
      date: localDayKey(),
      createdAt: new Date().toISOString(),
      source: 'manual',
    }))
    addEntries(records)
  }

  const saveRadarCheckIn = (domainId: DomainId, values: Record<string, MetricValue>) => {
    recordLiveValues(domainId, values)
    const label = DOMAINS.find(item => item.id === domainId)?.shortLabel ?? 'Domaine'
    setEcoToast(`Check-in ${label} enregistré. Votre radar s’ajuste.`)
  }
  const shareDoc = (coachId: string) => {
    const title = docTitle.trim() || `Note_Suivi_${new Date().toLocaleDateString('fr-FR')}.pdf`
    setDocs(ds => [
      { id: 'd' + Date.now(), title, kind: 'Bilan', size: '640 Ko', coachId, date: 'À l’instant', byMe: true },
      ...ds,
    ])
    setDocTitle('')
  }

  /* scan de repas — accès rapide depuis le haut de l'écosystème */
  const shotInput = useRef<HTMLInputElement>(null)
  const [mealShot, setMealShot] = useState<string | null>(null)
  const [mealAnalysis, setMealAnalysis] = useState<string | null>(null)
  const [analyzingMeal, setAnalyzingMeal] = useState(false)

  const runMealAnalysis = () => {
    setAnalyzingMeal(true)
    setTimeout(() => {
      setAnalyzingMeal(false)
      setMealAnalysis('Repas détecté : bowl de lentilles, avocat et œuf mollet — environ 520 kcal, 26 g de protéines, 48 g de glucides, 22 g de lipides. Équilibre fibres/protéines solide ; ajoutez un fruit pour la vitamine C.')
      recordLiveValues('nutrition', {
        nutrition_calories: 520,
        nutrition_protein: 26,
        nutrition_carbs: 48,
        nutrition_fats: 22,
      })
      setEcoToast('Repas analysé : calories et apports ajoutés à votre radar.')
    }, 1100)
  }

  const onShot = (file?: File) => {
    if (!file) return
    setMealShot(URL.createObjectURL(file))
    setMealAnalysis(null)
    runMealAnalysis()
  }

  /* biométrie */
  const [steps, setSteps] = useState(8420)
  const [bpm, setBpm] = useState(58)
  const [measuring, setMeasuring] = useState(false)
  const [analyzingHealth, setAnalyzingHealth] = useState(false)
  const [evaHealthAnalysis, setEvaHealthAnalysis] = useState<string | null>(
    'Votre pouls au repos (58 bpm) et vos 8 420 pas montrent une excellente récupération cardiovasculaire. EVA suggère de maintenir la séance de mobilité douce avec Marc et d’avancer le coucher de 20 min.'
  )

  const triggerPulseMeasure = () => {
    if (measuring) return
    setMeasuring(true)
    setTimeout(() => {
      setBpm(56 + Math.floor(Math.random() * 7))
      setSteps(s => s + 180)
      setMeasuring(false)
    }, 1100)
  }

  const runEvaHealthAnalysis = () => {
    setAnalyzingHealth(true)
    setTimeout(() => {
      setAnalyzingHealth(false)
      setEvaHealthAnalysis(
        `Analyse croisée (${steps.toLocaleString('fr-FR')} pas · ${bpm} bpm au repos · variabilité VFC 68 ms) : récupération parasympathique optimale (+11% vs S-1). Votre fenêtre idéale pour le travail profond est 09h30–12h00 ; privilégiez une décompression respiratoire à 19h00.`
      )
    }, 900)
  }

  /* le radar ne garde que les domaines travaillés avec les coachs (équipe + coachs suivis) */
  const teamCoaches = COACH_TEAM.map(t => COACHES.find(c => c.id === t.coachId)).filter((c): c is Coach => !!c)
  const myCoaches = [...teamCoaches, ...COACHES.filter(c => followedCoachIds.includes(c.id))]
    .filter((c, i, arr) => arr.findIndex(x => x.id === c.id) === i)
  const myDomains = [...new Set(myCoaches.flatMap(c => c.domains))]
  const teamRadar = myDomains.map(d => {
    const base = DOMAIN_AXES[d] ?? { v: 50, delta: '+0%', insight: `Domaine ${d} suivi avec votre équipe.`, rec: 'Faire le point avec votre coach' }
    const ref = myCoaches.find(c => c.domains.includes(d))
    return { axis: d as string, v: base.v, delta: base.delta, coachId: ref?.id ?? 'camille', insight: base.insight, rec: base.rec }
  })
  const radarScores = teamRadar.length > 0 ? teamRadar : RADAR
  const liveRadar = useMemo(() => buildLiveRadar(entries), [entries])
  const activeAxis = radarScores[0]

  useEffect(() => {
    try { window.localStorage.setItem('evol-v1-sources', JSON.stringify(connectedSources)) } catch { /* stockage indisponible */ }
  }, [connectedSources])

  useEffect(() => {
    if (!ecoToast) return
    const timer = window.setTimeout(() => setEcoToast(null), 3600)
    return () => window.clearTimeout(timer)
  }, [ecoToast])

  /* priorité du profil : quiz d'entrée, sinon les deux axes du programme EVOLIA */
  const priorities = [...new Set(quizDomains.length > 0 ? quizDomains : ['Sommeil', 'Stress'])].slice(0, 3)
  const capInfo = DOMAIN_CAPS[priorities[0]] ?? DOMAIN_CAPS.Sommeil
  const weakest = [...radarScores].sort((a, b) => a.v - b.v)[0]
  const capAxis = radarScores.find(r => r.axis === priorities[0]) ?? weakest
  const prioritySet = new Set(priorities)
  const teamScore = (c: Coach) => c.domains.filter(d => prioritySet.has(d)).length + (c.id === weakest.coachId ? 1 : 0)
  const sortedTeam = COACH_TEAM
    .map(entry => ({
      entry,
      coach: COACHES.find(c => c.id === entry.coachId)!,
      goal: HORIZON_GOALS.find(g => g.coachId === entry.coachId),
    }))
    .sort((a, b) => teamScore(b.coach) - teamScore(a.coach))

  const activeCoachId = goalCoach ?? sortedTeam[0]?.coach.id ?? null
  const activeCoach = COACHES.find(c => c.id === activeCoachId)
  const activeEntry = COACH_TEAM.find(t => t.coachId === activeCoachId)
  const activeGoal = HORIZON_GOALS.find(g => g.coachId === activeCoachId)
  const activeNext = activeGoal?.steps.find(st => !st.done)
  const activeSession = SESSIONS.find(s => s.coachId === activeCoachId)
  const activeThread = threads.find(t => !t.group && t.coachId === activeCoachId)
  const activeMsg = activeThread?.messages[activeThread.messages.length - 1]
  const activePreview = activeMsg
    ? activeMsg.text.length > 84 ? activeMsg.text.slice(0, 84).trimEnd() + '…' : activeMsg.text
    : 'Aucun message pour l’instant'
  const activeRep = activeCoachId ? LAST_SESSIONS[activeCoachId] ?? LAST_SESSION_DEFAULT : LAST_SESSION_DEFAULT
  const activeMatched = activeCoach ? priorities.filter(p => (activeCoach.domains as string[]).includes(p)) : []

  return (
    <>
      <div className="tab-page" data-zone="ecosystem">
      <header className="page-head">
        <div>
          <div className="date-line">MON ÉCOSYSTÈME</div>
          <h1>Votre évolution<br />à 360°.</h1>
        </div>
        <button className="round-btn eco-cam" onClick={() => shotInput.current?.click()} aria-label="Scanner mon repas avec EVA">
          <Icon name="camera" size={19} />
        </button>
      </header>

      <LiveRadarPanel
        radar={liveRadar}
        entries={entries}
        selectedDomain={selectedRadarDomain}
        connectedSources={connectedSources}
        analyzingMeal={analyzingMeal}
        mealAnalysis={mealAnalysis}
        onSelectDomain={setSelectedRadarDomain}
        onSaveDomain={saveRadarCheckIn}
        onFullEntry={domainId => setLiveSheet({ domainId })}
        onConnect={setSourceDomain}
        onOpenCoach={onOpenCoach}
        onPhotoMeal={() => shotInput.current?.click()}
      />

      {program && (
      <>
      {/* BULLES DE COACH — accès direct en haut */}
      <section className="eco-bubbles-block" data-zone="team">
        <div className="row between" style={{ marginTop: 0, marginBottom: 2 }}>
          <h2 style={{ margin: 0 }}>Votre équipe</h2>
          <span className="tag mini">{COACH_TEAM.length} accompagnants</span>
        </div>
        <div className="goal-bubbles">
          {sortedTeam.map(({ coach: c }) => {
            const on = activeCoachId === c.id
            const unread = threads.find(t => !t.group && t.coachId === c.id)?.unread ?? 0
            return (
              <button
                key={c.id}
                className={'goal-bubble' + (on ? ' on' : '')}
                onClick={() => setGoalCoach(c.id)}
                aria-pressed={on}
              >
                <span className="goal-bubble-photo">
                  <Avatar hue={c.hue} initials={c.initials} photo={c.photo} size={64} ring={on} />
                  {unread > 0 && <span className="bubble-badge">{unread}</span>}
                </span>
                <strong>{c.name.split(' ')[0]}</strong>
                <span>{c.domains[0]}</span>
              </button>
            )
          })}
        </div>
      </section>

      {activeCoach && (
      <section className="card eco-cockpit" data-zone="coach">
        <div className="eco-cockpit-head">
          <Avatar hue={activeCoach.hue} initials={activeCoach.initials} photo={activeCoach.photo} size={46} ring />
          <div className="session-info">
            <strong>{activeCoach.name}</strong>
            <span>{activeCoach.role}</span>
          </div>
          {activeMatched.length > 0
            ? <span className="eco-priority-badge">{activeMatched[0]}</span>
            : <span className="tag mini">{activeCoach.domains[0]}</span>}
        </div>

        {activeGoal && (
          <div className="eco-coach-goal">
            <div className="eco-coach-goal-top">
              <span>{activeGoal.horizon} · {activeGoal.due}</span>
              <strong>{activeGoal.progress}%</strong>
            </div>
            <div className="eco-coach-goal-title">{activeGoal.title}</div>
            <div className="group-meter"><span style={{ width: `${activeGoal.progress}%` }} /></div>
            {activeNext && (
              <div className="eco-coach-next">
                <Icon name="arrow-right" size={11} />
                <span>À faire ensuite : <strong>{activeNext.label}</strong></span>
              </div>
            )}
          </div>
        )}

        <div className="eco-links">
          <div className="eco-link glass-lite as-info">
            <span className="eco-link-ico"><Icon name="calendar" size={16} /></span>
            <span className="eco-link-body">
              <span>PROCHAIN RENDEZ-VOUS</span>
              <strong>{activeSession ? `${activeSession.day} ${activeSession.month.toLowerCase()} · ${activeSession.time}` : 'Aucun créneau posé'}</strong>
              <em>{activeSession ? `${activeSession.title} · ${activeSession.duration} min · ${activeSession.mode}` : 'À planifier avec votre coach'}</em>
            </span>
          </div>

          <button className="eco-link glass-lite" onClick={() => onOpenChat(activeCoach.id)}>
            <span className="eco-link-ico"><Icon name="chat" size={16} /></span>
            <span className="eco-link-body">
              <span>DERNIER MESSAGE</span>
              <strong>{activePreview}</strong>
              <em>{activeMsg ? `${activeMsg.from === 'me' ? 'Vous' : activeCoach.name.split(' ')[0]} · ${activeMsg.time}` : 'Le fil est prêt pour votre premier message'}</em>
            </span>
            <Icon name="chevron-right" size={14} />
          </button>

          <div className="eco-link as-info">
            <span className="eco-link-ico"><Icon name="file" size={16} /></span>
            <span className="eco-link-body">
              <span>DERNIÈRE SYNTHÈSE · {activeRep.date}</span>
              <strong>{activeRep.title}</strong>
              <em>{activeRep.summary}</em>
            </span>
          </div>
        </div>

        <details className="eco-more">
          <summary>
            <span>Tout le suivi : étapes, documents, coordination</span>
            <Icon name="chevron-right" size={14} />
          </summary>
          <div className="eco-more-body">
            {activeGoal && (
              <div className="eco-steps">
                <div className="card-kicker" style={{ margin: '2px 0 2px' }}><Icon name="file" size={12} /> ÉTAPES DE L’OBJECTIF</div>
                {activeGoal.steps.map(st => (
                  <span className={'hg-step' + (st.done ? ' done' : '')} key={st.label}>
                    <Icon name={st.done ? 'check' : 'plus'} size={10} />{st.label}
                  </span>
                ))}
              </div>
            )}

            <div className="goal-share">
              <div className="card-kicker" style={{ margin: 0 }}><Icon name="file" size={12} /> DOCUMENTS PARTAGÉS</div>
              <div className="doc-share-bar" style={{ marginTop: 8, marginBottom: 8 }}>
                <input
                  className="eco-input glass-lite"
                  placeholder={`Partager un document avec ${activeCoach.name.split(' ')[0]}…`}
                  value={docTitle}
                  onChange={e => setDocTitle(e.target.value)}
                />
                <button className="btn btn-soft sm" onClick={() => shareDoc(activeCoach.id)}>
                  <Icon name="share" size={13} /><span>Partager</span>
                </button>
              </div>
              {docs.filter(d => d.coachId === activeCoach.id).map(d => (
                <div className="team-report" key={d.id}>
                  <Icon name="file" size={13} />
                  <div className="session-info">
                    <strong>{d.title}</strong>
                    <span>{d.byMe ? 'Partagé par vous' : 'Reçu de votre coach'} · {d.date} · {d.size}</span>
                  </div>
                </div>
              ))}
            </div>

            {activeEntry && (
              <div className="eco-coordination">
                <div className="card-kicker" style={{ margin: '2px 0 4px' }}><Icon name="users" size={12} /> COORDINATION DE L’ÉQUIPE</div>
                {EVA_SESSION_REPORTS.filter(r => r.coachId === activeCoach.id).map(r => (
                  <details className="team-eva" key={r.id}>
                    <summary>
                      <Icon name="sparkle" size={12} />
                      <span>{r.title}</span>
                      <em>{r.date}</em>
                    </summary>
                    <p>{r.summary}</p>
                    <ul className="eva-report-ul">
                      {r.nextActions.map((a, k) => <li key={k}><Icon name="arrow-right" size={12} /><span>{a}</span></li>)}
                    </ul>
                  </details>
                ))}
                {activeEntry.reports.map(r => (
                  <div className={'team-report' + (r.shared ? '' : ' locked')} key={r.title}>
                    <Icon name={r.shared ? 'file' : 'lock'} size={13} />
                    <div className="session-info">
                      <strong>{r.title}</strong>
                      <span>{r.date}{r.shared ? ' · visible par l’équipe' : ' · visible par vous uniquement'}</span>
                    </div>
                  </div>
                ))}
                <div className={'team-privacy ' + activeEntry.privacy}>
                  <Icon name="shield" size={12} />
                  <span>Avec votre accord, ces comptes rendus sont partagés avec les autres coachs. Les notes d’Hélène restent strictement privées.</span>
                </div>
              </div>
            )}
          </div>
        </details>

        <div className="row" style={{ marginTop: 10 }}>
          <button className="btn btn-soft sm" onClick={() => onOpenCoach(activeCoach)}>
            <Icon name="user" size={13} /><span>Fiche du coach</span>
          </button>
          <button className="btn btn-ghost sm" onClick={() => onOpenChat(activeCoach.id)}>
            <Icon name="chat" size={13} /><span>Écrire à {activeCoach.name.split(' ')[0]}</span>
          </button>
        </div>
      </section>
      )}

      {/* CAP — replié pour laisser les coachs en premier */}
      <details className="eco-cap-strip glass-lite" data-zone="cap">
        <summary>
          <span className="eco-cap-ico"><Icon name="activity" size={14} /></span>
          <span className="eco-cap-body">
            <em>VOTRE CAP</em>
            <strong>{capInfo.cap}</strong>
          </span>
          <Icon name="chevron-right" size={14} />
        </summary>
        <div className="eco-cap-more">
          <p>{capInfo.why}</p>
          <div className="eco-cap-chips">
            {priorities.map(p => {
              const score = radarScores.find(r => r.axis === p)?.v
              return (
                <span className="eco-cap-chip" key={p}>
                  {p}
                  {score !== undefined && <em>{score}</em>}
                </span>
              )
            })}
          </div>
          <div className="eco-cap-next glass-lite">
            <Icon name="sparkle" size={12} />
            <span>Votre premier pas : <strong>{capAxis.rec}</strong>.</span>
          </div>
        </div>
      </details>
      </>
      )}

      {/* ÉCOSYSTÈME CLASSIQUE — bulles de coach, reliées au radar de vie */}
      {!program && (
        <section className="card" data-zone="objectifs">
          <div className="row between" style={{ marginTop: 0, marginBottom: 4 }}>
            <h2 style={{ margin: 0 }}>Vos coachs</h2>
            <span className="tag mini">{COACH_TEAM.length} accompagnants</span>
          </div>
          <div className="goal-bubbles">
            {COACH_TEAM.map(t => {
              const c = COACHES.find(x => x.id === t.coachId)!
              const on = goalCoach === c.id
              return (
                <button
                  key={c.id}
                  className={'goal-bubble' + (on ? ' on' : '')}
                  onClick={() => setGoalCoach(on ? null : c.id)}
                  aria-pressed={on}
                >
                  <span className="goal-bubble-photo">
                    <Avatar hue={c.hue} initials={c.initials} photo={c.photo} size={64} ring={on} />
                  </span>
                  <strong>{c.name.split(' ')[0]}</strong>
                  <span>{c.domains[0]}</span>
                </button>
              )
            })}
          </div>

          {(() => {
            const c = COACHES.find(x => x.id === goalCoach)
            if (!c) return <p className="goal-hint">Choisissez un coach pour voir ce qu’il travaille avec vous.</p>
            const goal = HORIZON_GOALS.find(g => g.coachId === c.id)
            const rep = LAST_SESSIONS[c.id] ?? LAST_SESSION_DEFAULT
            const next = goal?.steps.find(st => !st.done)
            const axis = radarScores.find(r => (c.domains as string[]).includes(r.axis)) ?? activeAxis
            return (
              <div className="goal-detail" key={c.id}>
                <div className="goal-detail-head">
                  <Avatar hue={c.hue} initials={c.initials} photo={c.photo} size={28} />
                  <div className="session-info">
                    <strong>{c.name}</strong>
                    <span>{c.role}</span>
                  </div>
                  {goal && <span className="tag mini">{goal.horizon}</span>}
                </div>

                <div className="eco-coach-radar glass-lite">
                  <div className="eco-coach-radar-head">
                    <span><Icon name="activity" size={12} /> Sur votre radar de vie</span>
                    <strong>{axis.axis} · {axis.v}/100</strong>
                  </div>
                  <div className="group-meter"><span style={{ width: `${axis.v}%` }} /></div>
                </div>

                {goal && (
                  <div className="eco-coach-goal">
                    <div className="eco-coach-goal-top">
                      <span>{goal.horizon} · {goal.due}</span>
                      <strong>{goal.progress}%</strong>
                    </div>
                    <div className="eco-coach-goal-title">{goal.title}</div>
                    <div className="group-meter"><span style={{ width: `${goal.progress}%` }} /></div>
                    {next && (
                      <div className="eco-coach-next">
                        <Icon name="arrow-right" size={11} />
                        <span>Prochaine étape : <strong>{next.label}</strong></span>
                      </div>
                    )}
                    <div className="hg-steps">
                      {goal.steps.map(st => (
                        <span className={'hg-step' + (st.done ? ' done' : '')} key={st.label}>
                          <Icon name={st.done ? 'check' : 'plus'} size={10} />{st.label}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="coach-report glass-lite">
                  <div className="card-kicker" style={{ margin: 0 }}><Icon name="file" size={12} /> DERNIÈRE SÉANCE</div>
                  <div className="report-meta">{rep.date} · {rep.title} · {rep.duration}</div>
                  <p>{rep.summary}</p>
                </div>

                <div className="goal-share">
                  <div className="card-kicker" style={{ margin: 0 }}><Icon name="file" size={12} /> ESPACE DE PARTAGE</div>
                  <div className="doc-share-bar" style={{ marginTop: 8, marginBottom: 8 }}>
                    <input
                      className="eco-input glass-lite"
                      placeholder={`Partager un document avec ${c.name.split(' ')[0]}…`}
                      value={docTitle}
                      onChange={e => setDocTitle(e.target.value)}
                    />
                    <button className="btn btn-soft sm" onClick={() => shareDoc(c.id)}>
                      <Icon name="share" size={13} /><span>Partager</span>
                    </button>
                  </div>
                  {docs.filter(d => d.coachId === c.id).map(d => (
                    <div className="team-report" key={d.id}>
                      <Icon name="file" size={13} />
                      <div className="session-info">
                        <strong>{d.title}</strong>
                        <span>{d.byMe ? 'Partagé par vous' : 'Reçu de votre coach'} · {d.date} · {d.size}</span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="row" style={{ marginTop: 10 }}>
                  <button className="btn btn-soft sm" onClick={() => onOpenCoach(c)}>
                    <Icon name="user" size={13} /><span>Fiche du coach</span>
                  </button>
                  <button className="btn btn-ghost sm" onClick={() => onOpenChat(c.id)}>
                    <Icon name="chat" size={13} /><span>Écrire à {c.name.split(' ')[0]}</span>
                  </button>
                </div>
              </div>
            )
          })()}
        </section>
      )}

      <input
        ref={shotInput}
        type="file"
        accept="image/*"
        capture="environment"
        aria-label="Photographier mon plat"
        style={{ display: 'none' }}
        onChange={e => { onShot(e.target.files?.[0]); e.target.value = '' }}
      />
      {mealShot && (
        <div className="meal-preview glass-lite eco-meal">
          <img src={mealShot} alt="Photo du plat analysé par EVA" />
          <div className="meal-preview-body">
            <strong>Analyse nutritionnelle EVA</strong>
            {analyzingMeal
              ? <span className="ai-status"><i className="dot pulsing" /> EVA analyse votre assiette…</span>
              : <p className="meal-analysis">{mealAnalysis}</p>}
            <div className="row" style={{ marginTop: 4 }}>
              <button className="btn btn-ghost sm" onClick={() => { setMealShot(null); setMealAnalysis(null) }}>Fermer</button>
            </div>
          </div>
        </div>
      )}

      <section className="card" data-zone="health">
        <div className="radar-health glass-lite">
          <div className="row between" style={{ marginTop: 0, marginBottom: 10 }}>
            <div className="card-kicker" style={{ margin: 0 }}><Icon name="heart" size={13} /> SANTÉ & BIOMÉTRIE</div>
            <span className="tag mini"><i className="dot" /> Capteurs synchronisés</span>
          </div>

          <div className="health-bento">
            <div className="health-tile">
              <div className="ht-head">
                <span>PAS QUOTIDIENS</span>
                <span className="delta up">+14%</span>
              </div>
              <strong className="ht-val">{steps.toLocaleString('fr-FR')}</strong>
              <span className="ht-sub">Objectif 10 000 pas · {Math.min(100, Math.round((steps / 10000) * 100))}%</span>
              <div className="group-meter" style={{ marginTop: 8 }}>
                <span style={{ width: `${Math.min(100, Math.round((steps / 10000) * 100))}%` }} />
              </div>
            </div>

            <div className="health-tile">
              <div className="ht-head">
                <span>PRISE DE POULS</span>
                <span className="pulse-dot" />
              </div>
              <strong className="ht-val">{measuring ? '…' : `${bpm} bpm`}</strong>
              <span className="ht-sub">Repos · VFC 68 ms (stable)</span>
              <button className="btn btn-soft sm" style={{ marginTop: 8, width: '100%', padding: '7px 10px' }} onClick={triggerPulseMeasure}>
                <Icon name="heart" size={13} filled />
                <span>{measuring ? 'Mesure optique…' : 'Prendre le pouls'}</span>
              </button>
            </div>
          </div>

          <div className="eva-health-box">
            <div className="row between" style={{ marginTop: 0, marginBottom: 6 }}>
              <div className="transcript-head" style={{ margin: 0 }}>
                <EvaAvatar size={13} /> ANALYSE IA EVA · TEMPS RÉEL
              </div>
              <button className="link-btn" style={{ fontSize: 11.5 }} onClick={runEvaHealthAnalysis}>
                {analyzingHealth ? 'Calcul…' : 'Actualiser'}
              </button>
            </div>
            <p className="eva-health-txt">{evaHealthAnalysis}</p>
            <div className="row" style={{ marginTop: 10 }}>
              <button className="btn btn-soft sm" onClick={() => onOpenEva(`Analyse mes ${steps} pas et mon pouls de ${bpm} bpm`)}>
                <Icon name="sparkle" size={13} /><span>Approfondir avec EVA</span>
              </button>
            </div>
          </div>
        </div>
      </section>

    </div>

      {liveSheet && (
        <SingleEntrySheet
          domainId={liveSheet.domainId}
          metricIds={liveSheet.metricIds}
          onClose={() => setLiveSheet(null)}
          onSaved={() => setEcoToast('C’est noté. Votre radar s’ajuste.')}
        />
      )}

      {sourceDomain && (
        <SourceSheet
          domainId={sourceDomain}
          connected={connectedSources[sourceDomain]}
          onClose={() => setSourceDomain(null)}
          onConnect={label => {
            const domainId = sourceDomain
            setConnectedSources(current => ({ ...current, [domainId]: label }))
            setSourceDomain(null)
            setEcoToast(`${label} est connecté. Le radar se mettra à jour à la prochaine synchronisation.`)
          }}
          onManual={() => {
            const domainId = sourceDomain
            setSourceDomain(null)
            setLiveSheet({ domainId })
          }}
        />
      )}

      {ecoToast && createPortal(
        <div className="v1-checkin-toast" role="status">
          <Icon name="check" size={13} /><span>{ecoToast}</span>
        </div>,
        document.body,
      )}
    </>
  )
}

/* =====================================================
   EVA — assistante IA (coaché, prefill Hub) & coach (alertes)
   ===================================================== */

export type EvaTone = 'stress' | 'sommeil' | 'nutrition' | 'douleur' | 'mental' | 'info'
export type EvaMessage = { from: 'eva' | 'me'; text: string; actions?: EvaAction[]; image?: string }
export type EvaAction = { label: string; kind: 'coach' | 'info' | 'emergency'; coachId?: string; coachName?: string; note?: string }

function evaRoutes(): { match: RegExp; tone: EvaTone; reply: string; actions: EvaAction[] }[] {
  return [
  {
    match: /stress|anxieu|panique|tension|pressé|surmen|surcharg/i,
    tone: 'stress',
    reply: 'Je note un pic de stress. Deux leviers marchent très bien : une respiration guidée maintenant, et un point avec une coach respiration cette semaine.',
    actions: [
      { label: 'Voir Camille (respiration)', kind: 'coach', coachId: 'camille', coachName: 'Camille Durand' },
      { label: 'Comprendre le stress', kind: 'info' },
    ],
  },
  {
    match: /sommeil|dors|dormir|insomni|nuit/i,
    tone: 'sommeil',
    reply: 'Vos nuits sont un signal important. Je peux vous orienter vers un accompagnement sommeil et vous donner une routine du soir.',
    actions: [
      { label: 'Voir Camille (sommeil & respiration)', kind: 'coach', coachId: 'camille', coachName: 'Camille Durand' },
      { label: 'Routine du soir', kind: 'info' },
    ],
  },
  {
    match: /recette|repas|bowl|petit.déjeuner|petit.d.j|petit dej/i,
    tone: 'nutrition',
    reply: 'Pour votre objectif de protéines au petit-déjeuner, je pars sur un bowl : 150 g de yaourt grec, 40 g de flocons d’avoine, un œuf mollet, 100 g de fruits rouges et 10 g d’amandes, soit environ 28 g de protéines. Préparez les flocons avec le yaourt la veille, ajoutez le reste le matin. Une version salée avec deux œufs et un demi-avocat fonctionne aussi.',
    actions: [
      { label: 'Voir Nora (nutrition)', kind: 'coach', coachId: 'nora', coachName: 'Nora Benali' },
      { label: 'Version salée', kind: 'info' },
    ],
  },
  {
    match: /mang|nutrition|aliment|sucre|régime|regime|petit.d.j/i,
    tone: 'nutrition',
    reply: 'Côté nutrition, Nora construit des habitudes tenables, sans interdits. Je peux aussi vous envoyer un guide gratuit pour commencer dès aujourd’hui.',
    actions: [
      { label: 'Voir Nora (nutrition)', kind: 'coach', coachId: 'nora', coachName: 'Nora Benali' },
      { label: 'Guide petit-déjeuner', kind: 'info' },
    ],
  },
  {
    match: /mouvement|mobilité|mobilite|étirement|etirement|épaule|epaule/i,
    tone: 'info',
    reply: 'Pour votre épaule droite, je propose 12 minutes : 2 min de cercles lents, 3 min d’ouverture avec un bâton, 2 min de gainage latéral, 2 min de respiration et 3 min d’étirement doux. Restez sous 3/10 de douleur ; si elle augmente, arrêtez et parlez-en à Marc.',
    actions: [
      { label: 'Voir Marc (mobilité & dos)', kind: 'coach', coachId: 'marc', coachName: 'Marc Lefèvre' },
      { label: 'Quand consulter un médecin', kind: 'info' },
    ],
  },
  {
    match: /douleur|mal|tension physique|dos|cervical|lombaire|blessure|genou/i,
    tone: 'douleur',
    reply: 'Pour une douleur, j’oriente vers Marc (réathlétisation). Et si elle persistait ou s’aggravait, un professionnel de santé reste la bonne porte — je peux vous aider à préparer la consultation.',
    actions: [
      { label: 'Voir Marc (mobilité & dos)', kind: 'coach', coachId: 'marc', coachName: 'Marc Lefèvre' },
      { label: 'Quand consulter un médecin', kind: 'info' },
    ],
  },
  {
    match: /trist|déprim|deprim|moros|isol|appréhens|peur|confiance|motiv|mental|clarté|clarte|charge/i,
    tone: 'mental',
    reply: 'Ce que vous décrivez mérite d’être pris au sérieux. Élodie propose un espace d’écoute sans jugement — et si le poids devient trop lourd, un psychologue ou votre médecin traitant est la voie à privilégier.',
    actions: [
      { label: 'Voir Élodie (santé mentale)', kind: 'coach', coachId: 'elodie', coachName: 'Élodie Martin' },
      { label: 'Ressources d’aide', kind: 'info' },
    ],
  },
  {
    match: /coach|choisir|commence|début|debut|trouve/i,
    tone: 'info',
    reply: 'Je peux vous guider. Dites-moi ce qui pèse le plus en ce moment — stress, sommeil, corps, mental, assiette — et je vous propose les bons profils.',
    actions: [
      { label: 'Stress', kind: 'info' },
      { label: 'Sommeil', kind: 'info' },
      { label: 'Corps', kind: 'info' },
    ],
  },
  ]
}

function evaReply(text: string): EvaMessage {
  const found = evaRoutes().find(r => r.match.test(text))
  if (found) return { from: 'eva', text: found.reply, actions: found.actions }
  return {
    from: 'eva',
    text: 'Je vous écoute. Vous pouvez me parler de votre stress, de votre sommeil, de votre énergie, d’une douleur ou d’une envie de changement — et je vous oriente vers le bon accompagnement.',
    actions: [
      { label: 'Stress', kind: 'info' },
      { label: 'Sommeil', kind: 'info' },
      { label: 'Corps', kind: 'info' },
      { label: 'Nutrition', kind: 'info' },
    ],
  }
}

export function EvaPanel({ role, prefill, onClose }: {
  role: 'coache' | 'coach'
  prefill?: string
  onClose: () => void
}) {
  const { name } = useStore()
  const firstName = role === 'coach' ? 'Camille' : name
  const [msgs, setMsgs] = useState<EvaMessage[]>([])
  const [draft, setDraft] = useState(prefill ?? '')
  const [typing, setTyping] = useState(false)
  const endRef = useRef<HTMLDivElement>(null)

  /* Photo d'un plat prise à l'appareil → analyse nutritionnelle d'EVA */
  const sendMeal = (file?: File) => {
    if (!file) return
    const url = URL.createObjectURL(file)
    setMsgs(m => [...m, { from: 'me', text: 'Photo de mon plat', image: url }])
    setTyping(true)
    setTimeout(() => {
      setTyping(false)
      setMsgs(m => [...m, {
        from: 'eva',
        text: 'Je vois un bowl de lentilles, avocat et œuf mollet : environ 520 kcal, 26 g de protéines, 48 g de glucides et 22 g de lipides. L’équilibre fibres/protéines est bon — ajoutez un fruit pour la vitamine C. Je peux l’ajouter à votre carnet si vous le souhaitez.',
      }])
    }, 1400)
  }

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [msgs.length, typing])

  const send = (text?: string) => {
    const t = (text ?? draft).trim()
    if (!t) return
    setMsgs(m => [...m, { from: 'me', text: t }])
    setDraft('')
    setTyping(true)
    setTimeout(() => {
      const reply = evaReply(t)
      const coach = role === 'coach'
        ? 'Signal enregistré dans la fiche de votre client. Souhaitez-vous que je prépare une note d’ajustement pour votre prochaine séance ?'
        : null
      setMsgs(m => [...m, coach ? { ...reply, text: `${reply.text} ${coach}` } : reply])
      setTyping(false)
    }, 1100)
  }

  const act = (a: EvaAction) => {
    if (a.kind === 'emergency') return
    setMsgs(m => [...m, {
      from: 'eva',
      text: a.kind === 'coach'
        ? `Je vous emmène vers ${a.coachName}. En cas de symptôme persistant ou aggravant, consultez votre médecin — Evol accompagne, il ne remplace pas un avis médical.`
        : a.note ?? 'Guide et ressources : je vous en dis plus ici, puis un coach peut prendre le relais.',
    }])
  }

  return (
    <div className="screen chat-screen eva-screen">
      <header className="chat-head">
        <button className="icon-btn" onClick={onClose} aria-label="Retour"><Icon name="chevron-left" size={19} /></button>
        <EvaAvatar size={38} />
        <div className="chat-who">
          <strong>EVA</strong>
          <span><i className="dot" /> Assistante Evol · IA</span>
        </div>
      </header>

      <div className="body eva-console">
        <div className="eva-feed">
          <div className="eva-greet">
            <h2>Bonjour {firstName},<br />en quoi puis-je vous aider ?</h2>
            {role !== 'coach' && <p>Photo de plat, sommeil, stress, séance : je suis là pour vous orienter.</p>}
          </div>
          {msgs.map((m, k) => (
            m.from === 'me'
              ? <div key={k} className="bubble-row me">
                  <div className="bubble">
                    {m.image && <img className="bubble-img" src={m.image} alt="Plat envoyé à EVA" />}
                    <p>{m.text}</p><span>{new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                </div>
              : <div key={k} className="eva-cardmsg">
                  <div className="eva-cardmsg-head"><EvaAvatar size={16} /><strong>EVA</strong></div>
                  <p>{m.text}</p>
                  {m.actions && (
                    <div className="eva-actions">
                      {m.actions.map((a, i) => (
                        <button key={i} className={'eva-action' + (a.kind === 'emergency' ? ' urgent' : '')} onClick={() => act(a)}>
                          {a.kind === 'coach' && <Icon name="user" size={13} />}
                          {a.kind === 'emergency' && <Icon name="alert" size={13} />}
                          <span>{a.label}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
          ))}
          {typing && <div className="eva-cardmsg eva-typing"><EvaAvatar size={15} /><i /><i /><i /></div>}
          <div ref={endRef} />
        </div>
      </div>

      <div className="eva-composer glass">
        <label className="eva-shot" title="Photographier mon plat">
          <Icon name="camera" size={18} />
          <input
            type="file"
            accept="image/*"
            capture="environment"
            aria-label="Photographier un plat pour analyse IA"
            onChange={e => { sendMeal(e.target.files?.[0]); e.target.value = '' }}
          />
        </label>
        <input
          aria-label={role === 'coach' ? 'Demander à EVA' : 'Écrire à EVA'}
          value={draft}
          onChange={e => setDraft(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); send() } }}
        />
        <button className={'send-btn' + (draft.trim() ? ' ready' : '')} onClick={() => send()} aria-label="Envoyer">
          <Icon name="send" size={17} />
        </button>
      </div>
    </div>
  )
}
