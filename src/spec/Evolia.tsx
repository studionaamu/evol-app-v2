import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from '../Icon'
import { useStore } from '../store'
import { JournalBlock, NotificationsSheet, QuoteCard, SessionCard, Testimonials } from './Home'
import {
  PROGRAM_INTERLOCUTORS, PROGRAM_TIMELINE, PROGRAM_TIMELINE_12, SPEC_EVOLIA_EVENTS, SPEC_EVOLIA_REFERENT,
  SPEC_NEXT_SESSION, type SpecEvent, type SpecNotification,
} from './data'
import { messages } from '../content/messages'

/* ============================================================
   ACCUEIL EVOLIA — suivi de parcours, événements et repères
   ============================================================ */

function EvoliaProgramSheet({ months, onClose }: { months: 6 | 12; onClose: () => void }) {
  const [peopleOpen, setPeopleOpen] = useState(false)
  const peopleRef = useRef<HTMLDivElement>(null)
  const referent = SPEC_EVOLIA_REFERENT
  const timeline = months === 12 ? PROGRAM_TIMELINE_12 : PROGRAM_TIMELINE

  useEffect(() => {
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener('keydown', onKey)
    }
  }, [onClose])

  useEffect(() => {
    if (peopleOpen) peopleRef.current?.scrollIntoView({ block: 'nearest' })
  }, [peopleOpen])

  return createPortal(
    <div className="spec-sheet-backdrop evol-path-backdrop" onClick={onClose} role="presentation">
      <div className="evol-path-sheet" role="dialog" aria-modal="true" aria-labelledby="evol-path-title" onClick={event => event.stopPropagation()}>
        <div className="evol-path-handle" />
        <div className="evol-path-top">
          <span className="evol-path-kicker"><Icon name="shield" size={11} /> PROGRAMME EVOLIA</span>
          <button className="evol-path-close" onClick={onClose} aria-label="Fermer le parcours"><Icon name="close" size={16} /></button>
        </div>

        <h2 id="evol-path-title">Votre parcours,<br />en un coup d’œil.</h2>
        <p className="evol-path-lede">{referent.name}, votre référente, coordonne les séances et les points de suivi. Vous gardez la main sur ce qui est partagé.</p>

        <div className="evol-path-meta">
          <div><span>Durée</span><strong>{months} mois</strong></div>
          <div><span>Référente</span><strong>{referent.firstName}</strong></div>
          <div><span>Suivi</span><strong>Coordonné</strong></div>
        </div>

        <div className="evol-path-section-head">
          <span>VOS GRANDES ÉTAPES</span>
          <em>{timeline.length} étapes clés</em>
        </div>
        <div className="evol-path-timeline">
          {timeline.map((item, index) => (
            <div className="evol-path-step" key={item.month + item.title}>
              <span className="evol-path-dot">{String(index + 1).padStart(2, '0')}</span>
              <div>
                <em>{item.month}</em>
                <strong>{item.title}</strong>
                <p>{item.text}</p>
              </div>
            </div>
          ))}
        </div>

        <button className="evol-path-people-toggle" onClick={() => setPeopleOpen(value => !value)} aria-expanded={peopleOpen}>
          <span><Icon name="users" size={16} /><strong>{messages.program.interlocutors}</strong></span>
          <Icon name="chevron-right" size={15} />
        </button>
        {peopleOpen && (
          <div className="evol-path-people" ref={peopleRef}>
            {PROGRAM_INTERLOCUTORS.map(item => (
              <article key={item.role}>
                <div className="evol-path-person-top">
                  <strong>{item.role}</strong>
                  <em>{item.name}</em>
                </div>
                <p>{item.sees}</p>
                <small><Icon name="lock" size={10} /> {item.scope}</small>
              </article>
            ))}
          </div>
        )}

        <button className="btn btn-primary evol-path-done" onClick={onClose}>J’ai compris</button>
      </div>
    </div>,
    document.body,
  )
}

