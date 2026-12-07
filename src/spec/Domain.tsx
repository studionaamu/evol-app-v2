import { useState } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from '../Icon'
import { Avatar } from '../bits'
import { useStore } from '../store'
import { messages } from '../content/messages'
import {
  SPEC_EVOLIA_REFERENT, SPEC_EXTRA_COACHES, SPEC_GOALS, SPEC_NEXT_SESSIONS, coachFor, dom,
  type SpecCoach, type SpecDomainId,
} from './data'

/* ============================================================
   PAGE DÉDIÉE À UN DOMAINE — coachs, objets, données manuelles
   ============================================================ */

const domainIcon = (id: SpecDomainId) =>
  id === 'sport' ? 'activity' : id === 'nutrition' ? 'heart' : id === 'mental' ? 'sparkle' : 'grid'

const FORMATS: Record<SpecDomainId, { label: string; next: string; note: string }> = {
  sport: { label: 'Apple Watch Series 9', next: 'Séances synchronisées', note: 'Montre connectée · synchronisée il y a 4 min' },
  nutrition: { label: 'Balance Withings Body+', next: 'Pesée du matin', note: 'Balance connectée · synchronisée à 07:12' },
  mental: { label: 'Apple Watch Series 9', next: 'Sommeil & récupération', note: 'Montre connectée · synchronisée au réveil' },
  organisation: { label: 'Aucun objet requis', next: 'Suivi manuel', note: 'Vous gardez la main sur chaque saisie' },
}

function MealSheet({ open, onClose, onSave }: { open: boolean; onClose: () => void; onSave: () => void }) {
  const [portions, setPortions] = useState({ plat: 100, proteine: 100, sauce: 40 })
  if (!open) return null
  return createPortal((
    <div className="spec-sheet-backdrop" onClick={onClose}>
      <div className="spec-sheet spec-meal-sheet" onClick={e => e.stopPropagation()}>
        <div className="spec-sheet-handle" />
        <div className="spec-sheet-top">
          <span>ANALYSE PHOTO</span>
          <span className="spec-estimation">Estimation</span>
        </div>
        <div className="spec-meal-photo"><Icon name="camera" size={26} /><span>Photo de votre plat</span></div>
        <h2>Bowl lentilles, avocat & œuf mollet</h2>
        <p className="spec-meal-meta">Environ 520 kcal · 26 g protéines · 48 g glucides · 22 g lipides</p>
        <div className="spec-portion-list">
          {([
            ['plat', 'Portion du plat'],
            ['proteine', 'Protéines'],
            ['sauce', 'Sauce / matière grasse'],
          ] as const).map(([key, label]) => (
            <label className="spec-portion" key={key}>
              <span>{label}<em>{portions[key]} %</em></span>
              <input type="range" min="25" max="150" step="5" value={portions[key]} onChange={e => setPortions({ ...portions, [key]: Number(e.target.value) })} />
            </label>
          ))}
        </div>
        <p className="spec-photo-note"><Icon name="shield" size={11} /> Photo supprimée après analyse. Seules les valeurs estimées sont conservées.</p>
        <button className="btn btn-primary" onClick={() => { onSave(); onClose() }}><span>Ajouter au suivi</span><Icon name="check" size={16} /></button>
        <button className="spec-skip" onClick={onClose}>Fermer</button>
      </div>
    </div>
  ), document.body)
}

