import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Icon } from './Icon'
import { haptic } from './haptics'
import { useStore } from './store'
import {
  SPEC_COACHES, SPEC_DOMAINS, SPEC_EVOLIA_REFERENT, SPEC_EXTRA_COACHES,
  type SpecCoach, type SpecDomainId,
} from './spec/data'

/* ============================================================
   PARCOURS EVOLIA — personne en réinsertion.
   Mêmes composants et mêmes règles que le parcours coché :
   surfaces --sf, rayons 24, aucun bord, aucun halo, Inter Tight.
   Spécificités : pas d’onboarding, pas de choix de coach,
   équipe attribuée, aucune EVA.
   ============================================================ */

type Screen = 'home' | 'evolution' | 'carnet' | 'settings'

type EvoliaNote = {
  id: string
  date: string
  domain: SpecDomainId
  text: string
}

const NOTES_KEY = 'evol-evolia-notes'
const PROGRAM_CODE_KEY = 'evol-evolia-code'
const PROGRAM_MONTHS = 6

const SEED_NOTES: EvoliaNote[] = [
  { id: 'n1', date: '2026-12-11', domain: 'sport', text: 'Séance courte, la mobilité des épaules est revenue.' },
  { id: 'n2', date: '2026-12-09', domain: 'mental', text: 'Nuit complète, respiration avant le coucher.' },
  { id: 'n3', date: '2026-12-07', domain: 'nutrition', text: 'Petit-déjeuner protéiné, sans faim le matin.' },
]

function readNotes(key: string): EvoliaNote[] {
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return SEED_NOTES
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed) || parsed.length === 0) return SEED_NOTES
    return parsed.filter((item): item is EvoliaNote => Boolean(item) && typeof item === 'object'
      && typeof (item as EvoliaNote).text === 'string'
      && typeof (item as EvoliaNote).date === 'string'
      && typeof (item as EvoliaNote).domain === 'string')
  } catch {
    return SEED_NOTES
  }
}

const TEAM: { coach: SpecCoach; role: string; referent?: boolean }[] = [
  { coach: SPEC_EVOLIA_REFERENT, role: 'Référente', referent: true },
  { coach: SPEC_COACHES.sport, role: 'Sport & récupération' },
  ...(SPEC_EXTRA_COACHES.filter(coach => coach.id === 'lea').map(coach => ({ coach, role: 'Activité adaptée' }))),
  { coach: SPEC_COACHES.nutrition, role: 'Nutrition' },
  { coach: SPEC_COACHES.mental, role: 'Mental & sommeil' },
  { coach: SPEC_COACHES.organisation, role: 'Organisation' },
]

const REFERENT = SPEC_EVOLIA_REFERENT

/* Profils d’avancement : quatre domaines, un ou deux coachs par domaine. */
const DOMAIN_TILES: { id: SpecDomainId; label: string; value: number; infos: [string, string]; coaches: string; coach: string }[] = [
  { id: 'sport', label: 'Sport', value: 72, infos: ['2 séances sur 3', 'Régularité 84 %'], coaches: 'Marc · Léa', coach: 'Marc' },
  { id: 'nutrition', label: 'Nutrition', value: 64, infos: ['4 repas sur 5', 'Régularité 76 %'], coaches: 'Nora', coach: 'Nora' },
  { id: 'mental', label: 'Mental', value: 58, infos: ['5 nuits sur 7', 'Régularité 72 %'], coaches: 'Élodie', coach: 'Élodie' },
  { id: 'organisation', label: 'Organisation', value: 66, infos: ['3 journées sur 4', 'Régularité 78 %'], coaches: 'Karim', coach: 'Karim' },
]