export function EvoliaHome({ onOpenMessages, onOpenEcosystem, onOpenSettings, months = 6 }: {
  onOpenMessages?: (coachId: string) => void
  onOpenEcosystem?: () => void
  onOpenSettings?: () => void
  months?: 6 | 12
}) {
  const { name, emptyPreview, notifications, dismissNotification } = useStore()
  const [events, setEvents] = useState<SpecEvent[]>(SPEC_EVOLIA_EVENTS)
  const [eventTab, setEventTab] = useState<'mine' | 'all'>('mine')
  const [notifOpen, setNotifOpen] = useState(false)
  const [programOpen, setProgramOpen] = useState(false)

  const handleNotification = (item: SpecNotification) => {
    dismissNotification(item.id)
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
          <button className="evol-program-pill" onClick={() => setProgramOpen(true)} aria-haspopup="dialog">
            EVOLIA · {months} mois <Icon name="chevron-right" size={11} />
          </button>
          <button className="home-bell" onClick={() => setNotifOpen(true)} aria-label={messages.common.notifications}>
            <Icon name="bell" size={19} />
            {notifications.length > 0 && <i />}
          </button>
          <button className="home-bell home-settings" onClick={onOpenSettings} aria-label="Profil et réglages">
            <Icon name="gear" size={18} />
          </button>
        </div>
      </header>

      <QuoteCard />

      {/* notifications visibles et actionnables */}
      {notifications.length > 0 && (
        <section className="evol-notifs">
          <div className="home-section-head">
            <h2>{messages.common.notifications}</h2>
            <span>{notifications.filter(n => n.fresh).length} nouvelles</span>
          </div>
          <div className="home-notif-list">
            {notifications.map(item => (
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
      )}

      <section className="home-section" id="evol-events">
        <div className="home-section-head">
          <h2>Événements</h2>
          <span>{mine.length} inscription{mine.length > 1 ? 's' : ''}</span>
        </div>
        <div className="evol-event-tabs" role="tablist" aria-label="Événements">
          <button role="tab" aria-selected={eventTab === 'mine'} className={eventTab === 'mine' ? 'on' : ''} onClick={() => setEventTab('mine')}>
            Mes événements <em>{mine.length}</em>
          </button>
          <button role="tab" aria-selected={eventTab === 'all'} className={eventTab === 'all' ? 'on' : ''} onClick={() => setEventTab('all')}>
            À venir <em>{available.length}</em>
          </button>
        </div>
        <div className="evol-events">
          {eventTab === 'mine'
            ? mine.map(event => (
                <article className="evol-event" key={event.id}>
                  <img className="evol-event-cover" src={event.cover} alt="" loading="lazy" />
                  <div className="evol-event-copy">
                    <strong>{event.title}</strong>
                    <span>{event.date} · {event.place}</span>
                  </div>
                  <span className="evol-event-badge"><Icon name="check" size={11} /> Inscrit·e</span>
                  <button className="evol-event-btn" onClick={() => toggleEvent(event.id)}>Se désinscrire</button>
                </article>
              ))
            : available.map(event => (
                <article className="evol-event" key={event.id}>
                  <img className="evol-event-cover" src={event.cover} alt="" loading="lazy" />
                  <div className="evol-event-copy">
                    <strong>{event.title}</strong>
                    <span>{event.date} · {event.place}</span>
                  </div>
                  <button className="evol-event-btn on" onClick={() => toggleEvent(event.id)}>S’inscrire</button>
                </article>
              ))}
          {eventTab === 'mine' && mine.length === 0 && <p className="home-empty">Aucun événement pour l’instant.</p>}
          {eventTab === 'all' && available.length === 0 && <p className="home-empty">Vous êtes inscrit·e à tous les événements à venir.</p>}
        </div>
      </section>

      <SessionCard
        session={emptyPreview ? null : { ...SPEC_NEXT_SESSION, coachId: 'camille', coach: 'Camille', title: 'Point de parcours', format: 'Distanciel', place: 'Visio sécurisée Evolia' }}
        onExplore={onOpenEcosystem}
      />

      <Testimonials />

      <JournalBlock empty={emptyPreview} />

      <NotificationsSheet open={notifOpen} items={notifications} onClose={() => setNotifOpen(false)} onAction={handleNotification} />
      {programOpen && <EvoliaProgramSheet months={months} onClose={() => setProgramOpen(false)} />}
    </div>
  )
}