function CheckinSheet({ open, domain, onClose, onSave }: { open: boolean; domain: SpecDomainId; onClose: () => void; onSave: () => void }) {
  const [energy, setEnergy] = useState(3)
  const [note, setNote] = useState('')
  if (!open) return null
  return createPortal((
    <div className="spec-sheet-backdrop" onClick={onClose}>
      <div className="spec-sheet" onClick={e => e.stopPropagation()}>
        <div className="spec-sheet-handle" />
        <div className="spec-sheet-top">
          <span>CHECK-IN CIBLÉ</span>
          <span className="spec-origin hand"><Icon name="hand" size={11} /></span>
        </div>
        <h2>{dom(domain).label}, aujourd’hui.</h2>
        <p>Un repère rapide pour votre coach. Pas de note, pas de verdict.</p>
        <div className="spec-checkin-label">Énergie ressentie</div>
        <div className="spec-checkin-scale" role="group" aria-label="Énergie ressentie">
          {[1, 2, 3, 4, 5].map(value => (
            <button key={value} className={energy === value ? 'on' : ''} onClick={() => setEnergy(value)} aria-pressed={energy === value}>{value}</button>
          ))}
        </div>
        <label className="spec-checkin-note">
          <span>Un mot pour votre coach <em>facultatif</em></span>
          <input value={note} onChange={e => setNote(e.target.value)} placeholder="Ce qui a aidé, ce qui pèse…" />
        </label>
        <button className="btn btn-primary" onClick={onSave}><span>Enregistrer le check-in</span><Icon name="check" size={16} /></button>
        <button className="spec-skip" onClick={onClose}>Plus tard</button>
      </div>
    </div>
  ), document.body)
}

function CoachCard({ coach, secondary, followed, onToggle, onContact }: {
  coach: SpecCoach
  secondary?: boolean
  followed?: boolean
  onToggle?: () => void
  onContact: () => void
}) {
  const session = SPEC_NEXT_SESSIONS[coach.id]
  return (
    <article className="domain-coach">
      <div className="domain-coach-head">
        <Avatar hue={coach.hue} initials={coach.initials} photo={coach.photo} size={46} ring />
        <div className="domain-coach-id">
          <strong>{coach.name}</strong>
          <em>{coach.role}</em>
        </div>
        {secondary && onToggle && (
          <button className={'domain-follow' + (followed ? ' on' : '')} onClick={onToggle} aria-pressed={followed}>
            <Icon name={followed ? 'check' : 'plus'} size={12} /> {followed ? 'Suivi' : 'Suivre'}
          </button>
        )}
      </div>
      {session && (
        <div className="domain-session">
          <span className="domain-session-ico"><Icon name="calendar" size={14} /></span>
          <div>
            <span>Prochaine séance</span>
            <strong>{session.date} · {session.time}</strong>
          </div>
          <span className="domain-session-format">{session.format}</span>
        </div>
      )}
      <button className="btn spec-btn-outline domain-contact" onClick={onContact}>
        <Icon name="chat" size={14} /><span>Contacter {coach.firstName}</span>
      </button>
    </article>
  )
}

