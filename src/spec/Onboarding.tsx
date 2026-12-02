import { useState } from 'react'
import { Icon, AppleIcon, GoogleIcon } from '../Icon'
import logoUrl from '../assets/evol-logo.png'
import { ThemeToggle } from '../bits'
import { useStore, type SourceChoice } from '../store'
import { SPEC_DOMAINS, type SpecDomainId } from './data'
import { LegalSheet } from './Legal'
import { strings, type LegalDocId } from '../content/strings'

/* ============================================================
   CONNEXION — logo centré, tagline signature, 3 SSO,
   une mention légale lisible et deux liens secondaires.
   ============================================================ */

const domainIcon = (id: SpecDomainId) =>
  id === 'sport' ? 'activity' : id === 'nutrition' ? 'heart' : id === 'mental' ? 'sparkle' : 'grid'

export function WelcomeScreen({ onAccount, onCoach, onProgramme }: {
  onAccount: (email?: string) => void
  onCoach: () => void
  onProgramme: () => void
}) {
  const { theme, setTheme } = useStore()
  const [mailOpen, setMailOpen] = useState(false)
  const [email, setEmail] = useState('')
  const [legalDoc, setLegalDoc] = useState<LegalDocId | null>(null)
  const emailValid = /.+@.+\..+/.test(email.trim())

  return (
    <div className="screen spec-login">
      <div className="login-theme">
        <ThemeToggle theme={theme} onChange={setTheme} />
      </div>

      <div className="login-brand">
        <div className="login-logo" aria-label="Evol">
          <img src={logoUrl} alt="EVOL" />
        </div>
        <p className="login-tagline">{strings.login.tagline}</p>
      </div>

      <div className="login-actions">
        <button className="login-sso" onClick={() => onAccount()}>
          <AppleIcon size={19} /><span>{strings.login.apple}</span>
        </button>
        <button className="login-sso" onClick={() => onAccount()}>
          <GoogleIcon size={18} /><span>{strings.login.google}</span>
        </button>
        <button
          className="login-sso primary"
          onClick={() => setMailOpen(value => !value)}
          aria-expanded={mailOpen}
          aria-controls="login-mail"
        >
          <Icon name="send" size={17} /><span>{strings.login.email}</span>
        </button>

        {mailOpen && (
          <div className="login-mail" id="login-mail">
            <div className="login-mail-field">
              <input
                className="login-mail-input"
                type="email"
                inputMode="email"
                autoComplete="email"
                autoFocus
                aria-label={strings.login.emailPlaceholder}
                placeholder={strings.login.emailPlaceholder}
                value={email}
                onChange={event => setEmail(event.target.value)}
                onKeyDown={event => { if (event.key === 'Enter' && emailValid) onAccount(email.trim()) }}
              />
              <button
                className="login-mail-go"
                disabled={!emailValid}
                onClick={() => onAccount(email.trim())}
                aria-label={strings.login.emailContinue}
              >
                <Icon name="arrow-right" size={16} />
              </button>
            </div>
          </div>
        )}

        <p className="login-legal">
          {strings.login.legalPrefix}{' '}
          <button type="button" className="login-legal-link" onClick={() => setLegalDoc('terms')}>
            {strings.login.terms}
          </button>{' '}
          {strings.login.legalJoin}{' '}
          <button type="button" className="login-legal-link" onClick={() => setLegalDoc('privacy')}>
            {strings.login.privacy}
          </button>.
        </p>
      </div>

      <div className="login-links">
        <button type="button" onClick={onCoach}>{strings.login.coach}</button>
        <button type="button" onClick={onProgramme}>{strings.login.program}</button>
      </div>

      <LegalSheet open={legalDoc !== null} doc={legalDoc ?? 'terms'} onClose={() => setLegalDoc(null)} />
    </div>
  )
}

/* ============================================================
   ONBOARDING COACHÉ — 4 écrans, progression fine
   ============================================================ */

