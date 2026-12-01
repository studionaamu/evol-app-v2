import { useState } from 'react'
import { Icon, AppleIcon, GoogleIcon } from '../Icon'
import logoUrl from '../assets/evol-logo.png'
import { ThemeToggle } from '../bits'
import { useStore } from '../store'
import { SPEC_DOMAINS, type SpecDomainId } from './data'

/* ============================================================
   CONNEXION & ONBOARDING COACHÉ — 4 écrans, < 90 secondes
   ============================================================ */

export function WelcomeScreen({ onAccount, onCoach, onProgramme }: {
  onAccount: (email?: string) => void
  onCoach: () => void
  onProgramme: () => void
}) {
  const { theme, setTheme } = useStore()
  const [mailOpen, setMailOpen] = useState(false)
  const [email, setEmail] = useState('')

  return (
    <div className="screen auth spec-auth">
      <div className="auth-art" aria-hidden><div className="aurora" /></div>
      <div className="auth-theme">
        <span>Thème</span>
        <ThemeToggle theme={theme} onChange={setTheme} />
      </div>
      <div className="auth-body">
        <div className="auth-head">
          <div className="auth-brand" aria-label="Evol">
            <img className="auth-logo-img" src={logoUrl} alt="EVOL" />
          </div>
          <h1 className="auth-slogan">votre évolution, vos succès</h1>
        </div>
        <div className="auth-actions">
          <button className="btn btn-glass solid" onClick={() => onAccount()}>
            <AppleIcon size={19} /><span>Continuer avec Apple</span>
          </button>
          <button className="btn btn-glass" onClick={() => onAccount()}>
            <GoogleIcon size={18} /><span>Continuer avec Google</span>
          </button>
          <button className="btn btn-glass" onClick={() => setMailOpen(v => !v)}>
            <Icon name="send" size={17} /><span>Continuer avec une adresse e-mail</span>
          </button>
          {mailOpen && (
            <div className="auth-mail">
              <input
                className="email-input auth-mail-input"
                type="email"
                autoFocus
                placeholder="prenom@exemple.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && email.includes('@')) onAccount(email.trim()) }}
              />
              <button className="btn btn-glass solid" disabled={!email.includes('@')} onClick={() => onAccount(email.trim())}>
                <span>Continuer par e-mail</span><Icon name="arrow-right" size={16} />
              </button>
            </div>
          )}
          <p className="spec-legal">
            En continuant, vous acceptez les CGU et la politique de confidentialité.
          </p>
        </div>
        <div className="spec-auth-links">
          <button onClick={onCoach}><Icon name="user" size={14} /> Vous êtes coach ?</button>
          <button onClick={onProgramme}><Icon name="lock" size={14} /> Mon programme Evolia</button>
        </div>
      </div>
    </div>
  )
}

export function OnboardingProgress({ step }: { step: number }) {
  return (
    <div className="spec-progress" aria-label={`Étape ${step} sur 4`}>
      <span style={{ width: `${(step / 4) * 100}%` }} />
    </div>
  )
}

