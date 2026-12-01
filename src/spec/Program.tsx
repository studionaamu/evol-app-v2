import { useState } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from '../Icon'
import { PROGRAM_INTERLOCUTORS, PROGRAM_TIMELINE, PROGRAM_TIMELINE_12 } from './data'

const DEMO_INVITE = 'EVOLIA-2026'

export function ProgramCode({ onBack, onAccess }: { onBack: () => void; onAccess: () => void }) {
  const [code, setCode] = useState('')
  const [error, setError] = useState(false)
  const [checking, setChecking] = useState(false)

  const submit = () => {
    if (!code.trim()) return
    setChecking(true)
    window.setTimeout(() => {
      setChecking(false)
      if (code.trim().toUpperCase() === DEMO_INVITE) onAccess()
      else setError(true)
    }, 650)
  }

  return (
    <div className="screen auth program spec-program">
      <div className="auth-art" aria-hidden><div className="aurora" /></div>
      <div className="prog-wrap">
        <header className="prog-top">
          <button className="icon-btn prog-back" onClick={onBack} aria-label="Retour"><Icon name="chevron-left" size={19} /></button>
          <span className="prog-badge"><Icon name="shield" size={11} /> PROGRAMME EVOLIA</span>
          <span style={{ width: 40 }} />
        </header>

        <div className="prog-head">
          <div className="prog-kicker">ACCÈS PAR INVITATION</div>
          <h1>Votre code<br />d’invitation.</h1>
          <p>Il vous a été remis par l’organisme prescripteur. Il ouvre votre parcours Evolia, sans passer par l’inscription classique.</p>
        </div>

        <div className="prog-form">
          <label className="prog-field">
            <span>Code d’invitation</span>
            <input
              className="prog-code"
              autoFocus
              autoCapitalize="characters"
              spellCheck={false}
              placeholder="EVOLIA-0000"
              value={code}
              onChange={e => { setCode(e.target.value.toUpperCase()); setError(false) }}
              onKeyDown={e => e.key === 'Enter' && submit()}
            />
            <em className={'prog-hint' + (error ? ' bad' : '')}>
              {error ? 'Ce code n’est pas reconnu. Vérifiez auprès de votre référent.' : 'Format fourni par votre organisme prescripteur'}
            </em>
          </label>
          <button className="btn btn-glass solid" disabled={!code.trim() || checking} onClick={submit}>
            <span>{checking ? 'Vérification…' : 'Ouvrir mon parcours'}</span>
            {!checking && <Icon name="arrow-right" size={16} />}
          </button>
          <button className="prog-demo" onClick={() => { setCode(DEMO_INVITE); setError(false) }}>
            <Icon name="sparkle" size={13} /><span>Utiliser le code de démonstration</span>
          </button>
        </div>

        <div className="prog-cta">
          <p className="prog-legal"><Icon name="shield" size={11} /> Accès nominatif · données de santé hébergées en UE.</p>
        </div>
      </div>
    </div>
  )
}

