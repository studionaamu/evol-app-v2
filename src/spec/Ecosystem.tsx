import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from '../Icon'
import { Avatar, EvaAvatar } from '../bits'
import { useStore } from '../store'
import { DeviceFlow, JitConsent } from './Sources'
import { SPEC_DOMAINS, coachFor, dom, type SpecDomainId } from './data'

type Origin = 'watch' | 'scale' | 'hand'

function SourceBadge({ origin }: { origin: Origin }) {
  const label = origin === 'watch' ? 'Montre' : origin === 'scale' ? 'Balance' : 'Saisie manuelle'
  return (
    <span className={`spec-origin ${origin}`} title={`Origine : ${label}`} aria-label={`Origine : ${label}`}>
      <Icon name={origin} size={11} />
    </span>
  )
}

function SpecRadar({ selected, onSelect }: { selected: SpecDomainId; onSelect: (id: SpecDomainId) => void }) {
  const size = 320
  const cx = size / 2
  const cy = 154
  const radius = 104
  const angles = useMemo(() => [-90, 0, 90, 180], [])
  const point = (index: number, score: number) => {
    const angle = (angles[index] * Math.PI) / 180
    const distance = (radius * score) / 100
    return { x: cx + Math.cos(angle) * distance, y: cy + Math.sin(angle) * distance }
  }
  const polygon = (key: 'acquired' | 'momentum') =>
    SPEC_DOMAINS.map((domain, index) => {
      const p = point(index, domain[key])
      return `${p.x},${p.y}`
    }).join(' ')

  const labelPos = (index: number) => {
    const angle = (angles[index] * Math.PI) / 180
    return { x: cx + Math.cos(angle) * (radius + 31), y: cy + Math.sin(angle) * (radius + 22) }
  }

  return (
    <div className="spec-radar-wrap">
      <svg className="spec-radar" viewBox={`-55 0 ${size + 110} 306`} role="img" aria-label="Radar de vie sur quatre domaines">
        <defs>
          <linearGradient id="specRadarStroke" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FF5B4D" />
            <stop offset="50%" stopColor="#C98AF2" />
            <stop offset="100%" stopColor="#5B6BFF" />
          </linearGradient>
          <linearGradient id="specRadarFill" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FF5B4D" stopOpacity="0.10" />
            <stop offset="50%" stopColor="#C98AF2" stopOpacity="0.10" />
            <stop offset="100%" stopColor="#5B6BFF" stopOpacity="0.10" />
          </linearGradient>
        </defs>
        {[25, 50, 75, 100].map(level => (
          <polygon
            key={level}
            points={SPEC_DOMAINS.map((_, index) => {
              const angle = (angles[index] * Math.PI) / 180
              const distance = (radius * level) / 100
              return `${cx + Math.cos(angle) * distance},${cy + Math.sin(angle) * distance}`
            }).join(' ')}
            className="spec-radar-ring"
          />
        ))}
        {angles.map((_, index) => {
          const end = point(index, 100)
          const domain = SPEC_DOMAINS[index]
          const active = selected === domain.id
          return (
            <g key={domain.id}>
              <line
                x1={cx}
                y1={cy}
                x2={end.x}
                y2={end.y}
                className={'spec-radar-axis' + (active ? ' on' : '')}
              />
              <line
                x1={cx}
                y1={cy}
                x2={end.x}
                y2={end.y}
                className="spec-radar-hit"
                onClick={() => onSelect(domain.id)}
              />
            </g>
          )
        })}
        <polygon points={polygon('momentum')} className="spec-radar-momentum" />
        <polygon points={polygon('acquired')} className="spec-radar-acquired" />
        {SPEC_DOMAINS.map((domain, index) => {
          const p = point(index, domain.acquired)
          return (
            <g key={domain.id}>
              <circle cx={p.x} cy={p.y} r={selected === domain.id ? 5 : 3.4} className={'spec-radar-dot' + (selected === domain.id ? ' on' : '')} onClick={() => onSelect(domain.id)} />
            </g>
          )
        })}
        {SPEC_DOMAINS.map((domain, index) => {
          const p = labelPos(index)
          const anchor = index === 0 ? 'middle' : index === 1 ? 'start' : index === 2 ? 'middle' : 'end'
          const active = selected === domain.id
          return (
            <g key={domain.id} className={'spec-radar-label-group' + (active ? ' on' : '')} onClick={() => onSelect(domain.id)} role="button" aria-label={`Sélectionner ${domain.label}`}>
              <text x={p.x} y={p.y} textAnchor={anchor} className={'spec-radar-label' + (active ? ' on' : '')}>{domain.label}</text>
            </g>
          )
        })}
      </svg>
      <div className="spec-radar-legend">
        <span><i className="acquired" /> Acquis</span>
        <span><i className="momentum" /> Élan</span>
      </div>
    </div>
  )
}

