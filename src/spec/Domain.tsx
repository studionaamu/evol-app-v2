import { useState } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from '../Icon'
import { Avatar } from '../bits'
import {
  SPEC_EXTRA_COACHES, SPEC_NEXT_SESSIONS, coachFor, dom,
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

export function DomainPage({ domainId, followedIds, onBack, onContact, onToggleFollow }: {
  domainId: SpecDomainId
  followedIds: string[]
  onBack: () => void
  onContact: (coachId: string) => void
  onToggleFollow: (coachId: string) => void
}) {
  const domain = dom(domainId)
  const extras = SPEC_EXTRA_COACHES.filter(coach => coach.domainId === domainId)
  const coaches: { coach: SpecCoach; secondary: boolean }[] = [
    { coach: coachFor(domainId), secondary: false },
    ...extras.map(coach => ({ coach, secondary: true })),
  ]

  const [manual, setManual] = useState(false)
  const [calories, setCalories] = useState(false)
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
    <div className="spec-domain-page">
      <header className="domain-top">
        <button className="icon-btn" onClick={onBack} aria-label="Retour"><Icon name="chevron-left" size={20} /></button>
        <div>
          <span className="domain-kicker">DOMAINE</span>
          <h1>{domain.label}</h1>
        </div>
        <span className="domain-top-ico"><Icon name={domainIcon(domainId)} size={18} /></span>
      </header>

      <div className="domain-body">
        <section className="domain-section">
          <div className="domain-section-head">
            <h2>{coaches.length > 1 ? 'Vos coachs' : 'Votre coach'}</h2>
            <span>{domain.shortLabel}</span>
          </div>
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
        </section>

        <section className="domain-section">
          <div className="domain-section-head">
            <h2>Objets connectés</h2>
            <span className={'domain-badge' + (domainId === 'organisation' ? '' : ' connected')}>
              <i /> {domainId === 'organisation' ? 'Manuel' : 'Connecté'}
            </span>
          </div>

          <article className="domain-device">
            <span className="domain-device-ico"><Icon name={domainId === 'nutrition' ? 'scale' : domainId === 'organisation' ? 'hand' : 'watch'} size={20} /></span>
            <div>
              <strong>{FORMATS[domainId].label}</strong>
              <em>{FORMATS[domainId].note}</em>
            </div>
            <span className="domain-device-state">{domainId === 'organisation' ? 'Manuel' : 'Synchronisé'}</span>
          </article>

          {domainId === 'sport' && (
            <div className="domain-metric-grid">
              <div><span>Pas aujourd’hui</span><strong>8 420</strong><small>Objectif libre</small></div>
              <div><span>Séances synchronisées</span><strong>2 <em>/ 3</em></strong><small>Cette semaine</small></div>
              <div><span>Fréquence cardiaque</span><strong>58 <em>bpm</em></strong><small>Au repos</small></div>
            </div>
          )}

          {domainId === 'nutrition' && (
            <>
              <div className="domain-metric-grid two">
                <div><span>Poids</span><strong>68,4 <em>kg</em></strong><small>Ce matin · balance</small></div>
                <div><span>Masse grasse</span><strong>21 <em>%</em></strong><small>Composition corporelle</small></div>
                <div><span>Masse musculaire</span><strong>31,8 <em>kg</em></strong><small>Évolution douce</small></div>
                <div><span>Hydratation</span><strong>55 <em>%</em></strong><small>Donnée balance</small></div>
              </div>
              <div className="domain-toggle-line">
                <span><Icon name="heart" size={13} /> Suivi calorique <small>Sans couleur ni verdict</small></span>
                <button className={'switch' + (calories ? ' on' : '')} onClick={() => setCalories(!calories)} aria-pressed={calories} aria-label="Afficher le suivi calorique"><i /></button>
              </div>
              {calories && <div className="domain-calorie"><strong>1 860 <em>kcal</em></strong><span>Estimation du jour · modifiable</span></div>}
              <button className="btn btn-soft spec-photo-btn" onClick={() => setMealOpen(true)}>
                <Icon name="camera" size={16} /><span>Analyser un plat en photo (IA)</span>
              </button>
              <p className="spec-foot-note"><Icon name="shield" size={11} /> Estimation indicative · photo supprimée après analyse.</p>
            </>
          )}

          {domainId === 'mental' && (
            <div className="domain-metric-grid two">
              <div><span>Sommeil</span><strong>7 h 20</strong><small>Qualité 4 / 5</small></div>
              <div><span>Humeur</span><strong>4 <em>/ 5</em></strong><small>Journée stable</small></div>
              <div><span>Variabilité cardiaque</span><strong>62 <em>ms</em></strong><small>Récupération correcte</small></div>
              <div><span>Énergie</span><strong>3 <em>/ 5</em></strong><small>Dernier check-in</small></div>
            </div>
          )}

          {domainId === 'organisation' && (
            <div className="domain-task-summary">
              <div><span>Tâches tenues</span><strong>2 <em>/ 3</em></strong></div>
              <div className="domain-task-bar"><i style={{ width: '66%' }} /></div>
              <p>Une seule priorité par jour. Le reste peut attendre.</p>
            </div>
          )}
        </section>

        <section className="domain-section">
          <div className="domain-section-head">
            <h2>Mes données</h2>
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
        </section>
      </div>

      <MealSheet open={mealOpen} onClose={() => setMealOpen(false)} onSave={() => { setCalories(true); notify('Repas ajouté · estimation conservée.') }} />
      <CheckinSheet open={checkinOpen} domain={domainId} onClose={() => setCheckinOpen(false)} onSave={() => { setCheckinOpen(false); notify('Check-in enregistré.') }} />
      {toast && createPortal(<div className="v1-checkin-toast" role="status"><Icon name="check" size={13} /><span>{toast}</span></div>, document.body)}
    </div>
  )

  return createPortal(body, document.body)
}
