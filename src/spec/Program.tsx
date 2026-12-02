import { useState } from 'react'
import { Icon } from '../Icon'
import {
  PROGRAM_INTERLOCUTORS, PROGRAM_TIMELINE, PROGRAM_TIMELINE_12, SPEC_EVOLIA_REFERENT,
} from './data'
import { messages } from '../content/messages'

const DEMO_CODES: Record<string, 6 | 12> = {
  'EVOLIA-6': 6,
  'EVOLIA-12': 12,
  'EVOLIA-2026': 6,
}

const BILAN_SLOTS = [
  'Jeudi 10 décembre · 10:00',
  'Vendredi 11 décembre · 14:30',
  'Lundi 14 décembre · 09:00',
]

/* ============================================================
   PROGRAMME EVOLIA — accès par invitation et parcours 6 / 12 mois
   Interface neutre et sobre, alignée sur le reste de l’app.
   ============================================================ */

export function ProgramCode({ onBack, onAccess }: {
  onBack: () => void
  onAccess: (months: 6 | 12) => void
}) {
  const [code, setCode] = useState('')
  const [error, setError] = useState(false)
  const [checking, setChecking] = useState(false)

  const submit = () => {
    if (!code.trim()) return
    setChecking(true)
    window.setTimeout(() => {
      setChecking(false)
      const months = DEMO_CODES[code.trim().toUpperCase()]
      if (months) onAccess(months)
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
        <div className="prog-kicker">{messages.program.accessKicker}</div>
        <h1>{messages.program.accessTitle}</h1>
        <p>Il vous a été remis par l’organisme prescripteur. Il ouvre votre parcours Evolia, sans passer par l’inscription classique.</p>

        <div className="spec-form-card">
          <label className="spec-field">
            <span>{messages.program.codeLabel}</span>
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
            <span>{checking ? 'Vérification…' : messages.program.open}</span>
            {!checking && <Icon name="arrow-right" size={16} />}
          </button>
          <div className="prog-demo-row">
            <button className="prog-demo" onClick={() => { setCode('EVOLIA-6'); setError(false) }}>
              <Icon name="sparkle" size={13} /><span>Démo 6 mois</span>
            </button>
            <button className="prog-demo" onClick={() => { setCode('EVOLIA-12'); setError(false) }}>
              <Icon name="sparkle" size={13} /><span>Démo 12 mois</span>
            </button>
          </div>
          <p className="prog-demo-note">Codes de démonstration : EVOLIA-6 ou EVOLIA-12.</p>
        </div>

        <p className="prog-legal spec-program-legal"><Icon name="shield" size={11} /> Accès nominatif · données de santé hébergées en UE.</p>
      </div>
    </div>
  )
}

/* Page Parcours accessible depuis la navigation de l’espace EVOLIA. */
export function ParcoursPage({ months = 6 }: { months?: 6 | 12 }) {
  const [interlocutors, setInterlocutors] = useState(false)
  const timeline = months === 12 ? PROGRAM_TIMELINE_12 : PROGRAM_TIMELINE
  const referent = SPEC_EVOLIA_REFERENT

  return (
    <div className="tab-page parcours-page">
      <header className="home-head">
        <div>
          <div className="kicker">PROGRAMME EVOLIA</div>
          <p className="home-hello">{messages.program.months(months)}</p>
          <span className="home-date">Un accompagnement coordonné, sans rupture.</span>
        </div>
        <span className="prog-badge"><Icon name="shield" size={11} /> {months} MOIS</span>
      </header>

      <section className="card parcours-overview">
        <div className="card-kicker"><Icon name="users" size={13} /> VOTRE ÉQUIPE</div>
        <h2>Des interlocuteurs qui travaillent ensemble autour de vous.</h2>
        <p>{referent.name}, votre référente de parcours, coordonne les séances, les points de suivi et les échanges avec les partenaires. Vous gardez la main sur ce qui est partagé.</p>
      </section>

      <section className="card parcours-journey-card">
        <div className="program-journey-head">
          <span className="prog-kicker">VOTRE FRISE</span>
          <span>{months} mois d’accompagnement</span>
        </div>
        <div className="program-journey-list">
          {timeline.map((item, index) => (
            <div className="program-journey-item" key={item.month + item.title}>
              <span className="program-journey-dot">{index + 1}</span>
              <div>
                <em>{item.month}</em>
                <strong>{item.title}</strong>
                <p>{item.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <button className="spec-interlocutors-toggle" onClick={() => setInterlocutors(value => !value)} aria-expanded={interlocutors}>
        <span><Icon name="users" size={16} /><strong>{messages.program.interlocutors}</strong></span>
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
    </div>
  )
}

export function ProgramHome({ onBack, onEnter, months = 6 }: {
  onBack: () => void
  onEnter: () => void
  months?: 6 | 12
}) {
  const [interlocutors, setInterlocutors] = useState(false)
  const [slotOpen, setSlotOpen] = useState(false)
  const [slot, setSlot] = useState(BILAN_SLOTS[0])
  const referent = SPEC_EVOLIA_REFERENT
  const timeline = months === 12 ? PROGRAM_TIMELINE_12 : PROGRAM_TIMELINE

  return (
    <div className="screen spec-onboarding spec-program-neutral">
      <header className="spec-onboarding-top">
        <button className="icon-btn" onClick={onBack} aria-label="Retour"><Icon name="chevron-left" size={19} /></button>
        <span className="prog-badge"><Icon name="shield" size={11} /> {messages.program.months(months)}</span>
        <span style={{ width: 40 }} />
      </header>

      <div className="spec-program-page">
        <div className="prog-kicker">{messages.program.welcome}</div>
        <h1>{messages.program.welcomeTitle}</h1>
        <p>Un parcours de réinsertion coordonné, des repères simples et des interlocuteurs qui travaillent ensemble autour de vous.</p>

        <ol className="spec-program-steps">
          <li><span>1</span><p>Un bilan partagé avec votre coach référent.</p></li>
          <li><span>2</span><p>Des séances et un suivi adaptés à votre rythme.</p></li>
          <li><span>3</span><p>Des points réguliers, sans rupture d’accompagnement.</p></li>
        </ol>

        <section className="program-bilan" aria-label="Premier bilan planifié">
          <div className="program-bilan-top">
            <span className="prog-badge"><Icon name="calendar" size={11} /> {messages.program.firstBilan}</span>
            <span className="program-bilan-ref">{referent.firstName}</span>
          </div>
          <h2>Votre bilan initial est pré-programmé avec {referent.firstName}, votre référent EVOLIA.</h2>
          <div className="program-bilan-slot">
            <span className="program-bilan-ico"><Icon name="video" size={16} /></span>
            <div>
              <strong>{slot}</strong>
              <span>45 min · visio sécurisée · premier point de parcours</span>
            </div>
          </div>
          <button className="program-slot-link" onClick={() => setSlotOpen(open => !open)}>
            Demander un autre créneau
            <Icon name="chevron-right" size={12} />
          </button>
          {slotOpen && (
            <div className="spec-slot-list">
              {BILAN_SLOTS.map(item => (
                <button key={item} className="spec-slot" onClick={() => { setSlot(item); setSlotOpen(false) }}>
                  <Icon name="calendar" size={13} /><span>{item}</span>
                  {slot === item && <Icon name="check" size={13} />}
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="program-journey" aria-label={`Frise du parcours ${months} mois`}>
          <div className="program-journey-head">
            <span className="prog-kicker">VOTRE FRISE</span>
            <span>{months} mois d’accompagnement</span>
          </div>
          <div className="program-journey-list">
            {timeline.map((item, index) => (
              <div className="program-journey-item" key={item.month + item.title}>
                <span className="program-journey-dot">{index + 1}</span>
                <div>
                  <em>{item.month}</em>
                  <strong>{item.title}</strong>
                  <p>{item.text}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <button className="spec-interlocutors-toggle" onClick={() => setInterlocutors(!interlocutors)} aria-expanded={interlocutors}>
          <span><Icon name="users" size={16} /><strong>{messages.program.interlocutors}</strong></span>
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
          <button className="btn btn-primary" onClick={onEnter}><span>{messages.program.enter}</span><Icon name="arrow-right" size={16} /></button>
          <p className="prog-legal spec-program-legal"><Icon name="shield" size={11} /> Vos notes personnelles restent strictement confidentielles et inaccessibles aux organismes tiers.</p>
        </div>
      </div>
    </div>
  )
}
