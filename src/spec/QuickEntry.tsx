import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from '../Icon'
import { useStore } from '../store'
import {
  specActiveCoaches, specActiveDomains,
  type SpecDomainId,
} from './data'

/* ============================================================
   SAISIE RAPIDE — un seul tiroir pour les domaines réellement
   suivis. Chaque validation alimente le radar et la page domaine.
   ============================================================ */

const domainIcon = (id: SpecDomainId) =>
  id === 'sport' ? 'activity' : id === 'nutrition' ? 'heart' : id === 'mental' ? 'sparkle' : 'grid'

const SESSIONS = ['Mobilité', 'Renfo', 'Cardio', 'Marche']
const DURATIONS = [10, 20, 30, 45]
const MOODS = ['😞', '😕', '😐', '🙂', '😄']

function formatSleep(hours: number) {
  const h = Math.floor(hours)
  const m = Math.round((hours - h) * 60)
  return `${h} h ${String(m).padStart(2, '0')}`
}

export function QuickEntrySheet({ open, onClose, onSaved, program = false }: {
  open: boolean
  onClose: () => void
  onSaved?: () => void
  program?: boolean
}) {
  const {
    goals, extraCoachIds, coachOverrides, quick, addWater, toggleTask, updateQuick, advanceGoal,
  } = useStore()
  const active = useMemo(() => specActiveCoaches(goals, extraCoachIds, program, coachOverrides), [goals, extraCoachIds, program, coachOverrides])
  const domains = useMemo(() => specActiveDomains(active), [active])

  const [session, setSession] = useState<string | null>(quick.session)
  const [duration, setDuration] = useState(quick.duration)
  const [feeling, setFeeling] = useState(quick.feeling)
  const [calories, setCalories] = useState(String(quick.calories))
  const [meal, setMeal] = useState(quick.meal)
  const [photoState, setPhotoState] = useState<'idle' | 'analyzing' | 'done'>(quick.meal ? 'done' : 'idle')
  const [portions, setPortions] = useState({ plat: 100, proteine: 100, sauce: 40 })
  const [mood, setMood] = useState<number | null>(quick.mood)
  const [energy, setEnergy] = useState<number | null>(quick.energy)
  const [sleepHours, setSleepHours] = useState(quick.sleepHours)
  const [sleepQuality, setSleepQuality] = useState(quick.sleepQuality)
  const [selectedCoach, setSelectedCoach] = useState<Record<string, string>>({})
  const [touched, setTouched] = useState<Partial<Record<SpecDomainId, boolean>>>({})
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const coachesByDomain = useMemo(() => {
    const out: Record<string, typeof active> = {}
    for (const item of active) (out[item.domainId] ??= []).push(item)
    return out
  }, [active])

  useEffect(() => {
    if (!open) return
    setSession(quick.session)
    setDuration(quick.duration)
    setFeeling(quick.feeling)
    setCalories(String(quick.calories))
    setMeal(quick.meal)
    setPhotoState(quick.meal ? 'done' : 'idle')
    setMood(quick.mood)
    setEnergy(quick.energy)
    setSleepHours(quick.sleepHours)
    setSleepQuality(quick.sleepQuality)
    setSelectedCoach(Object.fromEntries(
      Object.entries(coachesByDomain)
        .map(([domain, coaches]) => [domain, coaches[0]?.coach.id])
        .filter((entry): entry is [string, string] => Boolean(entry[1])),
    ))
    setTouched({})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current) }, [])

  if (!open) return null

  const touch = (domain: SpecDomainId) => setTouched(current => ({ ...current, [domain]: true }))
  const namesFor = (domain: SpecDomainId) =>
    active.filter(item => item.domainId === domain).map(item => item.coach.firstName).join(' · ')

  const picker = (domain: SpecDomainId) => {
    const coaches = coachesByDomain[domain] ?? []
    if (coaches.length < 2) return null
    return (
      <div className="quick-coach-pick" role="group" aria-label="Attribuer la saisie à un coach">
        {coaches.map(({ coach }) => (
          <button
            key={coach.id}
            className={'quick-coach-chip' + (selectedCoach[domain] === coach.id ? ' on' : '')}
            onClick={() => setSelectedCoach(current => ({ ...current, [domain]: coach.id }))}
            aria-pressed={selectedCoach[domain] === coach.id}
          >
            {coach.firstName}
          </button>
        ))}
      </div>
    )
  }

  const estimatedKcal = Math.round(300 + portions.plat * 1.2 + portions.proteine * 0.8 + portions.sauce * 2)

  const analyzePhoto = () => {
    setPhotoState('analyzing')
    touch('nutrition')
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => {
      setPhotoState('done')
      setMeal({ title: 'Bowl lentilles, avocat & œuf mollet', kcal: estimatedKcal })
    }, 700)
  }

  const save = () => {
    const parsedCalories = Math.max(0, Math.round(Number(calories) || 0))
    const nextMeal = meal ? { ...meal, kcal: estimatedKcal } : null
    updateQuick({
      session, duration, feeling,
      calories: parsedCalories,
      meal: nextMeal,
      mood, energy,
      sleepHours, sleepQuality,
      lastSavedAt: Date.now(),
    })
    const tasksDone = quick.tasks.filter(task => task.done).length
    for (const domain of domains) {
      if (!touched[domain]) continue
      const coaches = active.filter(item => item.domainId === domain)
      const amount = domain === 'organisation' ? Math.max(1, tasksDone) : 1
      const target = selectedCoach[domain] ?? coaches[0]?.coach.id
      for (const item of coaches) {
        if (coaches.length === 1 || item.coach.id === target) advanceGoal(item.coach.id, amount)
      }
    }
    onSaved?.()
    onClose()
  }

  const coachNames = (domain: SpecDomainId) => namesFor(domain)
  const ownDomain = (domain: SpecDomainId) => active.some(item => item.domainId === domain)

  return createPortal((
    <div className="spec-sheet-backdrop quick-backdrop" onClick={onClose}>
      <div className="spec-sheet quick-sheet" onClick={event => event.stopPropagation()} role="dialog" aria-modal="true" aria-label="Saisie rapide">
        <div className="spec-sheet-handle" />
        <div className="spec-sheet-top quick-sheet-top">
          <span>SAISIE RAPIDE</span>
          <button className="icon-btn" onClick={onClose} aria-label="Fermer"><Icon name="close" size={16} /></button>
        </div>
        <div className="quick-intro">
          <h2>Quelques secondes,<br />pas un formulaire.</h2>
          <p>Seuls vos suivis actifs apparaissent. Tout se met à jour dans votre écosystème.</p>
        </div>

        {domains.length === 0 && (
          <div className="quick-empty">
            <Icon name="compass" size={22} />
            <strong>Aucun suivi actif pour l’instant.</strong>
            <span>Choisissez un coach dans Explorer pour ouvrir votre première saisie.</span>
          </div>
        )}

        <div className="quick-sections">
          {ownDomain('sport') && (
            <section className="quick-block">
              <header className="quick-block-head">
                <span className="quick-block-ico"><Icon name={domainIcon('sport')} size={15} /></span>
                <div><strong>Sport</strong><em>{coachNames('sport')}</em></div>
                <span className="quick-elapsed">~ 10 s</span>
              </header>
              {picker('sport')}
              <div className="quick-label">Votre séance</div>
              <div className="quick-chips">
                {SESSIONS.map(item => (
                  <button
                    key={item}
                    className={'quick-chip' + (session === item ? ' on' : '')}
                    onClick={() => { setSession(item); touch('sport') }}
                    aria-pressed={session === item}
                  >
                    {item}
                  </button>
                ))}
              </div>
              <div className="quick-inline">
                <span className="quick-label">Durée</span>
                <div className="quick-chips compact">
                  {DURATIONS.map(value => (
                    <button
                      key={value}
                      className={'quick-chip' + (duration === value ? ' on' : '')}
                      onClick={() => { setDuration(value); touch('sport') }}
                      aria-pressed={duration === value}
                    >
                      {value} min
                    </button>
                  ))}
                </div>
              </div>
              <div className="quick-inline">
                <span className="quick-label">Ressenti <em>{feeling}/10</em></span>
                <div className="quick-scale">
                  {Array.from({ length: 10 }, (_, index) => index + 1).map(value => (
                    <button
                      key={value}
                      className={feeling === value ? 'on' : ''}
                      onClick={() => { setFeeling(value); touch('sport') }}
                      aria-pressed={feeling === value}
                      aria-label={`Ressenti ${value} sur 10`}
                    >
                      {value}
                    </button>
                  ))}
                </div>
              </div>
            </section>
          )}

          {ownDomain('nutrition') && (
            <section className="quick-block">
              <header className="quick-block-head">
                <span className="quick-block-ico"><Icon name={domainIcon('nutrition')} size={15} /></span>
                <div><strong>Nutrition</strong><em>{coachNames('nutrition')}</em></div>
                <span className="quick-elapsed">1 tap</span>
              </header>
              {picker('nutrition')}

              <div className="quick-water">
                <div>
                  <strong>{quick.hydration} verres</strong>
                  <span>Hydratation du jour</span>
                </div>
                <button className="quick-chip on" onClick={() => { addWater(); touch('nutrition') }}>
                  <Icon name="plus" size={13} /> 1 verre
                </button>
              </div>

              <div className="quick-toggle">
                <span><Icon name="heart" size={13} /> Suivi calorique <em>sans couleur ni verdict</em></span>
                <button
                  className={'switch' + (quick.caloriesEnabled ? ' on' : '')}
                  onClick={() => { updateQuick({ caloriesEnabled: !quick.caloriesEnabled }); touch('nutrition') }}
                  aria-pressed={quick.caloriesEnabled}
                  aria-label="Afficher le suivi calorique"
                >
                  <i />
                </button>
              </div>
              {quick.caloriesEnabled && (
                <label className="quick-calories">
                  <span>Repères du jour</span>
                  <span className="quick-calories-value">
                    <input
                      type="number"
                      inputMode="numeric"
                      value={calories}
                      onChange={event => { setCalories(event.target.value); touch('nutrition') }}
                    />
                    kcal <em>estimation</em>
                  </span>
                </label>
              )}

              {photoState === 'idle' && (
                <button className="quick-photo" onClick={analyzePhoto}>
                  <span className="quick-photo-ico"><Icon name="camera" size={18} /></span>
                  <span><strong>Analyser un plat en photo</strong><em>IA · estimation modifiable · photo supprimée</em></span>
                  <Icon name="chevron-right" size={15} />
                </button>
              )}

              {photoState === 'analyzing' && (
                <div className="quick-photo-loading"><span className="quick-loader" /><span>Analyse de votre plat…</span></div>
              )}

              {photoState === 'done' && (
                <div className="quick-meal">
                  <div className="quick-meal-head">
                    <span className="quick-meal-badge">Estimation</span>
                    <strong>{estimatedKcal} kcal</strong>
                    <button onClick={() => { setPhotoState('idle'); setMeal(null); touch('nutrition') }} aria-label="Relancer une analyse">
                      <Icon name="refresh" size={14} />
                    </button>
                  </div>
                  <p>{meal?.title ?? 'Bowl lentilles, avocat & œuf mollet'}</p>
                  <div className="quick-sliders">
                    {([['plat', 'Portion'], ['proteine', 'Protéines'], ['sauce', 'Sauce / lipides']] as const).map(([key, label]) => (
                      <label key={key}>
                        <span>{label}<em>{portions[key]} %</em></span>
                        <input
                          type="range"
                          min="25"
                          max="150"
                          step="5"
                          value={portions[key]}
                          onChange={event => { setPortions({ ...portions, [key]: Number(event.target.value) }); touch('nutrition') }}
                        />
                      </label>
                    ))}
                  </div>
                  <p className="quick-photo-note"><Icon name="shield" size={11} /> Photo supprimée après analyse. Seules les valeurs estimées restent.</p>
                </div>
              )}
            </section>
          )}

          {ownDomain('mental') && (
            <section className="quick-block">
              <header className="quick-block-head">
                <span className="quick-block-ico"><Icon name={domainIcon('mental')} size={15} /></span>
                <div><strong>Mental</strong><em>{coachNames('mental')}</em></div>
                <span className="quick-elapsed">1 tap</span>
              </header>
              {picker('mental')}

              <div className="quick-label">Humeur</div>
              <div className="quick-moods" role="group" aria-label="Humeur">
                {MOODS.map((face, index) => {
                  const value = index + 1
                  return (
                    <button
                      key={face}
                      className={mood === value ? 'on' : ''}
                      onClick={() => { setMood(value); updateQuick({ mood: value }); touch('mental') }}
                      aria-pressed={mood === value}
                      aria-label={`Humeur ${value} sur 5`}
                    >
                      <span aria-hidden>{face}</span>
                    </button>
                  )
                })}
              </div>
              <div className="quick-label">Énergie</div>
              <div className="quick-moods" role="group" aria-label="Énergie">
                {MOODS.map((_, index) => {
                  const value = index + 1
                  return (
                    <button
                      key={value}
                      className={energy === value ? 'on' : ''}
                      onClick={() => { setEnergy(value); updateQuick({ energy: value }); touch('mental') }}
                      aria-pressed={energy === value}
                      aria-label={`Énergie ${value} sur 5`}
                    >
                      <span aria-hidden>{value}</span>
                    </button>
                  )
                })}
              </div>

              <label className="quick-slider">
                <span>Sommeil <em>{formatSleep(sleepHours)}</em></span>
                <input
                  type="range"
                  min="4"
                  max="10"
                  step="0.25"
                  value={sleepHours}
                  onChange={event => { setSleepHours(Number(event.target.value)); updateQuick({ sleepHours: Number(event.target.value) }); touch('mental') }}
                />
              </label>
              <label className="quick-slider">
                <span>Qualité <em>{sleepQuality}/5</em></span>
                <input
                  type="range"
                  min="1"
                  max="5"
                  step="1"
                  value={sleepQuality}
                  onChange={event => { setSleepQuality(Number(event.target.value)); updateQuick({ sleepQuality: Number(event.target.value) }); touch('mental') }}
                />
              </label>
            </section>
          )}

          {ownDomain('organisation') && (
            <section className="quick-block">
              <header className="quick-block-head">
                <span className="quick-block-ico"><Icon name={domainIcon('organisation')} size={15} /></span>
                <div><strong>Organisation</strong><em>{coachNames('organisation')}</em></div>
                <span className="quick-elapsed">1 tap</span>
              </header>
              {picker('organisation')}
              <div className="quick-label">Tâches clés du jour</div>
              <div className="quick-tasks">
                {quick.tasks.map(task => (
                  <button
                    key={task.id}
                    className={'quick-task' + (task.done ? ' done' : '')}
                    onClick={() => { toggleTask(task.id); touch('organisation') }}
                    aria-pressed={task.done}
                  >
                    <span className={'cbox' + (task.done ? ' on' : '')}>{task.done && <Icon name="check" size={12} strokeWidth={2.5} />}</span>
                    <span>{task.label}</span>
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>

        <button className="btn btn-primary quick-save" onClick={save}>
          <Icon name="check" size={15} /><span>Enregistrer ma saisie</span>
        </button>
        <p className="quick-foot"><Icon name="shield" size={11} /> Le radar et la page de chaque coach se mettent à jour automatiquement.</p>
      </div>
    </div>
  ), document.body)
}