const TESTIMONIALS: { quote: string; name: string; domain: string; photo: string; duration?: string; video?: string }[] = [
  { quote: 'Je me sens plus forte.', name: 'Julie', domain: 'Bien-être', photo: 'videos/temoignage-1.jpg', duration: '0:32', video: 'videos/temoignage-1.mp4' },
  { quote: 'Enfin régulière !', name: 'Sarah', domain: 'Nutrition', photo: 'videos/temoignage-2.jpg', duration: '0:24', video: 'videos/temoignage-2.mp4' },
  { quote: 'Un vrai déclic.', name: 'Inès', domain: 'Mobilité', photo: 'videos/temoignage-3.jpg', duration: '0:30', video: 'videos/temoignage-3.mp4' },
  { quote: 'Mon sommeil s’est calmé.', name: 'Karim', domain: 'Sommeil', photo: 'videos/temoignage-4.jpg', duration: '0:30', video: 'videos/temoignage-4.mp4' },
  { quote: 'J’ai retrouvé mon souffle.', name: 'Léa', domain: 'Respiration', photo: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=480&q=80&auto=format&fit=crop' },
  { quote: 'Des progrès sans pression.', name: 'Thomas', domain: 'Renforcement', photo: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=480&q=80&auto=format&fit=crop' },
]

const QUOTES = [
  { text: 'Un voyage de mille lieues commence par un pas.', author: 'Lao Tseu' },
  { text: 'Notre plus grande gloire n’est pas de ne jamais tomber, mais de se relever à chaque fois.', author: 'Confucius' },
  { text: 'La motivation vous fait démarrer, l’habitude vous fait continuer.', author: 'Jim Rohn' },
]

const NEXT_SESSION = {
  date: 'Jeudi 17 décembre',
  time: '18:00',
  coach: REFERENT,
  title: 'Point de parcours',
  format: 'Visio',
  duration: 45,
}

const LEGAL_TEXTS: Record<string, { label: string; title: string; paragraphs: string[] }> = {
  cgu: {
    label: 'INFORMATIONS LÉGALES',
    title: 'Conditions générales',
    paragraphs: [
      'Votre accès au programme EVOLIA est nominatif. Il est ouvert par votre référent dans le cadre de votre parcours de réinsertion.',
      'Les séances sont assurées par l’équipe attribuée. Toute absence se signale à votre référente au moins 24 heures avant.',
    ],
  },
  privacy: {
    label: 'INFORMATIONS LÉGALES',
    title: 'Politique de confidentialité',
    paragraphs: [
      'Vos données de santé sont hébergées dans l’Union européenne. Elles ne servent qu’au suivi de votre parcours.',
      'Vous pouvez consulter, exporter ou supprimer vos données depuis « Mes données ». La suppression est effective sous 30 jours.',
    ],
  },
  mentions: {
    label: 'INFORMATIONS LÉGALES',
    title: 'Mentions légales',
    paragraphs: [
      'Éditeur : EVOL, programme d’accompagnement en santé. Contact : contact@evol.app.',
      'Hébergement : infrastructure certifiée HDS, Union européenne. Directeur de la publication : la direction d’EVOL.',
    ],
  },
}

function shortDate(iso: string) {
  const date = new Date(`${iso}T12:00:00`)
  if (Number.isNaN(date.getTime())) return iso
  return date.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' }).replace('.', '').toUpperCase()
}

function todayIso() {
  const date = new Date()
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function domainLabel(id: SpecDomainId) {
  return SPEC_DOMAINS.find(domain => domain.id === id)?.label ?? id
}

function domainCoach(id: SpecDomainId) {
  return DOMAIN_TILES.find(tile => tile.id === id)?.coach ?? 'Camille'
}

function surname(name: string) {
  return name.trim().split(/\s+/)[0] ?? name
}

/* ------------------------------------------------------------
   Anneaux : 250 px, rayons 112, 99 et 86, trait 7.
   ------------------------------------------------------------ */

function Rings() {
  const radii = [112, 99, 86]
  const ratios = [0.84, 0.76, 0.72]
  const average = Math.round(DOMAIN_TILES.reduce((sum, tile) => sum + tile.value, 0) / DOMAIN_TILES.length)
  return (
    <div className="evl-rings-wrap">
      <svg className="evl-rings" viewBox="0 0 250 250" role="img" aria-label={`Progression globale ${average} %`}>
        {radii.map(radius => (
          <circle key={'track' + radius} cx="125" cy="125" r={radius} fill="none" stroke="currentColor" strokeOpacity="0.06" strokeWidth="7" />
        ))}
        {radii.map((radius, index) => {
          const length = 2 * Math.PI * radius
          return (
            <circle
              key={radius}
              cx="125"
              cy="125"
              r={radius}
              fill="none"
              stroke="currentColor"
              strokeOpacity={index === 0 ? 0.88 : index === 1 ? 0.42 : 0.18}
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={`${(length * ratios[index]).toFixed(1)} ${length.toFixed(1)}`}
              transform="rotate(-90 125 125)"
            />
          )
        })}
      </svg>
      <div className="evl-rings-center">
        <strong>{average}<em>%</em></strong>
        <span>acquis</span>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------
   Feuilles
   ------------------------------------------------------------ */

function EvoliaSheet({ label, title, onClose, children }: {
  label: string
  title: string
  onClose: () => void
  children: ReactNode
}) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="u3-sheet-backdrop" onClick={onClose}>
      <div className="u3-sheet" role="dialog" aria-modal="true" aria-label={title} onClick={event => event.stopPropagation()}>
        <span className="u3-grip" />
        <div className="u3-sheet-head">
          <div>
            <span className="u3-eyebrow">{label}</span>
            <h2>{title}</h2>
          </div>
          <button type="button" className="u3-icon-btn" onClick={onClose} aria-label="Fermer">
            <Icon name="close" size={17} />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------
   Carnet : une note ajoutée par la caméra centrale.
   ------------------------------------------------------------ */

function NoteSheet({ onClose, onSave }: {
  onClose: () => void
  onSave: (text: string, domain: SpecDomainId) => void
}) {
  const [text, setText] = useState('')
  const [domain, setDomain] = useState<SpecDomainId>('sport')
  const valid = text.trim().length > 2

  return (
    <EvoliaSheet label="CARNET" title="Ajouter une note" onClose={onClose}>
      <label className="evl-field">
        <span>Votre note</span>
        <textarea
          value={text}
          onChange={event => setText(event.target.value)}
          placeholder="Une séance, une nuit, un repas, une étape…"
          rows={3}
        />
      </label>
      <div className="evl-chips" role="group" aria-label="Domaine de la note">
        {DOMAIN_TILES.map(tile => (
          <button
            key={tile.id}
            type="button"
            className={'evl-chip' + (domain === tile.id ? ' is-on' : '')}
            aria-pressed={domain === tile.id}
            onClick={() => setDomain(tile.id)}
          >
            {tile.label}
          </button>
        ))}
      </div>
      <button
        type="button"
        className="evl-primary"
        disabled={!valid}
        onClick={() => valid && onSave(text.trim(), domain)}
      >
        Enregistrer dans mon carnet
      </button>
      <button type="button" className="evl-secondary" onClick={onClose}>Annuler</button>
    </EvoliaSheet>
  )
}

/* ------------------------------------------------------------
   Écrans
   ------------------------------------------------------------ */

function Home({ name, notes, onSession, onJournal, onTestimonial }: {
  name: string
  notes: EvoliaNote[]
  onSession: () => void
  onJournal: () => void
  onTestimonial: (item: { name: string; video: string; photo: string }) => void
}) {
  const quote = QUOTES[new Date().getDate() % QUOTES.length]
  const rawDate = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
  const todayLabel = rawDate.charAt(0).toUpperCase() + rawDate.slice(1)
  const latest = notes.slice(0, 2)

  return (
    <div className="u3-screen u3-home hm-home evl-home">
      <main className="u3-scroll u3-page hm-scroll">
        <header className="hm-head">
          <div className="hm-head-id">
            <p className="hm-date">{todayLabel}</p>
            <h1 className="hm-greeting">
              <span className="hm-hello">Bonjour</span>
              <span className="hm-name">{name}</span>
            </h1>
          </div>
          <span className="evl-program-tag">EVOLIA</span>
        </header>

        <section className="hm-quote-block" aria-label="Citation du jour">
          <span className="hm-eyebrow">CITATION DU JOUR</span>
          <figure className="hm-quote">
            <span className="hm-quote-mark" aria-hidden>“</span>
            <blockquote>{quote.text}</blockquote>
            <figcaption><strong>{quote.author}</strong></figcaption>
          </figure>
        </section>

        <section className="evl-block" aria-label="Cette semaine">
          <div className="hm-block-head">
            <span className="hm-eyebrow">CETTE SEMAINE</span>
            <span className="hm-block-note">Sans notation</span>
          </div>
          <div className="evl-week">
            <div className="evl-week-row">
              <span className="evl-week-ico"><Icon name="calendar" size={14} /></span>
              <span className="evl-week-copy"><strong>2 séances</strong><em>Sport et mobilité</em></span>
            </div>
            <div className="evl-week-row">
              <span className="evl-week-ico"><Icon name="file" size={14} /></span>
              <span className="evl-week-copy"><strong>{notes.length} notes au carnet</strong><em>Votre semaine en mots</em></span>
            </div>
            <div className="evl-week-row">
              <span className="evl-week-ico"><Icon name="users" size={14} /></span>
              <span className="evl-week-copy"><strong>1 point d’étape</strong><em>Jeudi 18:00 avec Camille</em></span>
            </div>
          </div>
        </section>

        <section className="hm-session-block" aria-label="Prochaine séance">
          <div className="hm-block-head">
            <span className="hm-eyebrow">PROCHAIN RENDEZ-VOUS</span>
            <span className="hm-block-note">{NEXT_SESSION.date}</span>
          </div>
          <div className="hm-session">
            <div className="hm-session-row">
              <span className="hm-session-time">{NEXT_SESSION.time}</span>
              <span className="hm-session-who">
                <img src={NEXT_SESSION.coach.photo} alt="" />
                <span>
                  <strong>{NEXT_SESSION.coach.name} <span className="evl-tag">Référent</span></strong>
                  <em>{NEXT_SESSION.title} · {NEXT_SESSION.format} · {NEXT_SESSION.duration} min</em>
                </span>
              </span>
            </div>
            <button type="button" className="hm-session-cta" onClick={onSession}>Voir le rendez-vous</button>
          </div>
        </section>

        <section className="hm-testimonials-block" aria-label="Témoignages">
          <div className="hm-block-head">
            <span className="hm-eyebrow">TÉMOIGNAGES</span>
          </div>
          <div className="tst-rail hm-tst-rail" role="list" tabIndex={0} aria-label="Témoignages, faites défiler horizontalement">
            {TESTIMONIALS.map(item => (
              <article className="tst-card" role="listitem" aria-label={`Témoignage de ${item.name}`} key={item.name + item.quote}>
                <div className="tst-photo">
                  <img src={item.photo} alt="" loading="lazy" />
                  {item.video && (
                    <button
                      type="button"
                      className="tst-play"
                      onClick={() => onTestimonial({ name: item.name, video: item.video!, photo: item.photo })}
                      aria-label={`Lire le témoignage de ${item.name}`}
                    >
                      <Icon name="play" size={16} />
                    </button>
                  )}
                  {item.duration && <span className="tst-duration">{item.duration}</span>}
                </div>
                <div className="tst-body">
                  <blockquote className="tst-quote">{item.quote}</blockquote>
                  <p className="tst-person"><strong>{item.name}</strong><span>{item.domain}</span></p>
                  <span className="tst-stars" aria-label="5 étoiles">
                    {[0, 1, 2, 3, 4].map(star => <Icon key={star} name="star" size={10} filled />)}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="hm-journal-block" aria-label="Carnet d’évolution">
          <div className="hm-block-head">
            <span className="hm-eyebrow">CARNET D’ÉVOLUTION</span>
            <button type="button" className="hm-journal-all" onClick={onJournal}>Tout voir</button>
          </div>
          <div className="hm-journal-card">
            {latest.map(note => (
              <button type="button" className="hm-journal-row" key={note.id} onClick={onJournal}>
                <span className="hm-journal-date">{shortDate(note.date)}</span>
                <span className="hm-journal-copy">
                  <strong>{note.text}</strong>
                  <em>{domainLabel(note.domain)} · {domainCoach(note.domain)}</em>
                </span>
              </button>
            ))}
          </div>
        </section>
      </main>
    </div>
  )
}

function Evolution() {
  return (
    <div className="u3-screen evl-evolution">
      <main className="u3-scroll u3-page">
        <header className="evl-head">
          <span className="u3-eyebrow">VOTRE PARCOURS</span>
          <h1>Évolution</h1>
          <p>Ce qui avance, sans note ni classement.</p>
        </header>

        <section className="evl-rings-card" aria-label="Progression">
          <Rings />
          <p className="evl-rings-note">Moyenne de vos quatre domaines sur le programme.</p>
        </section>

        <section className="evl-block" aria-label="Vos domaines">
          <div className="hm-block-head">
            <span className="hm-eyebrow">VOS DOMAINES</span>
          </div>
          <div className="evl-domains">
            {DOMAIN_TILES.map(tile => (
              <article className="evl-domain" key={tile.id}>
                <span className="evl-domain-name">{tile.label}</span>
                <strong className="evl-domain-value">{tile.value}<em>%</em></strong>
                <span className="evl-domain-info">{tile.infos[0]}</span>
                <span className="evl-domain-info">{tile.infos[1]}</span>
                <span className="evl-domain-coach">Avec {tile.coaches}</span>
              </article>
            ))}
          </div>
        </section>

        <section className="evl-block" aria-label="Mon équipe">
          <div className="hm-block-head">
            <span className="hm-eyebrow">MON ÉQUIPE</span>
          </div>
          <div className="evl-team">
            {TEAM.map(member => (
              <article className="evl-person" key={member.coach.id}>
                <img src={member.coach.photo} alt="" />
                <strong>{surname(member.coach.name)}</strong>
                <em>{member.role}</em>
              </article>
            ))}
          </div>
        </section>
      </main>
    </div>
  )
}

function Carnet({ notes, onAdd }: { notes: EvoliaNote[]; onAdd: () => void }) {
  return (
    <div className="u3-screen evl-journal">
      <main className="u3-scroll u3-page">
        <header className="u3-page-head">
          <div>
            <span className="u3-eyebrow">VOTRE CARNET</span>
            <h1>Carnet.</h1>
          </div>
        </header>
        <p className="evl-lead">Vos mots, sans analyse automatique. Vous seul décidez de ce que votre équipe lit.</p>

        <div className="evl-notes">
          {notes.map(note => (
            <article className="evl-note" key={note.id}>
              <span className="evl-note-date">{shortDate(note.date)}</span>
              <div>
                <strong>{note.text}</strong>
                <em>{domainLabel(note.domain)} · {domainCoach(note.domain)}</em>
              </div>
            </article>
          ))}
        </div>

        <button type="button" className="evl-secondary" onClick={onAdd}>Ajouter une note</button>
      </main>
    </div>
  )
}

function Settings({ name, code, email, onExit, onEdit, onLegal, onData, onTheme, theme }: {
  name: string
  code: string
  email: string
  onExit: () => void
  onEdit: () => void
  onLegal: (key: 'cgu' | 'privacy' | 'mentions') => void
  onData: (key: 'export' | 'delete') => void
  onTheme: () => void
  theme: 'dark' | 'light'
}) {
  return (
    <div className="u3-screen evl-settings">
      <main className="u3-scroll u3-page">
        <header className="evl-id">
          <div>
            <span className="u3-eyebrow">VOTRE ESPACE</span>
            <h1>{name}</h1>
            <p>Programme EVOLIA · {PROGRAM_MONTHS} mois</p>
          </div>
          <button type="button" className="evl-edit" onClick={onEdit}>Modifier</button>
        </header>

        <section className="evl-program" aria-label="Votre programme">
          <span className="u3-eyebrow">PROGRAMME EVOLIA</span>
          <dl>
            <div><dt>Statut</dt><dd><span className="evl-status">Actif</span></dd></div>
            <div><dt>Identifiant</dt><dd className="is-mono">{code || 'EVOL-0000-00'}</dd></div>
            <div><dt>Référente</dt><dd>Camille Durand</dd></div>
            <div><dt>Prise en charge</dt><dd>Assurance maladie · dossier 74-221 908</dd></div>
            <div><dt>Échéance</dt><dd>12 juin 2027</dd></div>
          </dl>
          <p className="evl-program-foot"><Icon name="shield" size={11} /> Accès nominatif{email ? ` · ${email}` : ''}</p>
        </section>

        <section className="evl-block" aria-label="Réglages">
          <span className="evl-section">Réglages</span>
          <div className="evl-card">
            <button type="button" className="evl-row" onClick={onTheme}>
              <span className="evl-row-main"><Icon name="moon" size={15} /><span><strong>Apparence</strong><em>Thème de l’application</em></span></span>
              <span className="evl-row-value">{theme === 'dark' ? 'Sombre' : 'Clair'}</span>
            </button>
            <button type="button" className="evl-row" onClick={onEdit}>
              <span className="evl-row-main"><Icon name="user" size={15} /><span><strong>Mon profil</strong><em>Nom affiché dans l’application</em></span></span>
              <span className="evl-row-value">{surname(name)}</span>
            </button>
          </div>
        </section>

        <section className="evl-block" aria-label="Informations légales">
          <span className="evl-section">Informations légales</span>
          <div className="evl-card">
            <button type="button" className="evl-row" onClick={() => onLegal('cgu')}>
              <span className="evl-row-main"><Icon name="file" size={15} /><span><strong>Conditions générales</strong><em>Accès et séances du programme</em></span></span>
              <Icon name="chevron-right" size={13} />
            </button>
            <button type="button" className="evl-row" onClick={() => onLegal('privacy')}>
              <span className="evl-row-main"><Icon name="shield" size={15} /><span><strong>Politique de confidentialité</strong><em>Données de santé et hébergement UE</em></span></span>
              <Icon name="chevron-right" size={13} />
            </button>
            <button type="button" className="evl-row" onClick={() => onLegal('mentions')}>
              <span className="evl-row-main"><Icon name="file" size={15} /><span><strong>Mentions légales</strong><em>Éditeur et hébergeur</em></span></span>
              <Icon name="chevron-right" size={13} />
            </button>
          </div>
        </section>

        <section className="evl-block" aria-label="Mes données">
          <span className="evl-section">Mes données</span>
          <div className="evl-card">
            <button type="button" className="evl-row" onClick={() => onData('export')}>
              <span className="evl-row-main"><Icon name="file" size={15} /><span><strong>Exporter mes données</strong><em>Un fichier lisible, envoyé à votre adresse</em></span></span>
              <Icon name="chevron-right" size={13} />
            </button>
            <button type="button" className="evl-row is-danger" onClick={() => onData('delete')}>
              <span className="evl-row-main"><Icon name="trash" size={15} /><span><strong>Supprimer mes données</strong><em>Effacement sous 30 jours</em></span></span>
              <Icon name="chevron-right" size={13} />
            </button>
          </div>
        </section>

        <button type="button" className="evl-secondary evl-logout" onClick={onExit}>Se déconnecter</button>
        <p className="evl-foot">Connexion chiffrée · données de santé hébergées en UE</p>
      </main>
    </div>
  )
}

/* ------------------------------------------------------------
   Application
   ------------------------------------------------------------ */

export function EvoliaApp({ code = '', email = '', onExit }: {
  code?: string
  email?: string
  onExit: () => void
}) {
  const { name, setName, theme, setTheme } = useStore()
  const [screen, setScreen] = useState<Screen>('home')
  const [accessCode] = useState(() => {
    if (code) {
      try { window.localStorage.setItem(PROGRAM_CODE_KEY, code) } catch { /* stockage indisponible */ }
      return code
    }
    try { return window.localStorage.getItem(PROGRAM_CODE_KEY) ?? '' } catch { return '' }
  })
  /* Le carnet est propre à l’accès nominatif : deux comptes ne partagent rien. */
  const notesKey = `${NOTES_KEY}:${accessCode || 'local'}`
  const [notes, setNotes] = useState<EvoliaNote[]>(() => readNotes(notesKey))
  const [sheet, setSheet] = useState<null | 'note' | 'session' | 'name' | 'cgu' | 'privacy' | 'mentions' | 'export' | 'delete'>(null)
  const [video, setVideo] = useState<{ name: string; video: string; photo: string } | null>(null)
  const [draftName, setDraftName] = useState(name)
  const [toast, setToast] = useState<string | null>(null)
  const toastTimer = useRef<number | null>(null)

  useEffect(() => {
    try { window.localStorage.setItem(notesKey, JSON.stringify(notes)) } catch { /* stockage indisponible */ }
  }, [notes, notesKey])

  const notify = (message: string) => {
    setToast(message)
    if (toastTimer.current) window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(null), 2600)
  }

  const open = (next: Screen) => {
    haptic('select')
    setScreen(next)
  }

  const addNote = (text: string, domain: SpecDomainId) => {
    const note: EvoliaNote = { id: `n-${Date.now()}`, date: todayIso(), domain, text }
    setNotes(current => [note, ...current])
    setSheet(null)
    haptic('success')
    notify('Note ajoutée à votre carnet.')
  }

  const legal = sheet && LEGAL_TEXTS[sheet as string]

  return (
    <div className="phone u3 evl-app">
      {screen === 'home' && (
        <Home
          name={name || 'Alex'}
          notes={notes}
          onSession={() => { haptic('light'); setSheet('session') }}
          onJournal={() => open('carnet')}
          onTestimonial={item => { haptic('light'); setVideo(item) }}
        />
      )}
      {screen === 'evolution' && <Evolution />}
      {screen === 'carnet' && (
        <Carnet notes={notes} onAdd={() => { haptic('light'); setSheet('note') }} />
      )}
      {screen === 'settings' && (
        <Settings
          name={name || 'Alex'}
          code={accessCode}
          email={email}
          theme={theme}
          onTheme={() => { haptic('select'); setTheme(theme === 'dark' ? 'light' : 'dark') }}
          onEdit={() => { setDraftName(name || 'Alex'); setSheet('name') }}
          onLegal={key => { haptic('light'); setSheet(key) }}
          onData={key => { haptic('light'); setSheet(key) }}
          onExit={onExit}
        />
      )}

      <nav className="u3-nav u3-nav5" aria-label="Navigation principale">
        <button type="button" className={'u3-nav-btn' + (screen === 'home' ? ' is-on' : '')} onClick={() => open('home')} aria-label="Accueil" aria-current={screen === 'home' ? 'page' : undefined}>
          <Icon name="home" size={20} strokeWidth={1.7} />
          <span className="u3-nav-label">Accueil</span>
        </button>
        <button type="button" className={'u3-nav-btn' + (screen === 'evolution' ? ' is-on' : '')} onClick={() => open('evolution')} aria-label="Évolution" aria-current={screen === 'evolution' ? 'page' : undefined}>
          <Icon name="evol-ring" size={20} strokeWidth={1.7} />
          <span className="u3-nav-label">Évolution</span>
        </button>
        <button type="button" className="u3-cam-btn" onClick={() => { haptic('light'); setSheet('note') }} aria-label="Ajouter au carnet">
          <span><Icon name="camera" size={21} strokeWidth={1.7} /></span>
        </button>
        <button type="button" className={'u3-nav-btn' + (screen === 'carnet' ? ' is-on' : '')} onClick={() => open('carnet')} aria-label="Carnet" aria-current={screen === 'carnet' ? 'page' : undefined}>
          <Icon name="file" size={20} strokeWidth={1.7} />
          <span className="u3-nav-label">Carnet</span>
        </button>
        <button type="button" className={'u3-nav-btn' + (screen === 'settings' ? ' is-on' : '')} onClick={() => open('settings')} aria-label="Réglages" aria-current={screen === 'settings' ? 'page' : undefined}>
          <Icon name="gear" size={20} strokeWidth={1.7} />
          <span className="u3-nav-label">Réglages</span>
        </button>
      </nav>

      {sheet === 'note' && <NoteSheet onClose={() => setSheet(null)} onSave={addNote} />}

      {sheet === 'session' && (
        <EvoliaSheet label="PROCHAIN RENDEZ-VOUS" title="Point de parcours" onClose={() => setSheet(null)}>
          <div className="evl-session-who">
            <img src={NEXT_SESSION.coach.photo} alt="" />
            <div>
              <strong>{NEXT_SESSION.coach.name}</strong>
              <em>Référente du parcours</em>
            </div>
          </div>
          <dl className="evl-session-meta">
            <div><dt>Date</dt><dd>{NEXT_SESSION.date} · {NEXT_SESSION.time}</dd></div>
            <div><dt>Format</dt><dd>{NEXT_SESSION.format} · {NEXT_SESSION.duration} min</dd></div>
            <div><dt>Motif</dt><dd>{NEXT_SESSION.title}</dd></div>
          </dl>
          <p className="evl-sheet-note">Le lien de visio s’ouvre 10 minutes avant. Aucun paiement n’est demandé.</p>
          <button type="button" className="evl-secondary" onClick={() => setSheet(null)}>Fermer</button>
        </EvoliaSheet>
      )}

      {video && (
        <EvoliaSheet label="TÉMOIGNAGE" title={`Témoignage de ${video.name}`} onClose={() => setVideo(null)}>
          <video className="evl-video" src={video.video} poster={video.photo} controls autoPlay playsInline />
          <button type="button" className="evl-secondary" onClick={() => setVideo(null)}>Fermer</button>
        </EvoliaSheet>
      )}

      {sheet === 'name' && (
        <EvoliaSheet label="VOTRE PROFIL" title="Modifier mon nom" onClose={() => setSheet(null)}>
          <label className="evl-field">
            <span>Nom affiché</span>
            <input
              value={draftName}
              onChange={event => setDraftName(event.target.value)}
              placeholder="Votre nom"
              autoFocus
            />
          </label>
          <button
            type="button"
            className="evl-primary"
            disabled={!draftName.trim()}
            onClick={() => {
              if (!draftName.trim()) return
              setName(draftName.trim())
              setSheet(null)
              haptic('success')
              notify('Nom mis à jour.')
            }}
          >
            Enregistrer
          </button>
          <button type="button" className="evl-secondary" onClick={() => setSheet(null)}>Annuler</button>
        </EvoliaSheet>
      )}

      {legal && (
        <EvoliaSheet label={legal.label} title={legal.title} onClose={() => setSheet(null)}>
          {legal.paragraphs.map(paragraph => <p className="evl-legal" key={paragraph}>{paragraph}</p>)}
          <button type="button" className="evl-secondary" onClick={() => setSheet(null)}>Fermer</button>
        </EvoliaSheet>
      )}

      {sheet === 'export' && (
        <EvoliaSheet label="MES DONNÉES" title="Exporter mes données" onClose={() => setSheet(null)}>
          <p className="evl-legal">Un fichier lisible regroupe vos notes de carnet et les informations de votre programme. Il est envoyé à votre adresse de rattachement{email ? ` (${email})` : ''}.</p>
          <button
            type="button"
            className="evl-primary"
            onClick={() => { setSheet(null); notify('Export préparé. Vous recevrez le fichier par e-mail.') }}
          >
            Recevoir mon export
          </button>
          <button type="button" className="evl-secondary" onClick={() => setSheet(null)}>Annuler</button>
        </EvoliaSheet>
      )}

      {sheet === 'delete' && (
        <EvoliaSheet label="MES DONNÉES" title="Supprimer mes données" onClose={() => setSheet(null)}>
          <p className="evl-legal">La suppression efface vos notes et vos informations de parcours sous 30 jours. Votre référente est prévenue pour maintenir votre accompagnement.</p>
          <button
            type="button"
            className="evl-primary"
            onClick={() => { setSheet(null); notify('Demande enregistrée. Votre référente vous contactera.') }}
          >
            Demander la suppression
          </button>
          <button type="button" className="evl-secondary" onClick={() => setSheet(null)}>Annuler</button>
        </EvoliaSheet>
      )}

      {toast && <div className="evl-toast" role="status">{toast}</div>}
    </div>
  )
}
