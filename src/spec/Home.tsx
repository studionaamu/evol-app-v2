import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from '../Icon'
import { Avatar } from '../bits'
import { QUOTES } from '../data'
import { useStore } from '../store'
import {
  SPEC_DOMAINS, SPEC_NEXT_SESSION, SPEC_NOTIFICATIONS, SPEC_TESTIMONIALS,
  type SpecDomainId, type SpecNotification, type SpecSession,
} from './data'
import { QuickEntrySheet } from './QuickEntry'

/* ============================================================
   ACCUEIL — quatre blocs essentiels, style éditorial aéré
   ============================================================ */

const domainIcon = (id: SpecDomainId) =>
  id === 'sport' ? 'activity' : id === 'nutrition' ? 'heart' : id === 'mental' ? 'sparkle' : 'grid'

const formatNoteDate = (iso: string) => {
  const date = new Date(iso + 'T12:00:00')
  return date.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }).replace('.', '')
}

/* ---- citation aléatoire, bordures quasi invisibles ---- */
export function QuoteCard() {
  const [quoteIdx, setQuoteIdx] = useState(() => Math.floor(Math.random() * QUOTES.length))
  const quote = QUOTES[quoteIdx]
  return (
    <section className="home-quote">
      <p key={quoteIdx}>{quote.text}</p>
      <div className="home-quote-foot">
        <span>— {quote.src}</span>
        <button
          onClick={() => setQuoteIdx((quoteIdx + 1 + Math.floor(Math.random() * (QUOTES.length - 1))) % QUOTES.length)}
          aria-label="Nouvelle citation"
        >
          <Icon name="refresh" size={14} />
        </button>
      </div>
    </section>
  )
}

/* ---- prochaine séance : rejoindre en un tap ---- */
export function SessionCard({ session = SPEC_NEXT_SESSION, onExplore }: {
  session?: SpecSession | null
  onExplore?: () => void
}) {
  const [open, setOpen] = useState(false)
  const [joined, setJoined] = useState(false)
  if (!session) {
    return (
      <section className="home-session home-session-empty">
        <span className="home-session-ico"><Icon name="calendar" size={16} /></span>
        <div className="home-session-copy">
          <span>PROCHAINE SÉANCE</span>
          <strong>Aucune séance planifiée pour le moment.</strong>
          <em>Choisissez le rythme qui vous convient.</em>
        </div>
        <button className="home-session-empty-link" onClick={onExplore}>Explorer les coachs <Icon name="arrow-right" size={13} /></button>
      </section>
    )
  }
  const remote = session.format !== 'Présentiel'
  return (
    <>
      <section className="home-session">
        <div className="home-session-top">
          <span className="home-session-ico"><Icon name={remote ? 'video' : 'location'} size={16} /></span>
          <div className="home-session-copy">
            <span>PROCHAINE SÉANCE</span>
            <strong>{session.title}</strong>
            <em>{session.date} · {session.time} · {session.coach}</em>
          </div>
          <span className={'home-session-format ' + session.format.toLowerCase()}>{session.format}</span>
        </div>
        <button className="home-session-cta" onClick={() => setOpen(true)}>
          <span>{remote ? 'Rejoindre la visio' : 'Voir le lieu'}</span>
          <Icon name={remote ? 'video' : 'location'} size={15} />
        </button>
      </section>

      {open && createPortal((
        <div className="spec-sheet-backdrop" onClick={() => setOpen(false)}>
          <div className="spec-sheet session-sheet" onClick={e => e.stopPropagation()}>
            <div className="spec-sheet-handle" />
            <div className="session-sheet-head">
              <span className="home-session-format">{session.format}</span>
              <button className="icon-btn" onClick={() => setOpen(false)} aria-label="Fermer"><Icon name="close" size={16} /></button>
            </div>
            <h2>{session.title}</h2>
            <p className="session-sheet-meta"><Icon name="calendar" size={13} /> {session.date} · {session.time} · 35 min</p>
            <p className="session-sheet-meta"><Icon name={remote ? 'video' : 'location'} size={13} /> {session.place}</p>
            {joined ? (
              <div className="session-joined"><Icon name="check" size={14} /> Vous êtes dans la salle. Votre coach vous attend.</div>
            ) : (
              <button className="btn btn-primary session-sheet-cta" onClick={() => setJoined(true)}>
                <Icon name={remote ? 'video' : 'location'} size={15} />
                <span>{remote ? 'Rejoindre la visio' : 'Voir le lieu'}</span>
              </button>
            )}
            <button className="spec-skip" onClick={() => setOpen(false)}>Fermer</button>
          </div>
        </div>
      ), document.body)}
    </>
  )
}