function Hint({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="spec-hint" role="status">
      <span>{children}</span>
      <button onClick={onClose} aria-label="Ignorer"><Icon name="close" size={12} /></button>
    </div>
  )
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
          <SourceBadge origin="hand" />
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

function SelectedPanel({ domain, onToast }: { domain: SpecDomainId; onToast: (text: string) => void }) {
  const coach = coachFor(domain)
  const [feeling, setFeeling] = useState(6)
  const [duration, setDuration] = useState(35)
  const [sessionDone, setSessionDone] = useState(false)
  const [breathingDone, setBreathingDone] = useState(false)
  const [tasks, setTasks] = useState([true, false, false])
  const [calories, setCalories] = useState(false)
  const [caloriesAsked, setCaloriesAsked] = useState(false)
  const [photoAllowed, setPhotoAllowed] = useState(false)
  const [photoAsked, setPhotoAsked] = useState(false)
  const [mealOpen, setMealOpen] = useState(false)
  const [checkinOpen, setCheckinOpen] = useState(false)

  const doneTasks = tasks.filter(Boolean).length

  return (
    <div className="spec-panel-body">
      <div className="spec-panel-coach">
        <span className="spec-panel-avatar"><Avatar hue={coach.hue} initials={coach.initials} photo={coach.photo} size={38} /></span>
        <div><strong>{coach.name}</strong><em>{coach.role}</em></div>
        <span className="spec-panel-domain">{dom(domain).label}</span>
      </div>

      {domain === 'sport' && (
        <>
          <div className="spec-metric-grid">
            <div><span>Séances cette semaine <SourceBadge origin="watch" /></span><strong>2 <em>/ 3</em></strong><small>Dernière : hier · 32 min</small></div>
            <div><span>Charge d’entraînement <SourceBadge origin="hand" /></span><strong>68 <em>/ 100</em></strong><small>Zone modérée</small></div>
            <div><span>Sommeil <SourceBadge origin="watch" /></span><strong>7 h 20</strong><small>Récupération correcte</small></div>
          </div>
          <div className="spec-validate">
            <div><span className="spec-validate-kicker">SÉANCE DU JOUR</span><strong>Séance dos</strong><em>35 min · mobilité & gainage doux</em></div>
            <button className={'spec-done-btn' + (sessionDone ? ' on' : '')} onClick={() => { setSessionDone(!sessionDone); onToast(sessionDone ? 'Séance rouverte.' : 'Séance validée. Votre radar s’ajuste.') }}>
              {sessionDone ? <><Icon name="check" size={14} /> Fait</> : 'Fait'}
            </button>
          </div>
          {sessionDone && (
            <div className="spec-session-detail">
              <label>Durée <input type="number" min="5" max="120" value={duration} onChange={e => setDuration(Number(e.target.value))} /> min</label>
              <label>Ressenti <input type="range" min="1" max="10" value={feeling} onChange={e => setFeeling(Number(e.target.value))} /><b>{feeling}/10</b></label>
            </div>
          )}
        </>
      )}

      {domain === 'nutrition' && (
        <>
          <div className="spec-toggle-line">
            <span><Icon name="heart" size={13} /> Suivi calorique <small>Masquable à tout moment</small></span>
            <button className={'switch' + (calories ? ' on' : '')} onClick={() => {
              if (!calories && !caloriesAsked) { setCaloriesAsked(true); return }
              setCalories(!calories)
            }} aria-pressed={calories}><i /></button>
          </div>
          {calories ? (
            <div className="spec-metric-grid two">
              <div><span>Calories estimées <SourceBadge origin="hand" /></span><strong>1 860 <em>kcal</em></strong><small>Sans objectif ni verdict</small></div>
              <div><span>Poids <SourceBadge origin="scale" /></span><strong>68,4 <em>kg</em></strong><small>Balance · ce matin</small></div>
            </div>
          ) : (
            <div className="spec-metric-grid one">
              <div><span>Poids <SourceBadge origin="scale" /></span><strong>68,4 <em>kg</em></strong><small>Balance connectée · ce matin</small></div>
            </div>
          )}
          <button className="btn btn-soft spec-photo-btn" onClick={() => { if (!photoAllowed) { setPhotoAsked(true); return } setMealOpen(true) }}>
            <Icon name="camera" size={16} /><span>Prendre un plat en photo (Analyse IA)</span>
          </button>
          <p className="spec-foot-note"><Icon name="shield" size={11} /> Estimation indicative · photo supprimée après analyse.</p>
          <JitConsent
            open={photoAsked}
            title="Autoriser l’analyse photo ?"
            text="La photo de votre plat est analysée pour estimer les portions. Elle est supprimée juste après, seules les valeurs estimées sont conservées."
            onAllow={() => { setPhotoAsked(false); setPhotoAllowed(true); setMealOpen(true) }}
            onLater={() => setPhotoAsked(false)}
          />
          <JitConsent
            open={caloriesAsked && !calories}
            title="Activer le suivi calorique ?"
            text="Il reste facultatif, sans couleur ni note. Vous pouvez le masquer ou le désactiver quand vous voulez."
            onAllow={() => { setCaloriesAsked(false); setCalories(true) }}
            onLater={() => setCaloriesAsked(false)}
          />
          <MealSheet open={mealOpen} onClose={() => setMealOpen(false)} onSave={() => { setCalories(true); onToast('Repas ajouté au suivi · estimation conservée.') }} />
        </>
      )}

      {domain === 'mental' && (
        <>
          <div className="spec-metric-grid two">
            <div><span>Humeur <SourceBadge origin="hand" /></span><strong>4 <em>/ 5</em></strong><small>Journée plutôt stable</small></div>
            <div><span>Sommeil <SourceBadge origin="watch" /></span><strong>7 h 20</strong><small>Qualité 4 / 5</small></div>
          </div>
          <div className="spec-validate">
            <div><span className="spec-validate-kicker">RITUEL DU JOUR</span><strong>Pause respiration</strong><em>5 min · cohérence cardiaque</em></div>
            <button className={'spec-done-btn' + (breathingDone ? ' on' : '')} onClick={() => { setBreathingDone(!breathingDone); onToast(breathingDone ? 'Rituel rouvert.' : 'Pause validée.') }}>
              {breathingDone ? <><Icon name="check" size={14} /> Fait</> : 'Fait'}
            </button>
          </div>
        </>
      )}

      {domain === 'organisation' && (
        <>
          <div className="spec-task-head"><span>3 tâches clés <SourceBadge origin="hand" /></span><strong>{doneTasks} / 3</strong></div>
          <div className="spec-task-list">
            {['Préparer le point de demain', 'Bloquer 30 min sans écran', 'Fermer la journée à 18:30'].map((task, index) => (
              <button key={task} className={'spec-task' + (tasks[index] ? ' done' : '')} onClick={() => setTasks(current => current.map((value, i) => i === index ? !value : value))}>
                <span className={'cbox' + (tasks[index] ? ' on' : '')}>{tasks[index] && <Icon name="check" size={11} strokeWidth={2.5} />}</span>
                <span>{task}</span>
              </button>
            ))}
          </div>
          <button className="btn btn-soft sm spec-validate-day" disabled={doneTasks === 0} onClick={() => onToast('Journée marquée comme tenue.')}>
            <Icon name="check" size={14} /><span>Marquer la journée</span>
          </button>
        </>
      )}

      <div className="spec-panel-links">
        <button onClick={() => onToast('Conversation ouverte avec ' + coach.firstName + '.')}><Icon name="chat" size={13} /> Écrire à {coach.firstName}</button>
        <button onClick={() => setCheckinOpen(true)}><Icon name="plus" size={13} /> Check-in {dom(domain).shortLabel.toLowerCase()}</button>
      </div>
      <CheckinSheet open={checkinOpen} domain={domain} onClose={() => setCheckinOpen(false)} onSave={() => { setCheckinOpen(false); onToast('Check-in ' + dom(domain).label.toLowerCase() + ' enregistré.') }} />
    </div>
  )
}

export function EcosystemSpec({ onOpenEva }: { onOpenEva: (prefill?: string) => void }) {
  const { name, simplified, setSimplified } = useStore()
  const [selected, setSelected] = useState<SpecDomainId>('sport')
  const [panelOpen, setPanelOpen] = useState(true)
  const [toast, setToast] = useState<string | null>(null)
  const [quick, setQuick] = useState('')
  const [connected, setConnected] = useState(false)
  const [hints, setHints] = useState<string[]>(() => {
    if (typeof window === 'undefined') return []
    try { return window.localStorage.getItem('evol-spec-hints') === '1' ? [] : ['radar', 'today', 'quick'] } catch { return [] }
  })

  useEffect(() => {
    try { window.localStorage.setItem('evol-spec-hints', '1') } catch { /* stockage indisponible */ }
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 3200)
    return () => window.clearTimeout(timer)
  }, [toast])

  const select = (id: SpecDomainId) => {
    setSelected(id)
    setPanelOpen(true)
  }
  const dismissHint = (id: string) => setHints(current => current.filter(item => item !== id))
  const active = dom(selected)
  const activeCoach = coachFor(selected)

  const todayAction = selected === 'mental'
    ? { title: '5 min de respiration', detail: 'avec Élodie · à faire maintenant', domain: 'mental' as SpecDomainId, icon: 'sparkle' as const }
    : selected === 'nutrition'
      ? { title: 'Noter un repas', detail: 'avec Nora · 2 min · sans jugement', domain: 'nutrition' as SpecDomainId, icon: 'heart' as const }
      : selected === 'organisation'
        ? { title: 'Bloquer 30 min', detail: 'avec Karim · une seule priorité', domain: 'organisation' as SpecDomainId, icon: 'grid' as const }
        : { title: 'Séance dos', detail: 'avec Marc · 35 min · mobilité douce', domain: 'sport' as SpecDomainId, icon: 'activity' as const }

  return (
    <>
      <div className={'tab-page spec-ecosystem' + (simplified ? ' simplified' : '')} data-zone="ecosystem">
        <header className="page-head spec-ecosystem-head">
          <div>
            <div className="date-line">{new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).toUpperCase()}</div>
            <h1 className="hub-greeting">Bonjour, <span className="hello-name">{name}</span></h1>
            <p>Un espace pour avancer, sans surcharge.</p>
          </div>
          <button className="spec-simplified-chip" onClick={() => setSimplified(!simplified)} aria-pressed={simplified}>
            <Icon name={simplified ? 'check' : 'gear'} size={13} /> {simplified ? 'Apaisé' : 'Simplifié'}
          </button>
        </header>

        <div className="spec-active-coaches" aria-label="Vos coachs actifs">
          {SPEC_DOMAINS.map(domain => {
            const coach = coachFor(domain.id)
            const on = selected === domain.id
            return (
              <button key={domain.id} className={'spec-coach' + (on ? ' on' : '')} onClick={() => select(domain.id)} aria-pressed={on}>
                <span className="spec-coach-photo"><Avatar hue={coach.hue} initials={coach.initials} photo={coach.photo} size={52} ring={on} /></span>
                <strong>{coach.firstName}</strong>
                <em>{domain.shortLabel}</em>
              </button>
            )
          })}
        </div>

        <section className="card spec-radar-card">
          <div className="row between" style={{ marginTop: 0, marginBottom: 0 }}>
            <div>
              <div className="card-kicker"><Icon name="activity" size={13} /> RADAR DE VIE</div>
              <h2>Votre équilibre, aujourd’hui.</h2>
            </div>
            <span className="spec-radar-count">4 domaines</span>
          </div>
          <SpecRadar selected={selected} onSelect={select} />
          <p className="spec-radar-caption">Cliquez sur un axe ou un coach pour ouvrir son suivi.</p>
          {hints.includes('radar') && <Hint onClose={() => dismissHint('radar')}>Voici votre radar. Il évolue avec vous.</Hint>}
        </section>

        <section className="card spec-panel-card">
          <button className="spec-panel-toggle" onClick={() => setPanelOpen(!panelOpen)} aria-expanded={panelOpen}>
            <span className="spec-panel-avatar"><Avatar hue={activeCoach.hue} initials={activeCoach.initials} photo={activeCoach.photo} size={40} ring /></span>
            <span><strong>{activeCoach.name}</strong><em>{activeCoach.role} · {active.shortLabel}</em></span>
            <span className="spec-panel-chev"><Icon name="chevron-right" size={15} /></span>
          </button>
          {panelOpen && <SelectedPanel domain={selected} onToast={setToast} />}
        </section>

        <section className={'card spec-today-card' + (simplified ? ' compact' : '')}>
          <div className="spec-today-head">
            <div>
              <div className="card-kicker"><Icon name="sun" size={13} /> AUJOURD’HUI</div>
              <h2>Une seule chose à faire.</h2>
            </div>
            <span className="tag mini">J0</span>
          </div>
          <div className="spec-today-action">
            <span className="spec-today-ico"><Icon name={todayAction.icon} size={20} /></span>
            <div><strong>{todayAction.title}</strong><em>{todayAction.detail}</em></div>
            <button className="spec-start-btn" onClick={() => { select(todayAction.domain); setToast('Action prête dans le panneau de votre coach.') }}>Commencer</button>
          </div>
          {hints.includes('today') && <Hint onClose={() => dismissHint('today')}>Une action suggérée dès aujourd’hui, jamais une obligation.</Hint>}
        </section>

        {!simplified && (
          <section className="card spec-eva-card">
            <span className="spec-eva-orb"><EvaAvatar size={42} /></span>
            <div>
              <div className="card-kicker">EVA · VOTRE COACH D’ORIENTATION</div>
              <h2>Trouver mon coach.</h2>
              <p>Dites-moi ce qui vous pèse ou ce que vous voulez changer. Je vous oriente vers le bon accompagnement.</p>
            </div>
            <button className="btn btn-primary sm" onClick={() => onOpenEva('Trouve-moi le coach le plus adapté à ce que je vis en ce moment.')}><span>Trouver mon coach</span><Icon name="arrow-right" size={14} /></button>
          </section>
        )}

        <div className="spec-quick">
          <div className="spec-quick-head"><span><Icon name="plus" size={13} /> Saisie rapide</span><SourceBadge origin="hand" /></div>
          <div className="spec-quick-row">
            <input value={quick} onChange={e => setQuick(e.target.value)} placeholder="Ex. 7 h de sommeil, 20 min de marche…" onKeyDown={e => { if (e.key === 'Enter' && quick.trim()) { setQuick(''); setToast('Donnée ajoutée à votre suivi.') } }} />
            <button className="btn btn-primary sm" disabled={!quick.trim()} onClick={() => { setQuick(''); setToast('Donnée ajoutée à votre suivi.') }}>Ajouter</button>
          </div>
          {hints.includes('quick') && <Hint onClose={() => dismissHint('quick')}>Tout ajout reste simple. Vous pouvez saisir à la main ce qui n’est pas connecté.</Hint>}
        </div>

        {!simplified && (
          <button className="spec-sources-link" onClick={() => setConnected(true)}>
            <span><Icon name="watch" size={15} /><strong>Connecter mes objets</strong><em>Montre, balance, sommeil. Vous gardez le contrôle.</em></span>
            <Icon name="chevron-right" size={14} />
          </button>
        )}
      </div>

      <DeviceFlow open={connected} onClose={() => setConnected(false)} onConnected={() => setToast('Source connectée. Votre radar se met à jour.')} />
      {toast && createPortal(<div className="v1-checkin-toast" role="status"><Icon name="check" size={13} /><span>{toast}</span></div>, document.body)}
    </>
  )
}
