import { useState } from 'react'
import { Icon, AppleIcon, GoogleIcon } from '../Icon'
import logoUrl from '../assets/evol-logo.png'
import { ThemeToggle } from '../bits'
import { useStore } from '../store'
import { SPEC_DOMAINS, type SpecDomainId } from './data'

/* ============================================================
   CONNEXION — équilibre vertical, 3 SSO, une seule mention légale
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

  return (
    <div className="screen spec-login">
      <div className="login-theme">
        <ThemeToggle theme={theme} onChange={setTheme} />
      </div>

      <div className="login-brand">
        <div className="login-logo" aria-label="Evol">
          <img src={logoUrl} alt="EVOL" />
        </div>
        <p className="login-tagline">Votre équipe, vos statistiques et votre suivi organisés selon vos objectifs.</p>
      </div>

      <div className="login-actions">
        <button className="login-sso primary" onClick={() => onAccount()}>
          <AppleIcon size={19} /><span>Continuer avec Apple</span>
        </button>
        <button className="login-sso primary" onClick={() => onAccount()}>
          <GoogleIcon size={18} /><span>Continuer avec Google</span>
        </button>
        <button className="login-sso primary" onClick={() => setMailOpen(v => !v)} aria-expanded={mailOpen}>
          <Icon name="send" size={17} /><span>Continuer avec une adresse e-mail</span>
        </button>

        {mailOpen && (
          <div className="login-mail">
            <div className="login-mail-field">
              <input
                className="login-mail-input"
                type="email"
                autoFocus
                placeholder="prenom@exemple.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && email.includes('@')) onAccount(email.trim()) }}
              />
              <button
                className="login-mail-go"
                disabled={!email.includes('@')}
                onClick={() => onAccount(email.trim())}
                aria-label="Continuer par e-mail"
              >
                <Icon name="arrow-right" size={16} />
              </button>
            </div>
          </div>
        )}

        <p className="login-legal">
          En continuant, vous acceptez nos <u>Conditions Générales d’Utilisation</u> et notre <u>Politique de Confidentialité</u>.
        </p>
      </div>

      <div className="login-links">
        <button onClick={onCoach}>Vous êtes coach ?</button>
        <button onClick={onProgramme}>Le programme EVOLIA</button>
      </div>
    </div>
  )
}

/* ============================================================
   ONBOARDING COACHÉ — 3 écrans éditoriaux
   ============================================================ */

export function OnboardingProgress({ step }: { step: number }) {
  return (
    <div className="spec-progress" aria-label={`Étape ${step} sur 3`}>
      <span style={{ width: `${(step / 3) * 100}%` }} />
    </div>
  )
}