/* ---- témoignages : carrousel éditorial mono-carte ---- */
export function Testimonials({ title = 'Témoignages' }: { title?: string }) {
  const railRef = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(0)

  const scrollTo = (index: number) => {
    const rail = railRef.current
    const card = rail?.children[index] as HTMLElement | undefined
    if (!rail || !card) return
    rail.scrollTo({ left: card.offsetLeft - rail.offsetLeft, behavior: 'smooth' })
    setActive(index)
  }

  const trackActive = () => {
    const rail = railRef.current
    if (!rail) return
    const cards = Array.from(rail.children) as HTMLElement[]
    let nearest = 0
    let distance = Number.POSITIVE_INFINITY
    cards.forEach((card, index) => {
      const next = Math.abs(card.offsetLeft - rail.offsetLeft - rail.scrollLeft)
      if (next < distance) { distance = next; nearest = index }
    })
    setActive(nearest)
  }

  return (
    <section className="home-section">
      <div className="home-section-head">
        <h2>{title}</h2>
        <span>{active + 1} / {SPEC_TESTIMONIALS.length}</span>
      </div>
      <div
        className="home-testimonials home-testimonials-editorial"
        ref={railRef}
        onScroll={trackActive}
        tabIndex={0}
        aria-label="Témoignages inspirants"
      >
        {SPEC_TESTIMONIALS.map(item => (
          <article className="home-testimonial home-testimonial-editorial" key={item.name}>
            <strong className="home-testimonial-result">{item.result}</strong>
            <p className="home-testimonial-quote">« {item.text} »</p>
            <div className="home-testimonial-signature">
              <Avatar hue="28" initials={item.name.slice(0, 1)} photo={item.photo} size={28} />
              <span className="home-testimonial-name">{item.name}</span>
              <span className="home-testimonial-domain">{item.domain}</span>
            </div>
          </article>
        ))}
      </div>
      <div className="home-testimonial-pagination" aria-label="Choisir un témoignage">
        {SPEC_TESTIMONIALS.map((item, index) => (
          <button
            key={item.name}
            className={'home-testimonial-mark' + (active === index ? ' on' : '')}
            onClick={() => scrollTo(index)}
            aria-label={`Témoignage ${index + 1} : ${item.name}`}
            aria-current={active === index ? 'true' : undefined}
          />
        ))}
      </div>
    </section>
  )
}

/* ---- liste de notifications directement sur l’accueil ---- */
export function HomeNotifications({ onAction, onOpenAll, empty = false }: {
  onAction: (item: SpecNotification) => void
  onOpenAll: () => void
  empty?: boolean
}) {
  if (empty) return null
  return (
    <section className="home-notifs" aria-label="Notifications récentes">
      <div className="home-section-head">
        <h2>Notifications</h2>
        <button className="home-notif-all" onClick={onOpenAll}>
          Tout voir <Icon name="arrow-right" size={12} />
        </button>
      </div>
      <div className="home-notif-list home-notif-inline">
        {SPEC_NOTIFICATIONS.map(item => (
          <button
            className={'home-notif' + (item.fresh ? ' new' : '')}
            key={item.id}
            onClick={() => onAction(item)}
          >
            <span className="home-notif-ico"><Icon name={item.icon} size={16} /></span>
            <div><strong>{item.title}</strong><span>{item.text}</span></div>
            {item.fresh ? <i className="home-notif-dot" /> : <Icon name="chevron-right" size={14} />}
          </button>
        ))}
      </div>
    </section>
  )
}