export function DomainPage({ domainId, followedIds, focusCoachId, onBack, onContact, onOpenDossier, onToggleFollow, embedded = false }: {
  domainId: SpecDomainId
  followedIds: string[]
  focusCoachId?: string
  onBack: () => void
  onContact: (coachId: string) => void
  onOpenDossier?: (coachId: string) => void
  onToggleFollow: (coachId: string) => void
  embedded?: boolean
}) {
  const { goalProgress, advanceGoal, quick, updateQuick, addWater, devices } = useStore()
  const domain = dom(domainId)
  const extras = SPEC_EXTRA_COACHES.filter(coach => coach.domainId === domainId)
  const baseCoaches: { coach: SpecCoach; secondary: boolean }[] = [
    { coach: coachFor(domainId), secondary: false },
    ...extras.map(coach => ({ coach, secondary: true })),
  ]
  const focusCoach = focusCoachId
    ? [...baseCoaches, { coach: SPEC_EVOLIA_REFERENT, secondary: true }].find(item => item.coach.id === focusCoachId)
    : undefined
  const coaches = focusCoach && focusCoach.coach.id !== coachFor(domainId).id
    ? [focusCoach, ...baseCoaches.filter(item => item.coach.id !== focusCoach.coach.id)]
    : baseCoaches
  const goalCoach = focusCoach?.coach ?? coachFor(domainId)
  const goalDef = SPEC_GOALS[goalCoach.id] ?? { objective: 'Avancer à votre rythme', done: 0, total: 3, unit: 'étapes', milestone: '3 étapes sur 3 semaines', next: '4 étapes sur 4 semaines' }
  const goalDone = Math.min(goalDef.total, goalProgress[goalCoach.id] ?? goalDef.done)
  const goalPct = Math.round((goalDone / Math.max(1, goalDef.total)) * 100)
  const connectedDevice = devices.find(device => device.domainId === domainId && device.connected)
  const domainDevice = connectedDevice ?? devices.find(device => device.domainId === domainId)
  const sleepLabel = (() => {
    const h = Math.floor(quick.sleepHours)
    const m = Math.round((quick.sleepHours - h) * 60)
    return `${h} h ${String(m).padStart(2, '0')}`
  })()
  const tasksDone = quick.tasks.filter(task => task.done).length
  const nextSession = SPEC_NEXT_SESSIONS[goalCoach.id]

  const [manual, setManual] = useState(false)
  const [dataTab, setDataTab] = useState<'devices' | 'data'>('devices')
  const [history, setHistory] = useState<'7' | '28' | '90'>('7')
  const [mealOpen, setMealOpen] = useState(false)
  const [checkinOpen, setCheckinOpen] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [values, setValues] = useState({ steps: '8 420', heart: '58', weight: '68,4', sleep: '7 h 20', mood: '4', tasks: '2' })

  const notify = (text: string) => {
    setToast(text)
    window.setTimeout(() => setToast(null), 2800)
  }

  const manualFields: Record<SpecDomainId, { key: keyof typeof values; label: string; suffix?: string }[]> = {
    sport: [{ key: 'steps', label: 'Pas aujourd’hui' }, { key: 'heart', label: 'FC au repos', suffix: 'bpm' }, { key: 'sleep', label: 'Sommeil' }],
    nutrition: [{ key: 'weight', label: 'Poids', suffix: 'kg' }, { key: 'steps', label: 'Activité (pas)' }],
    mental: [{ key: 'sleep', label: 'Sommeil' }, { key: 'mood', label: 'Humeur', suffix: '/ 5' }],
    organisation: [{ key: 'tasks', label: 'Tâches tenues', suffix: '/ 3' }, { key: 'mood', label: 'Clarté mentale', suffix: '/ 5' }],
  }

  const body = (
    <div className={'spec-domain-page' + (embedded ? ' embedded' : '')}>
      {!embedded && <header className="domain-top">
        <button className="icon-btn" onClick={onBack} aria-label="Retour"><Icon name="chevron-left" size={20} /></button>
        <div>
          <span className="domain-kicker">{focusCoach ? 'VOTRE COACH' : 'DOMAINE'}</span>
          <h1>{focusCoach ? focusCoach.coach.name : domain.label}</h1>
          {focusCoach && <span className="domain-focus-role">{focusCoach.coach.role}</span>}
        </div>
        <span className="domain-top-ico"><Icon name={domainIcon(domainId)} size={18} /></span>
      </header>}

      <div className="domain-body">
        {focusCoach ? (
          <section className="domain-section domain-dossier-entry">
            <div className="domain-section-head">
              <h2>Objectifs & paliers</h2>
              <span>Avec {goalCoach.firstName}</span>
            </div>
            <p className="domain-dossier-lede">{messages.dossier.intro}</p>
            <button className="btn btn-primary domain-dossier-cta" onClick={() => onOpenDossier?.(goalCoach.id)}>
              <Icon name="file" size={14} /><span>{messages.dossier.open}</span><Icon name="arrow-right" size={13} />
            </button>
          </section>
        ) : (
          <>
        <section className="domain-section domain-goal">
          <div className="domain-section-head">
            <h2>Objectif clé</h2>
            <span>{goalCoach.firstName} · {goalDef.unit}</span>
          </div>
          <div className="domain-goal-objective">
            <strong>{goalDef.objective}</strong>
            <span>{goalDone}/{goalDef.total}</span>
          </div>
          <div className="domain-goal-bar"><i style={{ width: `${goalPct}%` }} /></div>
          <div className="domain-goal-foot">
            <span>{goalPct}% de la cible</span>
            <button
              className={'domain-goal-btn' + (goalDone >= goalDef.total ? ' done' : '')}
              disabled={goalDone >= goalDef.total}
              onClick={() => advanceGoal(goalCoach.id)}
            >
              {goalDone >= goalDef.total
                ? <><Icon name="check" size={12} /> Palier atteint</>
                : <>+ Enregistrer une avancée <Icon name="arrow-right" size={12} /></>}
            </button>
          </div>
        </section>

        <section className="domain-section domain-steps">
          <div className="domain-section-head">
            <h2>Prochaines étapes</h2>
            <span>Avec {goalCoach.firstName}</span>
          </div>
          <ol className="domain-step-list">
            <li>
              <span className="domain-step-index">01</span>
              <div><strong>Cette semaine</strong><p>{goalDef.objective} · {goalDone}/{goalDef.total} {goalDef.unit}.</p></div>
            </li>
            <li>
              <span className="domain-step-index">02</span>
              <div><strong>Prochain palier</strong><p>{goalDef.next}</p></div>
            </li>
            <li>
              <span className="domain-step-index">03</span>
              <div><strong>Prochain rendez-vous</strong><p>{nextSession ? `${nextSession.date} · ${nextSession.time} · ${nextSession.format}` : 'À planifier avec votre coach.'}</p></div>
            </li>
          </ol>
        </section>
          </>
        )}

        <section className="domain-section">
          <div className="domain-section-head">
            <h2>Comment ça marche ?</h2>
            <span>En 3 temps</span>
          </div>
          <div className="domain-how">
            <div><span>01</span><strong>Vous partagez</strong><p>Vos repères du quotidien, à la voix ou en un geste.</p></div>
            <div><span>02</span><strong>{goalCoach.firstName} ajuste</strong><p>Le programme évolue selon votre énergie, sans injonction.</p></div>
            <div><span>03</span><strong>Vous avancez</strong><p>Chaque palier validé est daté dans votre carnet.</p></div>
          </div>
        </section>

        {!focusCoach && (
          <section className="domain-section">
            <div className="domain-section-head">
              <h2>Jalons</h2>
              <span>{goalPct}% du programme</span>
            </div>
            <div className="domain-milestones">
              {['Point de départ', goalDef.objective, goalDef.next].map((label, index) => (
                <div key={label} className={'domain-milestone' + (index < goalDone ? ' done' : '')}>
                  <span>{index < goalDone ? <Icon name="check" size={11} /> : index + 1}</span>
                  <div><strong>{label}</strong><em>{index === 0 ? 'Validé' : index < goalDone ? 'Atteint' : 'À venir'}</em></div>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="domain-section">
          <div className="domain-section-head">
            <h2>Historique</h2>
            <div className="domain-history-tabs" role="tablist" aria-label="Période de l’historique">
              {(['7', '28', '90'] as const).map(range => (
                <button key={range} role="tab" aria-selected={history === range} className={history === range ? 'on' : ''} onClick={() => setHistory(range)}>{range} j</button>
              ))}
            </div>
          </div>
          <div className="domain-history">
            <div><span>Régularité</span><strong>{history === '7' ? '86' : history === '28' ? '78' : '74'}%</strong><small>{history} derniers jours</small></div>
            <div><span>Énergie moyenne</span><strong>{history === '7' ? '3,9' : history === '28' ? '3,6' : '3,5'}<em>/ 5</em></strong><small>Ressenti partagé</small></div>
            <div><span>Jalons validés</span><strong>{goalDone}<em>/ {goalDef.total}</em></strong><small>Sur la période</small></div>
          </div>
        </section>

        <section className="domain-section">
          <div className="domain-section-head">
            <h2>Comptes-rendus partagés</h2>
            <span>2 disponibles</span>
          </div>
          <div className="domain-reports">
            <article><span className="domain-report-date">28 nov. 2026</span><strong>Point de mi-parcours</strong><p>{goalDef.objective} · {goalDone}/{goalDef.total} {goalDef.unit}. Le rythme est régulier, on conserve la même cadence.</p><em>Partagé par {goalCoach.firstName}</em></article>
            <article><span className="domain-report-date">14 nov. 2026</span><strong>Premier bilan</strong><p>Un point de départ clair, des repères simples et un objectif tenable sur les prochaines semaines.</p><em>Partagé par {goalCoach.firstName}</em></article>
          </div>
        </section>

        <section className="domain-section">
          <div className="domain-section-head">
            <h2>{coaches.length > 1 ? 'Vos coachs' : 'Votre coach'}</h2>
            <span>{domain.shortLabel}</span>
          </div>
          <div className="domain-coaches-rail">
            {coaches.map(({ coach, secondary }) => (
              <CoachCard
                key={coach.id}
                coach={coach}
                secondary={secondary}
                followed={followedIds.includes(coach.id)}
                onToggle={() => onToggleFollow(coach.id)}
                onContact={() => onContact(coach.id)}
              />
            ))}
          </div>
        </section>

        <section className="domain-section domain-data-section">
          <div className="domain-data-tabs" role="tablist" aria-label="Objets connectés et mes données">
            <button
              role="tab"
              id="domain-tab-devices"
              aria-selected={dataTab === 'devices'}
              aria-controls="domain-panel-devices"
              className={dataTab === 'devices' ? 'on' : ''}
              onClick={() => setDataTab('devices')}
            >
              <Icon name={domainId === 'nutrition' ? 'scale' : domainId === 'organisation' ? 'hand' : 'watch'} size={14} />
              <span>Objets connectés</span>
            </button>
            <button
              role="tab"
              id="domain-tab-data"
              aria-selected={dataTab === 'data'}
              aria-controls="domain-panel-data"
              className={dataTab === 'data' ? 'on' : ''}
              onClick={() => setDataTab('data')}
            >
              <Icon name="edit" size={14} />
              <span>Mes données</span>
            </button>
          </div>

          {dataTab === 'devices' ? (
            <div className="domain-data-panel" id="domain-panel-devices" role="tabpanel" aria-labelledby="domain-tab-devices" tabIndex={0}>
              <div className="domain-data-panel-head end">
                <span className={'domain-badge' + (connectedDevice ? ' connected' : '')}>
                  <i /> {domainId === 'organisation' ? 'Manuel' : connectedDevice ? 'Connecté' : 'Non connecté'}
                </span>
              </div>

              <article className="domain-device">
                <span className="domain-device-ico"><Icon name={domainId === 'nutrition' ? 'scale' : domainId === 'organisation' ? 'hand' : 'watch'} size={20} /></span>
                <div>
                  <strong>{domainId === 'organisation' ? 'Aucun objet requis' : domainDevice?.name ?? 'Aucun appareil associé'}</strong>
                  <em>{domainId === 'organisation' ? FORMATS[domainId].note : connectedDevice ? connectedDevice.detail : 'Connectez un appareil depuis Réglages'}</em>
                </div>
                <span className={'domain-device-state' + (connectedDevice ? '' : ' off')}>{domainId === 'organisation' ? 'Manuel' : connectedDevice ? 'Synchronisé' : 'À connecter'}</span>
              </article>

              {domainId === 'sport' && (
                <div className="domain-metric-grid">
                  <div><span>Pas aujourd’hui</span><strong>8 420</strong><small>Objectif libre</small></div>
                  <div><span>Séances synchronisées</span><strong>{goalDone} <em>/ {goalDef.total}</em></strong><small>Cette semaine</small></div>
                  <div><span>Fréquence cardiaque</span><strong>58 <em>bpm</em></strong><small>Au repos</small></div>
                </div>
              )}

              {domainId === 'nutrition' && (
                <>
                  <div className="domain-metric-grid two">
                    <div><span>Poids</span><strong>68,4 <em>kg</em></strong><small>Ce matin · balance</small></div>
                    <div><span>Masse grasse</span><strong>21 <em>%</em></strong><small>Composition corporelle</small></div>
                    <div><span>Masse musculaire</span><strong>31,8 <em>kg</em></strong><small>Évolution douce</small></div>
                    <div><span>Hydratation</span><strong>{quick.hydration} <em>/ 8 verres</em></strong><small>Aujourd’hui · saisie rapide</small></div>
                  </div>
                  <button className="domain-water" onClick={addWater}><Icon name="plus" size={13} /> 1 verre d’eau</button>
                  <div className="domain-toggle-line">
                    <span><Icon name="heart" size={13} /> Suivi calorique <small>Sans couleur ni verdict</small></span>
                    <button className={'switch' + (quick.caloriesEnabled ? ' on' : '')} onClick={() => updateQuick({ caloriesEnabled: !quick.caloriesEnabled })} aria-pressed={quick.caloriesEnabled} aria-label="Afficher le suivi calorique"><i /></button>
                  </div>
                  {quick.caloriesEnabled && <div className="domain-calorie"><strong>{quick.calories.toLocaleString('fr-FR')} <em>kcal</em></strong><span>Estimation du jour · modifiable</span></div>}
                  <button className="btn btn-soft spec-photo-btn" onClick={() => setMealOpen(true)}>
                    <Icon name="camera" size={16} /><span>Analyser un plat en photo (IA)</span>
                  </button>
                  <p className="spec-foot-note"><Icon name="shield" size={11} /> Estimation indicative · photo supprimée après analyse.</p>
                </>
              )}

              {domainId === 'mental' && (
                <div className="domain-metric-grid two">
                  <div><span>Sommeil</span><strong>{sleepLabel}</strong><small>Qualité {quick.sleepQuality} / 5</small></div>
                  <div><span>Humeur</span><strong>{quick.mood ?? '—'} <em>/ 5</em></strong><small>Saisie rapide du jour</small></div>
                  <div><span>Variabilité cardiaque</span><strong>62 <em>ms</em></strong><small>Récupération correcte</small></div>
                  <div><span>Énergie</span><strong>{quick.energy ?? '—'} <em>/ 5</em></strong><small>Dernier check-in</small></div>
                </div>
              )}

              {domainId === 'organisation' && (
                <div className="domain-task-summary">
                  <div><span>Tâches tenues</span><strong>{tasksDone} <em>/ {quick.tasks.length}</em></strong></div>
                  <div className="domain-task-bar"><i style={{ width: `${(tasksDone / Math.max(1, quick.tasks.length)) * 100}%` }} /></div>
                  <p>Une seule priorité par jour. Le reste peut attendre.</p>
                </div>
              )}
            </div>
          ) : (
            <div className="domain-data-panel" id="domain-panel-data" role="tabpanel" aria-labelledby="domain-tab-data" tabIndex={0}>
              <div className="domain-data-panel-head end">
                <button className="domain-edit" onClick={() => setManual(!manual)}>
                  <Icon name="edit" size={13} /> {manual ? 'Fermer' : 'Modifier'}
                </button>
              </div>

              {manual ? (
                <div className="domain-manual">
                  {manualFields[domainId].map(field => (
                    <label key={field.key}>
                      <span>{field.label}{field.suffix ? <em>{field.suffix}</em> : null}</span>
                      <input
                        value={values[field.key]}
                        inputMode="text"
                        onChange={e => setValues({ ...values, [field.key]: e.target.value })}
                      />
                    </label>
                  ))}
                  <button className="btn btn-primary" onClick={() => { setManual(false); notify('Données mises à jour.') }}>
                    <Icon name="check" size={15} /><span>Enregistrer</span>
                  </button>
                </div>
              ) : (
                <p className="domain-manual-hint">Saisissez ou ajustez à la main ce que vos objets ne mesurent pas. Vos corrections restent visibles.</p>
              )}

              <button className="btn spec-btn-outline domain-checkin" onClick={() => setCheckinOpen(true)}>
                <Icon name="plus" size={14} /><span>Check-in {domain.shortLabel.toLowerCase()}</span>
              </button>
            </div>
          )}
        </section>
      </div>

      <MealSheet open={mealOpen} onClose={() => setMealOpen(false)} onSave={() => {
        updateQuick({ caloriesEnabled: true, meal: { title: 'Bowl lentilles, avocat & œuf mollet', kcal: 520 } })
        advanceGoal('nora')
        notify('Repas ajouté · estimation conservée.')
      }} />
      <CheckinSheet open={checkinOpen} domain={domainId} onClose={() => setCheckinOpen(false)} onSave={() => {
        setCheckinOpen(false)
        advanceGoal(goalCoach.id)
        notify('Check-in enregistré.')
      }} />
      {toast && createPortal(<div className="v1-checkin-toast" role="status"><Icon name="check" size={13} /><span>{toast}</span></div>, document.body)}
    </div>
  )

  return embedded ? body : createPortal(body, document.body)
}
