import { useState } from 'react'
import { Icon } from '../Icon'
import { PROGRAM_INTERLOCUTORS } from './data'

const DEMO_INVITE = 'EVOLIA-2026'

/* ============================================================
   PROGRAMME EVOLIA — accès par invitation et parcours 6 mois
   Interface neutre et sobre, alignée sur le reste de l’app.
   ============================================================ */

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
    <div className="screen spec-onboarding spec-program-neutral">
      <header className="spec-onboarding-top">
        <button className="icon-btn" onClick={onBack} aria-label="Retour"><Icon name="chevron-left" size={19} /></button>
        <span className="prog-badge"><Icon name="shield" size={11} /> PROGRAMME EVOLIA</span>
        <span style={{ width: 40 }} />
      </header>

      <div className="spec-program-page">
        <div className="prog-kicker">ACCÈS PAR INVITATION</div>
        <h1>Votre code d’invitation.</h1>
        <p>Il vous a été remis par l’organisme prescripteur. Il ouvre votre parcours Evolia, sans passer par l’inscription classique.</p>

        <div className="spec-form-card">
          <label className="spec-field">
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
          <button className="btn btn-primary" disabled={!code.trim() || checking} onClick={submit}>
            <span>{checking ? 'Vérification…' : 'Ouvrir mon parcours'}</span>
            {!checking && <Icon name="arrow-right" size={16} />}
          </button>
          <button className="prog-demo" onClick={() => { setCode(DEMO_INVITE); setError(false) }}>
            <Icon name="sparkle" size={13} /><span>Utiliser le code de démonstration</span>
          </button>
        </div>

        <p className="prog-legal spec-program-legal"><Icon name="shield" size={11} /> Accès nominatif · données de santé hébergées en UE.</p>
      </div>
    </div>
  )
}

export function ProgramHome({ onBack, onEnter }: { onBack: () => void; onEnter: () => void }) {
  const [interlocutors, setInterlocutors] = useState(false)

  return (
    <div className="screen spec-onboarding spec-program-neutral">
      <header className="spec-onboarding-top">
        <button className="icon-btn" onClick={onBack} aria-label="Retour"><Icon name="chevron-left" size={19} /></button>
        <span className="prog-badge"><Icon name="shield" size={11} /> PARCOURS 6 MOIS</span>
        <span style={{ width: 40 }} />
      </header>

      <div className="spec-program-page">
        <div className="prog-kicker">BIENVENUE DANS VOTRE PARCOURS</div>
        <h1>Votre parcours Evolia commence ici.</h1>
        <p>Un parcours de réinsertion coordonné, des repères simples et des interlocuteurs qui travaillent ensemble autour de vous.</p>

        <ol className="spec-program-steps">
          <li><span>1</span><p>Un bilan partagé avec votre coach référent.</p></li>
          <li><span>2</span><p>Des séances et un suivi adaptés à votre rythme.</p></li>
          <li><span>3</span><p>Des points réguliers, sans rupture d’accompagnement.</p></li>
        </ol>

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
          <button className="btn btn-primary" onClick={onEnter}><span>Ouvrir mon espace</span><Icon name="arrow-right" size={16} /></button>
          <p className="prog-legal spec-program-legal"><Icon name="shield" size={11} /> Vos notes personnelles restent strictement confidentielles et inaccessibles aux organismes tiers.</p>
        </div>
      </div>
    </div>
  )
}
