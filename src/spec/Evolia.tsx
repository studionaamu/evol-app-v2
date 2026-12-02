import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from '../Icon'
import { useStore } from '../store'
import { JournalBlock, QuoteCard, SessionCard } from './Home'
import { SPEC_EVOLIA_EVENTS, SPEC_NOTIFICATIONS, SPEC_NEXT_SESSION, type SpecEvent, type SpecNotification } from './data'
import { QuickEntrySheet } from './QuickEntry'
import { messages } from '../content/messages'

/* ============================================================
   ACCUEIL EVOLIA — suivi de parcours, événements et repères
   ============================================================ */

export function EvoliaHome({ onOpenMessages, onOpenEcosystem, months = 6 }: {
  onOpenMessages?: (coachId: string) => void
  onOpenEcosystem?: () => void
  months?: 6 | 12
}) {
  const { name, emptyPreview } = useStore()
  const [events, setEvents] = useState<SpecEvent[]>(SPEC_EVOLIA_EVENTS)
  const [quickOpen, setQuickOpen] = useState(false)
  const [quickSaved, setQuickSaved] = useState(false)

  useEffect(() => {
    if (!quickSaved) return
    const timer = window.setTimeout(() => setQuickSaved(false), 2600)
    return () => window.clearTimeout(timer)
  }, [quickSaved])

  const handleNotification = (item: SpecNotification) => {
    if (item.action === 'message' && item.coachId) onOpenMessages?.(item.coachId)
    else if (item.action === 'ecosystem') onOpenEcosystem?.()
    else if (item.action === 'events') document.getElementById('evol-events')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    else {
      document.querySelector('.home-session')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      window.setTimeout(() => document.querySelector<HTMLButtonElement>('.home-session-cta')?.click(), 220)
    }
  }

  const toggleEvent = (id: string) => {
    setEvents(current => current.map(event => event.id === id ? { ...event, joined: !event.joined } : event))
  }

  const mine = events.filter(event => event.joined)
  const available = events.filter(event => !event.joined)

  return (
    <div className="tab-page home-page evol-home">
      <header className="home-head">
        <div>
          <p className="home-hello">{messages.common.hello} <span className="sig-name">{name}</span></p>
          <span className="home-date">{new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}</span>
        </div>
        <div className="home-head-actions">
          <button className="home-quick" onClick={() => setQuickOpen(true)} aria-label="Ouvrir la saisie rapide">
            <Icon name="plus" size={14} /><span>Saisir</span>
          </button>
          <span className="evol-program-pill">EVOLIA · {months} mois</span>
        </div>
      </header>

      <QuoteCard />

      {/* notifications visibles et actionnables */}
      <section className="evol-notifs">
        <div className="home-section-head">
          <h2>{messages.common.notifications}</h2>
          <span>{SPEC_NOTIFICATIONS.filter(n => n.fresh).length} nouvelles</span>
        </div>
        <div className="home-notif-list">
          {SPEC_NOTIFICATIONS.map(item => (
            <button
              className={'home-notif' + (item.fresh ? ' new' : '')}
              key={item.id}
              onClick={() => handleNotification(item)}
            >
              <span className="home-notif-ico"><Icon name={item.icon} size={16} /></span>
              <div><strong>{item.title}</strong><span>{item.text}</span></div>
              <Icon name="chevron-right" size={14} />
            </button>
          ))}
        </div>
      </section>

      <SessionCard
        session={emptyPreview ? null : { ...SPEC_NEXT_SESSION, coachId: 'camille', coach: 'Camille', title: 'Point de parcours', format: 'Distanciel', place: 'Visio sécurisée Evolia' }}
        onExplore={onOpenEcosystem}
      />

      <section className="home-section" id="evol-events">
        <div className="home-section-head">
          <h2>Mes événements</h2>
          <span>{mine.length} inscription{mine.length > 1 ? 's' : ''}</span>
        </div>
        <div className="evol-events">
          {mine.map(event => (
            <article className="evol-event" key={event.id}>
              <div className="evol-event-copy">
                <strong>{event.title}</strong>
                <span>{event.date} · {event.place}</span>
              </div>
              <span className="evol-event-badge"><Icon name="check" size={11} /> Inscrit·e</span>
              <button className="evol-event-btn" onClick={() => toggleEvent(event.id)}>Se désinscrire</button>
            </article>
          ))}
          {mine.length === 0 && <p className="home-empty">Aucun événement pour l’instant.</p>}
        </div>

        <div className="home-section-head evol-events-head">
          <h2>Les événements</h2>
          <span>À venir</span>
        </div>
        <div className="evol-events">
          {available.map(event => (
            <article className="evol-event" key={event.id}>
              <div className="evol-event-copy">
                <strong>{event.title}</strong>
                <span>{event.date} · {event.place}</span>
              </div>
              <button className="evol-event-btn on" onClick={() => toggleEvent(event.id)}>S’inscrire</button>
            </article>
          ))}
          {available.length === 0 && <p className="home-empty">Vous êtes inscrit·e à tous les événements à venir.</p>}
        </div>
      </section>

      <JournalBlock empty={emptyPreview} onQuick={() => setQuickOpen(true)} />

      <QuickEntrySheet open={quickOpen} onClose={() => setQuickOpen(false)} onSaved={() => setQuickSaved(true)} program />
      {quickSaved && createPortal(
        <div className="v1-checkin-toast" role="status"><Icon name="check" size={13} /><span>Saisie enregistrée · radar et coachs à jour.</span></div>,
        document.body,
      )}
    </div>
  )
}