export function OnboardingProgress({ step, total = 4 }: { step: number; total?: number }) {
  return (
    <div
      className="spec-progress"
      role="progressbar"
      aria-valuemin={1}
      aria-valuemax={total}
      aria-valuenow={step}
      aria-label={strings.onboarding.step(step, total)}
    >
      <span style={{ width: `${(step / total) * 100}%` }} />
    </div>
  )
}

export function GoalsScreen({ onBack, onNext }: { onBack: () => void; onNext: () => void }) {
  const { goals, setGoals, objectives, setObjectives } = useStore()

  const toggleDomain = (id: SpecDomainId) => {
    if (goals.includes(id)) {
      setGoals(goals.filter(goal => goal !== id))
      const next = { ...objectives }
      delete next[id]
      setObjectives(next)
      return
    }
    if (goals.length >= 3) return
    setGoals([...goals, id])
  }

  const valid = goals.length >= 1 && goals.length <= 3 && goals.every(id => Boolean(objectives[id]))
  const cta = goals.length === 0
    ? strings.onboarding.goals.ctaEmpty
    : !valid
      ? strings.onboarding.goals.ctaObjective
      : strings.onboarding.goals.cta

  return (
    <div className="screen spec-onboarding">
      <OnboardingProgress step={2} />
      <header className="spec-onboarding-top">
        <button className="icon-btn" onClick={onBack} aria-label={strings.common.back}>
          <Icon name="chevron-left" size={19} />
        </button>
        <span>{strings.onboarding.step(2, 4)}</span>
      </header>
      <div className="spec-onboarding-body spec-onboarding-editorial">
        <div className="kicker">{strings.onboarding.goals.kicker}</div>
        <h1>{strings.onboarding.goals.title}</h1>
        <p>{strings.onboarding.goals.intro}</p>

        <div className="spec-domain-list">
          {SPEC_DOMAINS.map(domain => {
            const on = goals.includes(domain.id)
            const atLimit = !on && goals.length >= 3
            return (
              <article className={'spec-domain-card' + (on ? ' on' : '')} key={domain.id}>
                <button
                  className="spec-domain-head"
                  onClick={() => toggleDomain(domain.id)}
                  aria-pressed={on}
                  aria-disabled={atLimit}
                >
                  <span className="spec-domain-ico"><Icon name={domainIcon(domain.id)} size={18} /></span>
                  <span className="spec-domain-copy">
                    <strong>{domain.label}</strong>
                    <em>{strings.onboarding.goals.descriptions[domain.id]}</em>
                  </span>
                  <span className={'cbox' + (on ? ' on' : '')}>
                    {on && <Icon name="check" size={12} strokeWidth={2.5} />}
                  </span>
                </button>
                {on && (
                  <div className="spec-objectives">
                    <span>{strings.onboarding.goals.objectiveLabel}</span>
                    <div>
                      {domain.objectives.map(objective => (
                        <button
                          key={objective}
                          className={'spec-objective' + (objectives[domain.id] === objective ? ' on' : '')}
                          onClick={() => setObjectives({ ...objectives, [domain.id]: objective })}
                          aria-pressed={objectives[domain.id] === objective}
                        >
                          {objective}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </article>
            )
          })}
        </div>
      </div>
      <footer className="spec-onboarding-cta">
        <button className="btn btn-primary" disabled={!valid} onClick={onNext}>
          <span>{cta}</span>
          {valid && <Icon name="arrow-right" size={17} />}
        </button>
        <span className="spec-step-note" aria-live="polite">{strings.onboarding.goals.count(goals.length)}</span>
      </footer>
    </div>
  )
}

export function ObjectsScreen({ onBack, onDone }: { onBack: () => void; onDone: () => void }) {
  const { goals, sourceChoices, setSourceChoices } = useStore()
  const selected = SPEC_DOMAINS.filter(domain => goals.includes(domain.id))

  const choose = (id: SpecDomainId, choice: SourceChoice) => {
    setSourceChoices({ ...sourceChoices, [id]: choice })
  }

  const continueStep = () => {
    const next = { ...sourceChoices }
    for (const domain of selected) {
      if (!next[domain.id]) next[domain.id] = 'manual'
    }
    setSourceChoices(next)
    onDone()
  }

  return (
    <div className="screen spec-onboarding">
      <OnboardingProgress step={3} />
      <header className="spec-onboarding-top">
        <button className="icon-btn" onClick={onBack} aria-label={strings.common.back}>
          <Icon name="chevron-left" size={19} />
        </button>
        <span>{strings.onboarding.step(3, 4)}</span>
      </header>
      <div className="spec-onboarding-body spec-onboarding-editorial">
        <div className="kicker">{strings.onboarding.sources.kicker}</div>
        <h1>{strings.onboarding.sources.title}</h1>
        <p>{strings.onboarding.sources.intro}</p>

        <div className="spec-source-list">
          {selected.map(domain => {
            const choice = (sourceChoices[domain.id] ?? 'manual') as SourceChoice
            return (
              <article className="spec-source-card" key={domain.id}>
                <div className="spec-source-head">
                  <span className="spec-domain-ico"><Icon name={domainIcon(domain.id)} size={17} /></span>
                  <div>
                    <strong>{domain.label}</strong>
                    <em>{strings.onboarding.goals.descriptions[domain.id]}</em>
                  </div>
                </div>
                <div className="spec-choice-row" role="group" aria-label={`Source de données pour ${domain.label}`}>
                  <button
                    type="button"
                    className={'spec-choice' + (choice === 'connect' ? ' on' : '')}
                    onClick={() => choose(domain.id, 'connect')}
                    aria-pressed={choice === 'connect'}
                  >
                    <Icon name="refresh" size={12} /> {strings.onboarding.sources.connect}
                  </button>
                  <button
                    type="button"
                    className={'spec-choice' + (choice === 'manual' ? ' on' : '')}
                    onClick={() => choose(domain.id, 'manual')}
                    aria-pressed={choice === 'manual'}
                  >
                    <Icon name="hand" size={12} /> {strings.onboarding.sources.manual}
                  </button>
                </div>
                {choice === 'connect' && (
                  <p className="spec-source-note">{strings.onboarding.sources.connectNote}</p>
                )}
              </article>
            )
          })}
        </div>

        <p className="spec-foot-note">
          <Icon name="shield" size={12} /> {strings.onboarding.sources.foot}
        </p>
      </div>
      <footer className="spec-onboarding-cta">
        <button className="btn btn-primary" onClick={continueStep}>
          <span>{strings.onboarding.sources.continue}</span><Icon name="arrow-right" size={17} />
        </button>
        <button className="spec-skip" onClick={continueStep}>{strings.onboarding.sources.skip}</button>
      </footer>
    </div>
  )
}

export function StartScreen({ onBack, onEnter, onFindCoach }: {
  onBack: () => void
  onEnter: () => void
  onFindCoach: () => void
}) {
  const { goals, objectives, name, consent, setConsent } = useStore()
  const [accepted, setAccepted] = useState({
    terms: Boolean(consent.terms),
    privacy: Boolean(consent.privacy),
    health: Boolean(consent.health),
  })
  const [legalDoc, setLegalDoc] = useState<LegalDocId | null>(null)
  const [helpOpen, setHelpOpen] = useState(false)
  const selected = SPEC_DOMAINS.filter(domain => goals.includes(domain.id))
  const valid = accepted.terms && accepted.privacy && accepted.health

  const accept = (next: () => void) => {
    if (!valid) return
    setConsent({ ...consent, account: true, health: true, terms: true, privacy: true })
    next()
  }

  const rows: { key: keyof typeof accepted; label: string }[] = [
    { key: 'terms', label: strings.onboarding.consent.terms },
    { key: 'privacy', label: strings.onboarding.consent.privacy },
    { key: 'health', label: strings.onboarding.consent.health },
  ]

  return (
    <div className="screen spec-onboarding">
      <OnboardingProgress step={4} />
      <header className="spec-onboarding-top">
        <button className="icon-btn" onClick={onBack} aria-label={strings.common.back}>
          <Icon name="chevron-left" size={19} />
        </button>
        <span>{strings.onboarding.step(4, 4)}</span>
      </header>
      <div className="spec-onboarding-body spec-onboarding-editorial">
        <div className="kicker">{strings.onboarding.consent.kicker}</div>
        <h1>{strings.onboarding.consent.title}</h1>
        <p>{strings.onboarding.consent.intro}</p>

        <p className="spec-foot-note consent-note">
          <Icon name="shield" size={12} /> {strings.onboarding.consent.note}
        </p>
        <button type="button" className="consent-help-link" onClick={() => setHelpOpen(open => !open)} aria-expanded={helpOpen}>
          Besoin d’aide maintenant ?
        </button>
        {helpOpen && (
          <div className="consent-help" role="region" aria-label="Contacts d’aide immédiate">
            <p>Vous n’avez pas à traverser cela seul·e. Ces lignes sont gratuites et confidentielles.</p>
            <a href="tel:3114"><strong>3114</strong><span>Souffrance psychique · 24 h/24</span></a>
            <a href="tel:15"><strong>15</strong><span>Urgence médicale</span></a>
            <a href="tel:112"><strong>112</strong><span>Urgence vitale européenne</span></a>
          </div>
        )}

        {selected.length > 0 && (
          <>
            <div className="spec-start-tags" aria-label={strings.onboarding.consent.recap}>
              {selected.map(domain => (
                <span className="spec-start-tag" key={domain.id} title={objectives[domain.id]}>
                  <Icon name={domainIcon(domain.id)} size={13} /> {domain.label}
                </span>
              ))}
            </div>
          </>
        )}

        <div className="consent-list">
          {rows.map(row => (
            <button
              key={row.key}
              type="button"
              className={'spec-consent-card' + (accepted[row.key] ? ' on' : '')}
              onClick={() => setAccepted(current => ({ ...current, [row.key]: !current[row.key] }))}
              aria-pressed={accepted[row.key]}
            >
              <span className={'cbox' + (accepted[row.key] ? ' on' : '')}>
                {accepted[row.key] && <Icon name="check" size={13} strokeWidth={2.5} />}
              </span>
              <span><strong>{row.label}</strong></span>
            </button>
          ))}
        </div>

        <p className="login-legal consent-legal-line">
          {strings.onboarding.consent.legalLead}{' '}
          <button type="button" className="login-legal-link" onClick={() => setLegalDoc('terms')}>
            {strings.onboarding.consent.legalTerms}
          </button>{' '}
          {strings.onboarding.consent.legalJoin}{' '}
          <button type="button" className="login-legal-link" onClick={() => setLegalDoc('privacy')}>
            {strings.onboarding.consent.legalPrivacy}
          </button>.
        </p>

      </div>

      <footer className="spec-onboarding-cta">
        <button className="btn btn-primary" disabled={!valid} onClick={() => accept(onEnter)}>
          <span>{valid ? strings.onboarding.consent.cta : strings.onboarding.consent.ctaDisabled}</span>
          {valid && <Icon name="arrow-right" size={17} />}
        </button>
        <button className="btn spec-btn-outline" disabled={!valid} onClick={() => accept(onFindCoach)}>
          <Icon name="compass" size={16} /><span>{strings.onboarding.consent.explore}</span>
        </button>
        <span className="spec-step-note">{name}</span>
      </footer>

      <LegalSheet open={legalDoc !== null} doc={legalDoc ?? 'terms'} onClose={() => setLegalDoc(null)} />
    </div>
  )
}

/* ============================================================
   INSCRIPTION COACH — 3 blocs + statut de vérification
   ============================================================ */

const COACH_STEPS = ['Identité', 'Offre', 'Paiement & charte'] as const

export function CoachSignup({ onBack, onEnter }: { onBack: () => void; onEnter: () => void }) {
  const [step, setStep] = useState(0)
  const [done, setDone] = useState(false)
  const [identity, setIdentity] = useState({ name: 'Camille Durand', email: 'camille@exemple.fr', siret: '894 217 653 00018', diploma: 'Master STAPS · Santé & mouvement', rcpro: 'RC Pro · AXA 2026' })
  const [offer, setOffer] = useState({ title: 'Retrouver un sommeil réparateur', specialty: 'Sommeil & récupération', price: '70' })
  const [charter, setCharter] = useState(false)
  const [stripe, setStripe] = useState(false)

  const previewMini = (
    <div className="coach-signup-mini" aria-label="Aperçu continu de votre vitrine">
      <span className="coach-signup-mini-avatar">{identity.name.split(' ').map(part => part[0]).join('').slice(0, 2).toUpperCase()}</span>
      <span className="coach-signup-mini-copy"><strong>{identity.name}</strong><em>{offer.specialty} · {offer.price} €</em></span>
      <span className="coach-signup-mini-live"><i /> Vitrine en direct</span>
    </div>
  )

  if (done) {
    return (
      <div className="screen coach-signup">
        <div className="coach-signup-done">
          <span className="coach-signup-check"><Icon name="clock" size={26} /></span>
          <div className="kicker">DOSSIER TRANSMIS</div>
          <h1>En vérification<br />sous 72 h.</h1>
          <p>Votre profil et vos pièces sont en relecture. Vous pouvez déjà préparer votre agenda : il sera visible dès la validation.</p>
          <div className="coach-signup-status">
            <span><Icon name="check" size={14} /> Identité et diplômes reçus</span>
            <span><Icon name="check" size={14} /> Profil public prêt</span>
            <span><Icon name="clock" size={14} /> Vérification sous 72 h</span>
          </div>
          <button className="btn btn-primary" onClick={onEnter}><span>Configurer mon agenda</span><Icon name="calendar" size={16} /></button>
          <button className="spec-skip" onClick={onBack}>Retour à la connexion</button>
        </div>
      </div>
    )
  }

  return (
    <div className="screen coach-signup">
      <header className="spec-onboarding-top coach-signup-top">
        <button className="icon-btn" onClick={step === 0 ? onBack : () => setStep(step - 1)} aria-label="Retour"><Icon name="chevron-left" size={19} /></button>
        <span>Étape {step + 1} sur 3 · {COACH_STEPS[step]}</span>
      </header>
      <div className="coach-signup-progress"><span style={{ width: `${((step + 1) / 3) * 100}%` }} /></div>

      {step === 0 && (
        <div className="coach-signup-body">
          <div className="kicker">VOTRE IDENTITÉ</div>
          <h1>Qui êtes-vous<br />derrière le profil ?</h1>
          <p>Ces informations restent privées. Seuls votre nom et votre spécialité seront visibles.</p>
          {previewMini}
          <label className="spec-field"><span>Nom complet</span><input value={identity.name} onChange={e => setIdentity({ ...identity, name: e.target.value })} /></label>
          <label className="spec-field"><span>E-mail professionnel</span><input type="email" value={identity.email} onChange={e => setIdentity({ ...identity, email: e.target.value })} /></label>
          <label className="spec-field"><span>SIRET</span><input value={identity.siret} onChange={e => setIdentity({ ...identity, siret: e.target.value })} /></label>
          <label className="spec-field"><span>Diplôme / certification</span><input value={identity.diploma} onChange={e => setIdentity({ ...identity, diploma: e.target.value })} /></label>
          <label className="spec-field"><span>Assurance RC Pro</span><input value={identity.rcpro} onChange={e => setIdentity({ ...identity, rcpro: e.target.value })} /></label>
          <div className="spec-2fa"><Icon name="lock" size={16} /><span><strong>Double authentification activée</strong><em>Un code vous sera demandé à chaque connexion.</em></span><span className="tag mini">Actif</span></div>
          <button className="btn btn-primary" onClick={() => setStep(1)}><span>Continuer</span><Icon name="arrow-right" size={17} /></button>
        </div>
      )}

      {step === 1 && (
        <div className="coach-signup-body">
          <div className="kicker">VOTRE OFFRE</div>
          <h1>Ce que verront<br />vos futurs coachés.</h1>
          <p>Votre vitrine professionnelle prend vie en temps réel. Ajustez votre positionnement à tout moment pour attirer les clients qui correspondent à votre expertise.</p>
          <div className="coach-signup-value">
            <Icon name="clock" size={15} />
            <span>Libérez-vous de l’administratif : créneaux synchronisés, paiements sécurisés et suivi structuré pour pérenniser votre carrière en toute sérénité.</span>
          </div>
          <div className="coach-offer-preview">
            <span className="coach-offer-cover" />
            <div className="coach-offer-person">
              <span className="coach-offer-avatar">CD</span>
              <div><strong>{identity.name}</strong><em>{offer.specialty}</em></div>
            </div>
            <h2>{offer.title}</h2>
            <p>Un accompagnement structuré, des séances courtes et un suivi qui respecte votre rythme.</p>
            <div className="coach-offer-meta"><span>{offer.price} € / séance</span><span>Visio & présentiel</span></div>
          </div>
          <label className="spec-field"><span>Titre de votre offre</span><input value={offer.title} onChange={e => setOffer({ ...offer, title: e.target.value })} /></label>
          <label className="spec-field"><span>Spécialité</span><input value={offer.specialty} onChange={e => setOffer({ ...offer, specialty: e.target.value })} /></label>
          <label className="spec-field"><span>Tarif indicatif (€)</span><input inputMode="numeric" value={offer.price} onChange={e => setOffer({ ...offer, price: e.target.value })} /></label>
          <button className="btn btn-primary" onClick={() => setStep(2)}><span>Continuer</span><Icon name="arrow-right" size={17} /></button>
        </div>
      )}

      {step === 2 && (
        <div className="coach-signup-body">
          <div className="kicker">PAIEMENT & CHARTE</div>
          <h1>Dernière étape<br />avant vérification.</h1>
          <p>Les paiements sont gérés par Stripe Express. Vous gardez le contrôle de vos tarifs.</p>
          {previewMini}
          <div className="coach-signup-value">
            <Icon name="clock" size={15} />
            <span>Libérez-vous de l’administratif : créneaux synchronisés, paiements sécurisés et suivi structuré pour pérenniser votre carrière en toute sérénité.</span>
          </div>
          <button className={'spec-stripe' + (stripe ? ' on' : '')} onClick={() => setStripe(true)}>
            <span className="spec-stripe-logo">stripe</span>
            <span><strong>{stripe ? 'Compte Stripe Express connecté' : 'Connecter Stripe Express'}</strong><em>{stripe ? 'Les versements sont prêts.' : 'Configuration sécurisée, sans quitter Evol.'}</em></span>
            <Icon name={stripe ? 'check' : 'chevron-right'} size={16} />
          </button>
          <button className={'spec-consent-card' + (charter ? ' on' : '')} onClick={() => setCharter(!charter)} aria-pressed={charter}>
            <span className={'cbox' + (charter ? ' on' : '')}>{charter && <Icon name="check" size={13} strokeWidth={2.5} />}</span>
            <span><strong>J’accepte la charte coach Evol.</strong><em>Bienveillance, confidentialité, aucun conseil médical hors cadre, données jamais revendues.</em></span>
          </button>
          <div className="spec-verification-note"><Icon name="clock" size={15} /><span>Votre dossier passera en vérification sous 72 h. Vous pourrez configurer votre agenda pendant ce temps.</span></div>
          <button className="btn btn-primary" disabled={!stripe || !charter} onClick={() => setDone(true)}><span>Envoyer mon dossier</span><Icon name="arrow-right" size={17} /></button>
        </div>
      )}
    </div>
  )
}