export function GoalsScreen({ onBack, onNext }: { onBack: () => void; onNext: () => void }) {
  const { goals, setGoals } = useStore()
  const [objectives, setObjectives] = useState<Record<string, string>>({})

  const toggleDomain = (id: SpecDomainId) => {
    if (goals.includes(id)) {
      setGoals(goals.filter(goal => goal !== id))
      return
    }
    if (goals.length >= 4) return
    setGoals([...goals, id])
  }

  const valid = goals.length >= 1 && goals.length <= 4

  return (
    <div className="screen spec-onboarding">
      <OnboardingProgress step={1} />
      <header className="spec-onboarding-top">
        <button className="icon-btn" onClick={onBack} aria-label="Retour"><Icon name="chevron-left" size={19} /></button>
        <span>1 / 3</span>
      </header>
      <div className="spec-onboarding-body spec-onboarding-editorial">
        <div className="kicker">VOS DOMAINES PRIORITAIRES</div>
        <h1>Par où voulez-vous commencer&nbsp;?</h1>
        <p>Choisissez de 1 à 4 domaines. Votre radar de vie s’ajustera au nombre exact de coachs qui vous accompagnent.</p>

        <div className="spec-domain-list">
          {SPEC_DOMAINS.map(domain => {
            const on = goals.includes(domain.id)
            return (
              <article className={'spec-domain-card' + (on ? ' on' : '')} key={domain.id}>
                <button className="spec-domain-head" onClick={() => toggleDomain(domain.id)} aria-pressed={on}>
                  <span className="spec-domain-ico"><Icon name={domainIcon(domain.id)} size={18} /></span>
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
      </div>
      <footer className="spec-onboarding-cta">
        <button className="btn btn-primary" disabled={!valid} onClick={onNext}>
          <span>{goals.length === 0 ? 'Choisissez au moins un domaine' : 'Continuer'}</span>
          {valid && <Icon name="arrow-right" size={17} />}
        </button>
        <span className="spec-step-note">{goals.length} / 4 domaines sélectionnés</span>
      </footer>
    </div>
  )
}

export function ObjectsScreen({ onBack, onDone }: { onBack: () => void; onDone: () => void }) {
  const [watch, setWatch] = useState(false)
  const [scale, setScale] = useState(false)

  return (
    <div className="screen spec-onboarding">
      <OnboardingProgress step={2} />
      <header className="spec-onboarding-top">
        <button className="icon-btn" onClick={onBack} aria-label="Retour"><Icon name="chevron-left" size={19} /></button>
        <span>2 / 3</span>
      </header>
      <div className="spec-onboarding-body spec-onboarding-editorial">
        <div className="kicker">VOS OBJETS CONNECTÉS · OPTIONNEL</div>
        <h1>Vos données,<br />sans effort.</h1>
        <p>Synchronisez une montre ou une balance pour suivre vos progrès sans y penser. Vous pourrez aussi tout saisir à la main.</p>

        <div className="spec-object-list">
          <article className={'spec-object-card' + (watch ? ' on' : '')}>
            <span className="spec-object-ico"><Icon name="watch" size={23} /></span>
            <div className="spec-object-copy">
              <strong>Une montre connectée</strong>
              <em>Pas, séances, fréquence cardiaque et sommeil.</em>
            </div>
            <button className={'spec-object-btn' + (watch ? ' on' : '')} onClick={() => setWatch(v => !v)} aria-pressed={watch}>
              {watch ? <><Icon name="check" size={13} /> Synchronisée</> : 'Synchroniser'}
            </button>
          </article>

          <article className={'spec-object-card' + (scale ? ' on' : '')}>
            <span className="spec-object-ico"><Icon name="scale" size={23} /></span>
            <div className="spec-object-copy">
              <strong>Une balance connectée</strong>
              <em>Poids et données corporelles, sans jugement.</em>
            </div>
            <button className={'spec-object-btn' + (scale ? ' on' : '')} onClick={() => setScale(v => !v)} aria-pressed={scale}>
              {scale ? <><Icon name="check" size={13} /> Synchronisée</> : 'Synchroniser'}
            </button>
          </article>
        </div>

        <p className="spec-foot-note"><Icon name="shield" size={12} /> La connexion s’ouvre uniquement quand vous le décidez. Aucune donnée n’est partagée sans votre accord.</p>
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

export function StartScreen({ onBack, onEnter, onFindCoach }: {
  onBack: () => void
  onEnter: () => void
  onFindCoach: () => void
}) {
  const { goals, name } = useStore()
  const selected = SPEC_DOMAINS.filter(domain => goals.includes(domain.id))

  return (
    <div className="screen spec-onboarding">
      <OnboardingProgress step={3} />
      <header className="spec-onboarding-top">
        <button className="icon-btn" onClick={onBack} aria-label="Retour"><Icon name="chevron-left" size={19} /></button>
        <span>3 / 3</span>
      </header>
      <div className="spec-onboarding-body spec-onboarding-editorial spec-start-body">
        <div className="kicker">VOTRE POINT DE DÉPART</div>
        <h1>Votre espace est prêt, {name}.</h1>
        <p>Commencez par explorer votre espace, ou trouvez tout de suite le coach qui correspond à vos priorités.</p>

        <div className="spec-start-tags">
          {selected.map(domain => (
            <span className="spec-start-tag" key={domain.id}>
              <Icon name={domainIcon(domain.id)} size={13} /> {domain.label}
            </span>
          ))}
        </div>

        <div className="spec-start-note">
          <span><Icon name="shield" size={14} /> Vos données restent les vôtres.</span>
          <span><Icon name="hand" size={14} /> Vous pouvez tout modifier plus tard.</span>
        </div>
      </div>
      <footer className="spec-onboarding-cta spec-start-cta">
        <button className="btn btn-primary" onClick={onEnter}>
          <span>Accéder à mon espace</span><Icon name="arrow-right" size={17} />
        </button>
        <button className="btn spec-btn-outline" onClick={onFindCoach}>
          <Icon name="compass" size={16} /><span>Trouver un coach maintenant</span>
        </button>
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