/* ---- notifications actionnables ---- */
export function NotificationsSheet({ open, onClose, onAction }: {
  open: boolean
  onClose: () => void
  onAction: (item: SpecNotification) => void
}) {
  if (!open) return null
  return createPortal((
    <div className="spec-sheet-backdrop" onClick={onClose}>
      <div className="spec-sheet home-notif-sheet" onClick={e => e.stopPropagation()}>
        <div className="spec-sheet-handle" />
        <div className="spec-sheet-top">
          <span>NOTIFICATIONS</span>
          <button className="icon-btn" onClick={onClose} aria-label="Fermer"><Icon name="close" size={16} /></button>
        </div>
        <div className="home-notif-list">
          {SPEC_NOTIFICATIONS.map(item => (
            <button
              className={'home-notif' + (item.fresh ? ' new' : '')}
              key={item.id}
              onClick={() => { onClose(); onAction(item) }}
            >
              <span className="home-notif-ico"><Icon name={item.icon} size={16} /></span>
              <div><strong>{item.title}</strong><span>{item.text}</span></div>
              {item.fresh ? <i className="home-notif-dot" /> : <Icon name="chevron-right" size={14} />}
            </button>
          ))}
        </div>
        <button className="spec-skip" onClick={onClose}>Fermer</button>
      </div>
    </div>
  ), document.body)
}

/* ---- carnet d’évolution (bloc d’accueil) ---- */
export function JournalBlock({ onQuick, empty = false }: { onQuick?: () => void; empty?: boolean }) {
  const { carnetNotes: notes, addCarnetNote, setEmptyPreview } = useStore()
  const [draft, setDraft] = useState('')
  const [domain, setDomain] = useState<SpecDomainId>('sport')
  const [saved, setSaved] = useState(false)
  const [composing, setComposing] = useState(false)
  const [open, setOpen] = useState(false)
  const today = new Date().toISOString().slice(0, 10)
  const sortedNotes = useMemo(() => empty ? [] : [...notes].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3), [notes, empty])
  const showEmpty = (empty || notes.length === 0) && !composing

  useEffect(() => {
    if (composing) document.querySelector<HTMLTextAreaElement>('.home-note-form textarea')?.focus()
  }, [composing])

  useEffect(() => {
    if (!saved) return
    const timer = window.setTimeout(() => setSaved(false), 2600)
    return () => window.clearTimeout(timer)
  }, [saved])

  const addNote = () => {
    const text = draft.trim()
    if (!text) return
    if (empty) setEmptyPreview(false)
    addCarnetNote({ date: today, domain, text })
    setDraft('')
    setSaved(true)
  }

  return (
    <section className={'home-journal' + (open ? ' open' : '')}>
      <div className="home-section-head home-journal-head">
        <button className="home-journal-toggle" onClick={() => setOpen(value => !value)} aria-expanded={open} aria-controls="home-journal-body">
          <span className="home-journal-title">Carnet d’évolution</span>
          <span className="home-journal-count">{empty || notes.length === 0 ? 0 : notes.length} entrées</span>
          <Icon name="chevron-right" size={14} />
        </button>
        {onQuick && !showEmpty && <button className="home-journal-quick" onClick={onQuick}><Icon name="plus" size={12} /> Saisir</button>}
      </div>

      {open && <div id="home-journal-body">
      <div className="home-journal-list">
        {!showEmpty && sortedNotes.map(note => (
          <article className="home-note" key={note.id}>
            <div className="home-note-meta">
              <span className="home-note-domain"><Icon name={domainIcon(note.domain)} size={11} /> {SPEC_DOMAINS.find(d => d.id === note.domain)?.label}</span>
              <time>{formatNoteDate(note.date)}</time>
            </div>
            <p>{note.text}</p>
          </article>
        ))}
        {showEmpty && (
          <div className="home-empty home-empty-action">
            <span className="home-empty-ico"><Icon name="edit" size={18} /></span>
            <p>Votre carnet est prêt pour vos premières notes.</p>
            <button className="btn btn-soft sm" onClick={() => setComposing(true)}>
              <Icon name="edit" size={13} /><span>Écrire une note</span>
            </button>
          </div>
        )}
      </div>

      {!showEmpty && <div className="home-note-form">
        <textarea
          value={draft}
          onChange={e => setDraft(e.target.value)}
          placeholder="Qu’avez-vous remarqué aujourd’hui ?"
          rows={2}
          maxLength={240}
        />
        <div className="home-note-domains">
          {SPEC_DOMAINS.map(item => (
            <button
              key={item.id}
              className={'home-domain-chip' + (domain === item.id ? ' on' : '')}
              onClick={() => setDomain(item.id)}
              aria-pressed={domain === item.id}
            >
              {item.shortLabel}
            </button>
          ))}
        </div>
        <button className="btn btn-primary home-note-save" disabled={!draft.trim()} onClick={addNote}>
          <Icon name="plus" size={15} /><span>Ajouter au carnet</span>
        </button>
      </div>}
      </div>}

      {saved && createPortal(
        <div className="v1-checkin-toast" role="status"><Icon name="check" size={13} /><span>Note ajoutée à votre carnet.</span></div>,
        document.body,
      )}
    </section>
  )
}