export function GoalsScreen({ onBack, onNext }: { onBack: () => void; onNext: () => void }) {
  const { goals, setGoals, simplified, setSimplified } = useStore()
  const [objectives, setObjectives] = useState<Record<string, string>>({})

  const toggleDomain = (id: SpecDomainId) => {
    const active = goals.includes(id)
    if (active) {
      setGoals(goals.filter(goal => goal !== id))
      return
    }
    if (goals.length >= 3) return
    setGoals([...goals, id])
  }

  const valid = goals.length >= 1 && goals.length <= 3

  return (
    <div className="screen spec-onboarding">
      <OnboardingProgress step={2} />
      <header className="spec-onboarding-top">
        <button className="icon-btn" onClick={onBack} aria-label="Retour"><Icon name="chevron-left" size={19} /></button>
        <span>2 / 4</span>
      </header>
      <div className="spec-onboarding-body">
        <div className="kicker">VOTRE POINT DE DÉPART</div>
        <h1>Sur quoi voulez-vous avancer ?</h1>
        <p>Choisissez 1 à 3 domaines. Vous pourrez les ajuster à tout moment avec votre coach.</p>

        <div className="spec-domain-list">
          {SPEC_DOMAINS.map(domain => {
            const on = goals.includes(domain.id)
            return (
              <article className={'spec-domain-card' + (on ? ' on' : '')} key={domain.id}>
                <button className="spec-domain-head" onClick={() => toggleDomain(domain.id)} aria-pressed={on}>
                  <span className="spec-domain-ico"><Icon name={domain.id === 'sport' ? 'activity' : domain.id === 'nutrition' ? 'heart' : domain.id === 'mental' ? 'sparkle' : 'grid'} size={18} /></span>
                  <span className="spec-domain-copy">
                    <strong>{domain.label}</strong>
                    <em>{domain.id === 'sport' ? 'Bouger, récupérer, retrouver de l’aisance.' : domain.id === 'nutrition' ? 'Manger avec équilibre, sans interdit.' : domain.id === 'mental' ? 'Stress, clarté et sommeil.' : 'Prioriser, alléger, tenir vos journées.'}</em>
                  </span>
                  <span className={'cbox' + (on ? ' on' : '')}>{on && <Icon name="check" size={12} strokeWidth={2.5} />}</span>
                </button>
                {on && (
                  <div className="spec-objectives">
                    <span>Votre objectif en premier</span>
                    <div>
                      {domain.objectives.map(objective => (
                        <button
                          key={objective}
                          className={'spec-objective' + (objectives[domain.id] === objective ? ' on' : '')}
                          onClick={() => setObjectives(current => ({ ...current, [domain.id]: objective }))}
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

        <button className={'spec-simple-toggle' + (simplified ? ' on' : '')} onClick={() => setSimplified(!simplified)} aria-pressed={simplified}>
          <span className="spec-simple-copy">
            <strong>Interface simplifiée · Mode Apaisé</strong>
            <em>Moins d’informations à l’écran, les mêmes fonctions. Activable dans les paramètres.</em>
          </span>
          <span className={'switch' + (simplified ? ' on' : '')}><i /></span>
        </button>
      </div>
      <footer className="spec-onboarding-cta">
        <button className="btn btn-primary" disabled={!valid} onClick={onNext}>
          <span>{goals.length === 0 ? 'Choisissez au moins un domaine' : 'Continuer'}</span>
          {valid && <Icon name="arrow-right" size={17} />}
        </button>
        <span className="spec-step-note">{goals.length} / 3 domaines</span>
      </footer>
    </div>
  )
}

export function SourcesScreen({ onBack, onDone }: { onBack: () => void; onDone: () => void }) {
  const { goals } = useStore()
  const selected = SPEC_DOMAINS.filter(domain => goals.includes(domain.id))
  const [choices, setChoices] = useState<Record<string, 'connect' | 'manual'>>({})

  const choose = (id: string, choice: 'connect' | 'manual') => {
    setChoices(current => ({ ...current, [id]: choice }))
  }

  return (
    <div className="screen spec-onboarding">
      <OnboardingProgress step={3} />
      <header className="spec-onboarding-top">
        <button className="icon-btn" onClick={onBack} aria-label="Retour"><Icon name="chevron-left" size={19} /></button>
        <span>3 / 4</span>
      </header>
      <div className="spec-onboarding-body">
        <div className="kicker">SOURCES & DONNÉES</div>
        <h1>Voulez-vous que vos données se synchronisent toutes seules ?</h1>
        <p>Vous pouvez tout ignorer : la saisie manuelle reste toujours disponible.</p>

        <div className="spec-source-list">
          {selected.map(domain => {
            const choice = choices[domain.id]
            return (
              <article className="spec-source-card" key={domain.id}>
                <div className="spec-source-head">
                  <span className="spec-domain-ico"><Icon name={domain.id === 'sport' ? 'activity' : domain.id === 'nutrition' ? 'heart' : domain.id === 'mental' ? 'sparkle' : 'grid'} size={17} /></span>
                  <div><strong>{domain.label}</strong><em>Séances, sommeil, poids ou fréquence cardiaque selon votre domaine.</em></div>
                </div>
                <div className="spec-choice-row">
                  <button className={'spec-choice' + (choice === 'connect' ? ' on' : '')} onClick={() => choose(domain.id, 'connect')}>
                    <Icon name="refresh" size={14} /> Connecter
                  </button>
                  <button className={'spec-choice' + (choice === 'manual' ? ' on' : '')} onClick={() => choose(domain.id, 'manual')}>
                    <Icon name="hand" size={14} /> Je saisirai moi-même
                  </button>
                </div>
              </article>
            )
          })}
        </div>
        <p className="spec-foot-note"><Icon name="shield" size={12} /> Aucune source n’est activée sans votre accord. Les autorisations détaillées s’ouvrent au moment où vous connectez un objet.</p>
      </div>
      <footer className="spec-onboarding-cta">
        <button className="btn btn-primary" onClick={onDone}>
          <span>Continuer</span><Icon name="arrow-right" size={17} />
        </button>
        <button className="spec-skip" onClick={onDone}>Passer cette étape</button>
      </footer>
    </div>
  )
}

export function ConsentSpec({ onBack, onDone }: { onBack: () => void; onDone: () => void }) {
  const [accepted, setAccepted] = useState(false)
  return (
    <div className="screen spec-onboarding">
      <OnboardingProgress step={4} />
      <header className="spec-onboarding-top">
        <button className="icon-btn" onClick={onBack} aria-label="Retour"><Icon name="chevron-left" size={19} /></button>
        <span>4 / 4</span>
      </header>
      <div className="spec-onboarding-body">
        <div className="kicker">AVANT D’ENTRER</div>
        <h1>Un seul accord, clair.</h1>
        <p>Votre espace est prêt. Nous vous demanderons les autorisations santé et objets uniquement au moment où elles seront utiles.</p>

        <button className={'spec-consent-card' + (accepted ? ' on' : '')} onClick={() => setAccepted(!accepted)} aria-pressed={accepted}>
          <span className={'cbox' + (accepted ? ' on' : '')}>{accepted && <Icon name="check" size={13} strokeWidth={2.5} />}</span>
          <span>
            <strong>J’accepte les CGU, la confidentialité et le traitement de mes données de bien-être.</strong>
            <em>Vous pouvez retirer cet accord à tout moment dans Réglages → Confidentialité.</em>
          </span>
        </button>

        <div className="spec-consent-notes">
          <span><Icon name="shield" size={13} /> Hébergement en UE</span>
          <span><Icon name="lock" size={13} /> Aucun accès coach sans votre accord</span>
          <span><Icon name="hand" size={13} /> Autorisations demandées juste-à-temps</span>
        </div>
      </div>
      <footer className="spec-onboarding-cta">
        <button className="btn btn-primary" disabled={!accepted} onClick={onDone}>
          <span>Créer mon compte</span><Icon name="arrow-right" size={17} />
        </button>
        <button className="spec-skip" onClick={onBack}>Revenir aux sources</button>
      </footer>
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
          <p>L’aperçu se met à jour en continu. Vous pourrez modifier chaque texte plus tard.</p>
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