export function ProgramHome({ onBack, onEnter }: { onBack: () => void; onEnter: () => void }) {
  const [interlocutors, setInterlocutors] = useState(false)
  const [call, setCall] = useState(false)
  const [booked, setBooked] = useState(false)
  const [duration, setDuration] = useState<6 | 12>(6)
  const timeline = duration === 6 ? PROGRAM_TIMELINE : PROGRAM_TIMELINE_12

  return (
    <div className="screen auth program spec-program spec-program-home">
      <div className="auth-art" aria-hidden><div className="aurora" /></div>
      <div className="prog-wrap">
        <header className="prog-top">
          <button className="icon-btn prog-back" onClick={onBack} aria-label="Retour"><Icon name="chevron-left" size={19} /></button>
          <span className="prog-badge"><Icon name="shield" size={11} /> PARCOURS {duration === 6 ? '6 MOIS' : '1 AN'}</span>
          <span style={{ width: 40 }} />
        </header>

        <div className="spec-program-intro">
          <div className="prog-kicker">BIENVENUE DANS VOTRE PARCOURS</div>
          <h1>Votre parcours<br />Evolia commence ici.</h1>
          <p>Un parcours de réinsertion coordonné, des repères simples et des interlocuteurs qui travaillent ensemble autour de vous.</p>
          <div className="spec-program-protocol">
            <span><i>1</i> Un bilan partagé avec votre coach référent.</span>
            <span><i>2</i> Des séances et un suivi adaptés à votre rythme.</span>
            <span><i>3</i> Des points réguliers, sans rupture d’accompagnement.</span>
          </div>
          <button className="btn btn-glass solid spec-program-call" onClick={() => { setCall(true); setBooked(false) }}>
            <Icon name="phone" size={16} /><span>Réserver un appel</span>
          </button>
          {booked && <div className="spec-program-booked"><Icon name="check" size={14} /> Appel réservé · un référent vous confirme le créneau.</div>}
        </div>

        <section className="spec-program-timeline">
          <div className="prog-kicker">LE PROTOCOLE</div>
          <div className="spec-duration-toggle" role="group" aria-label="Durée du parcours">
            <button className={duration === 6 ? 'on' : ''} onClick={() => setDuration(6)} aria-pressed={duration === 6}>6 mois</button>
            <button className={duration === 12 ? 'on' : ''} onClick={() => setDuration(12)} aria-pressed={duration === 12}>1 an</button>
          </div>
          <div className="spec-timeline">
            {timeline.map((item, index) => (
              <div className={'spec-timeline-item' + (index === 0 ? ' on' : '')} key={item.month}>
                <span className="spec-timeline-dot">{index === 0 ? <Icon name="check" size={11} /> : index + 1}</span>
                <div><em>{item.month}</em><strong>{item.title}</strong><p>{item.text}</p></div>
              </div>
            ))}
          </div>
        </section>

        <button className="spec-interlocutors-toggle" onClick={() => setInterlocutors(!interlocutors)} aria-expanded={interlocutors}>
          <span><Icon name="users" size={16} /><strong>Mes interlocuteurs et ce qu’ils voient</strong></span>
          <Icon name="chevron-right" size={15} />
        </button>
        {interlocutors && (
          <div className="spec-interlocutors">
            {PROGRAM_INTERLOCUTORS.map(item => (
              <div key={item.role}>
                <span><strong>{item.role}</strong><em>{item.name}</em></span>
                <p>{item.sees}</p>
                <small><Icon name="lock" size={10} /> {item.scope}</small>
              </div>
            ))}
          </div>
        )}

        <div className="spec-program-footer">
          <button className="btn btn-glass" onClick={onEnter}><span>Ouvrir mon espace</span><Icon name="arrow-right" size={16} /></button>
          <p className="prog-legal"><Icon name="shield" size={11} /> Cloisonnement strict : employeur, mutuelle et Assurance Maladie ne voient jamais vos notes.</p>
        </div>
      </div>

      {call && createPortal((
        <div className="spec-sheet-backdrop" onClick={() => setCall(false)}>
          <div className="spec-sheet" onClick={e => e.stopPropagation()}>
            <div className="spec-sheet-handle" />
            <div className="kicker">PREMIER ÉCHANGE</div>
            <h2>Réserver un appel</h2>
            <p>15 minutes avec le référent de votre parcours, pour poser votre situation et vérifier que le protocole vous convient.</p>
            <div className="spec-slot-list">
              {['Demain · 10:00', 'Demain · 14:30', 'Jeudi · 09:00'].map(slot => (
                <button key={slot} className="spec-slot" onClick={() => { setBooked(true); setCall(false) }}>
                  <Icon name="calendar" size={15} /><span>{slot}</span><Icon name="chevron-right" size={14} />
                </button>
              ))}
            </div>
            <button className="spec-skip" onClick={() => setCall(false)}>Plus tard</button>
          </div>
        </div>
      ), document.body)}
    </div>
  )
}