export function HomeSpec({ onOpenMessages, onOpenEcosystem, onOpenExplorer }: {
  onOpenMessages?: (coachId: string) => void
  onOpenEcosystem?: () => void
  onOpenExplorer?: () => void
}) {
  const { name, nextSession, emptyPreview } = useStore()
  const [notifOpen, setNotifOpen] = useState(false)
  const [quickOpen, setQuickOpen] = useState(false)
  const [quickSaved, setQuickSaved] = useState(false)

  useEffect(() => {
    if (!quickSaved) return
    const timer = window.setTimeout(() => setQuickSaved(false), 2600)
    return () => window.clearTimeout(timer)
  }, [quickSaved])

  const onAction = (item: SpecNotification) => {
    if (item.action === 'message' && item.coachId) onOpenMessages?.(item.coachId)
    else if (item.action === 'ecosystem') onOpenEcosystem?.()
    else if (item.action === 'session') {
      document.querySelector('.home-session')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      window.setTimeout(() => document.querySelector<HTMLButtonElement>('.home-session-cta')?.click(), 220)
    } else onOpenEcosystem?.()
  }

  return (
    <>
      <div className="tab-page home-page">
        <header className="home-head">
          <div>
            <p className="home-hello">Bonjour <span className="sig-name">{name}</span></p>
            <span className="home-date">{new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}</span>
          </div>
          <div className="home-head-actions">
            <button className="home-quick" onClick={() => setQuickOpen(true)} aria-label="Ouvrir la saisie rapide">
              <Icon name="plus" size={14} /><span>Saisir</span>
            </button>
            <button className="home-bell" onClick={() => setNotifOpen(true)} aria-label="Notifications">
              <Icon name="bell" size={19} />
              <i />
            </button>
          </div>
        </header>

        <QuoteCard />
        <HomeNotifications empty={emptyPreview} onAction={onAction} onOpenAll={() => setNotifOpen(true)} />
        <SessionCard session={emptyPreview ? null : nextSession} onExplore={onOpenExplorer} />
        <Testimonials title="Témoignages inspirants" />
        <JournalBlock empty={emptyPreview} onQuick={() => setQuickOpen(true)} />
      </div>

      <NotificationsSheet open={notifOpen} onClose={() => setNotifOpen(false)} onAction={onAction} />
      <QuickEntrySheet open={quickOpen} onClose={() => setQuickOpen(false)} onSaved={() => setQuickSaved(true)} />
      {quickSaved && createPortal(
        <div className="v1-checkin-toast" role="status"><Icon name="check" size={13} /><span>Saisie enregistrée · radar et coachs à jour.</span></div>,
        document.body,
      )}
    </>
  )
}
