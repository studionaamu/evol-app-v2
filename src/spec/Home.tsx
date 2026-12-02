import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from '../Icon'
import { QUOTES } from '../data'
import { useStore } from '../store'
import {
  SPEC_COACHES, SPEC_DOMAINS, SPEC_EVOLIA_EVENTS, SPEC_EVOLIA_REFERENT, SPEC_NEXT_SESSION,
  type CarnetNote, type SpecDomainId, type SpecEvent, type SpecNotification, type SpecSession,
} from './data'
import { messages } from '../content/messages'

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
    <section className="home-quote home-quote-clean" aria-label={messages.home.randomQuote}>
      <span className="home-quote-mark" aria-hidden>“</span>
      <p key={quoteIdx}>“{quote.text}”</p>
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
          <span>{messages.home.nextSession}</span>
          <strong>{messages.home.noSession}</strong>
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
            <span>{messages.home.nextSession}</span>
            <strong>{session.title}</strong>
            <em>{session.date} · {session.time} · {session.coach}</em>
          </div>
          <span className={'home-session-format ' + session.format.toLowerCase()}>{session.format}</span>
        </div>
        <button className="home-session-cta" onClick={() => setOpen(true)}>
          <span>{remote ? messages.home.join : messages.home.place}</span>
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
                <span>{remote ? messages.home.join : messages.home.place}</span>
              </button>
            )}
            <button className="spec-skip" onClick={() => setOpen(false)}>Fermer</button>
          </div>
        </div>
      ), document.body)}
    </>
  )
}

/* ---- retours d’expérience : témoignages vidéo horizontaux ---- */

const videoAsset = (file: string) => `${import.meta.env.BASE_URL}testimonials/${file}`

type Story = {
  id: string
  name: string
  age: number
  context: string
  tag: string
  poster: string
  video: string
  duration: string
  preview: string
}

const STORIES: Story[] = [
  {
    id: 'julien',
    name: 'Julien',
    age: 38,
    context: 'Architecte',
    tag: 'Sport & Sommeil · 3 mois',
    poster: videoAsset('meditation.jpg'),
    video: videoAsset('meditation.mp4'),
    duration: '0:15',
    preview: 'Je voulais arrêter de culpabiliser chaque semaine chargée. On a calé deux créneaux de 40 minutes, et la montre fait le reste.',
  },
  {
    id: 'sarah',
    name: 'Sarah',
    age: 31,
    context: 'Cheffe de projet',
    tag: 'Nutrition & Organisation · 2 mois',
    poster: videoAsset('teacher.jpg'),
    video: videoAsset('teacher.mp4'),
    duration: '0:18',
    preview: 'Compter chaque gramme me prenait la tête. Je photographie mon assiette le midi ; on ajuste le vendredi, sans interdit.',
  },
  {
    id: 'nadia',
    name: 'Nadia',
    age: 46,
    context: 'Reprise progressive',
    tag: 'Programme EVOLIA · 6 mois',
    poster: videoAsset('yoga.jpg'),
    video: videoAsset('yoga.mp4'),
    duration: '0:14',
    preview: 'Après huit mois d’arrêt, je redoutais la reprise. Le cadre était clair dès le début : qui voyait quoi, et à quel rythme on avançait.',
  },
]

export function Testimonials({ title = messages.home.testimonials }: { title?: string }) {
  const railRef = useRef<HTMLDivElement>(null)
  const videoRefs = useRef<Record<string, HTMLVideoElement | null>>({})
  const [active, setActive] = useState(0)
  const [playing, setPlaying] = useState<string | null>(null)

  const scrollTo = (index: number) => {
    const rail = railRef.current
    const card = rail?.children[index] as HTMLElement | undefined
    if (!rail || !card) return
    rail.scrollTo({ left: card.offsetLeft, behavior: 'smooth' })
    setActive(index)
  }

  const trackActive = () => {
    const rail = railRef.current
    if (!rail) return
    const origin = rail.getBoundingClientRect().left
    const cards = Array.from(rail.children) as HTMLElement[]
    let nearest = 0
    let distance = Number.POSITIVE_INFINITY
    cards.forEach((card, index) => {
      const next = Math.abs(card.getBoundingClientRect().left - origin)
      if (next < distance) { distance = next; nearest = index }
    })
    setActive(nearest)
  }

  const togglePlay = (story: Story) => {
    const video = videoRefs.current[story.id]
    if (!video) return
    if (playing === story.id) {
      video.pause()
      setPlaying(null)
      return
    }
    for (const [id, item] of Object.entries(videoRefs.current)) {
      if (id !== story.id) item?.pause()
    }
    const started = video.play()
    if (started) started.then(() => setPlaying(story.id)).catch(() => setPlaying(null))
  }

  return (
    <section className="home-stories home-video-stories" aria-labelledby="home-stories-title">
      <div className="home-stories-head">
        <h2 id="home-stories-title">{title}</h2>
        <span>Témoignages vidéo</span>
      </div>
      <div
        className="home-video-rail"
        ref={railRef}
        onScroll={trackActive}
        tabIndex={0}
        aria-label="Témoignages vidéo, défilement horizontal"
      >
        {STORIES.map(story => {
          const isPlaying = playing === story.id
          return (
            <article className="home-video-card" key={story.id} aria-label={`Témoignage vidéo de ${story.name}`}>
              <div
                className="home-video-frame"
                role="button"
                tabIndex={0}
                aria-label={`${isPlaying ? 'Mettre en pause' : 'Lire'} le témoignage de ${story.name}`}
                onClick={() => togglePlay(story)}
                onKeyDown={event => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault()
                    togglePlay(story)
                  }
                }}
              >
                <video
                  ref={element => { videoRefs.current[story.id] = element }}
                  src={story.video}
                  poster={story.poster}
                  muted
                  playsInline
                  loop
                  preload="metadata"
                />
                <span className="home-video-shade" />
                <span className="home-video-badge"><Icon name="play" size={10} /> Témoignage vidéo · {story.duration}</span>
                <span className={'home-video-play' + (isPlaying ? ' playing' : '')}>
                  <Icon name={isPlaying ? 'pause' : 'play'} size={21} />
                </span>
              </div>
              <div className="home-video-copy">
                <div className="home-video-person">
                  <strong>{story.name}, {story.age} ans</strong>
                  <span>{story.context} · {story.tag}</span>
                </div>
                <p>« {story.preview} »</p>
              </div>
            </article>
          )
        })}
      </div>
      <div className="home-story-pagination" aria-label="Choisir un témoignage">
        {STORIES.map((story, index) => (
          <button
            key={story.id}
            className={'home-story-indicator' + (active === index ? ' on' : '')}
            onClick={() => scrollTo(index)}
            aria-label={`Témoignage ${index + 1} : ${story.name}`}
            aria-current={active === index ? 'true' : undefined}
          />
        ))}
      </div>
    </section>
  )
}

/* ---- événements : mes rendez-vous et les prochaines dates ---- */
export function HomeEvents() {
  const [events, setEvents] = useState<SpecEvent[]>(SPEC_EVOLIA_EVENTS)
  const [tab, setTab] = useState<'mine' | 'upcoming'>('mine')
  const mine = events.filter(event => event.joined)
  const upcoming = events.filter(event => !event.joined)
  const shown = tab === 'mine' ? mine : upcoming
  const toggle = (id: string) => setEvents(current => current.map(event => event.id === id ? { ...event, joined: !event.joined } : event))

  const card = (event: SpecEvent, joined: boolean) => (
    <article className={'home-event-card' + (joined ? ' is-joined' : '')} key={event.id}>
      <div className="home-event-media">
        <img src={event.cover} alt="" loading="lazy" />
        <span className="home-event-mode"><Icon name={event.mode === 'Visio' ? 'video' : 'location'} size={11} /> {event.mode}</span>
      </div>
      <div className="home-event-copy">
        <span className="home-event-date">{event.date}</span>
        <strong>{event.title}</strong>
        <span className="home-event-place">{event.place}</span>
        {joined
          ? <span className="home-event-state"><Icon name="check" size={11} /> Inscrit·e</span>
          : <button className="home-event-join" onClick={() => toggle(event.id)}>S’inscrire <Icon name="arrow-right" size={12} /></button>}
      </div>
    </article>
  )

  return (
    <section className="home-events" aria-labelledby="home-events-title">
      <div className="home-section-head">
        <h2 id="home-events-title">Événements</h2>
        <span>{mine.length} inscription{mine.length > 1 ? 's' : ''}</span>
      </div>
      <div className="evol-event-tabs home-events-tabs" role="tablist" aria-label="Vos événements">
        <button role="tab" aria-selected={tab === 'mine'} className={tab === 'mine' ? 'on' : ''} onClick={() => setTab('mine')}>
          Mes événements <em>{mine.length}</em>
        </button>
        <button role="tab" aria-selected={tab === 'upcoming'} className={tab === 'upcoming' ? 'on' : ''} onClick={() => setTab('upcoming')}>
          À venir <em>{upcoming.length}</em>
        </button>
      </div>
      <div className="home-event-rail" aria-label={tab === 'mine' ? 'Mes événements, défilement horizontal' : 'Événements à venir, défilement horizontal'}>
        {shown.map(event => card(event, tab === 'mine'))}
        {shown.length === 0 && (
          <p className="home-event-empty">
            {tab === 'mine' ? 'Aucun événement pour l’instant.' : 'Tous les événements à venir sont déjà dans votre agenda.'}
          </p>
        )}
      </div>
    </section>
  )
}

/* ---- liste de notifications directement sur l’accueil ---- */
export function HomeNotifications({ items, onAction, onOpenAll, empty = false }: {
  items: SpecNotification[]
  onAction: (item: SpecNotification) => void
  onOpenAll: () => void
  empty?: boolean
}) {
  if (empty || items.length === 0) return null
  return (
    <section className="home-notifs" aria-label="Notifications récentes">
      <div className="home-section-head">
        <h2>Notifications</h2>
        <button className="home-notif-all" onClick={onOpenAll}>
          Tout voir <Icon name="arrow-right" size={12} />
        </button>
      </div>
      <div className="home-notif-list home-notif-inline">
        {items.map(item => (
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
export function NotificationsSheet({ open, items, onClose, onAction }: {
  open: boolean
  items: SpecNotification[]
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
          {items.map(item => (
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
          {items.length === 0 && <p className="home-empty">Aucune notification pour le moment.</p>}
        </div>
        <button className="spec-skip" onClick={onClose}>Fermer</button>
      </div>
    </div>
  ), document.body)
}

/* ---- carnet d’évolution (bloc d’accueil) ---- */
export function LegacyJournalBlock({ onQuick, empty = false }: { onQuick?: () => void; empty?: boolean }) {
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

const VOICE_DEMOS: { domain: SpecDomainId; transcript: string; summary: string[] }[] = [
  {
    domain: 'mental',
    transcript: 'Ce soir, j’ai fait la respiration avant de me coucher et je me suis endormi plus vite. Je me suis réveillé une seule fois, vers trois heures, puis je me suis rendormi.',
    summary: ['Respiration guidée réalisée avant le coucher.', 'Endormissement plus rapide et un seul réveil nocturne.', 'Sommeil ressenti comme plus réparateur ce matin.'],
  },
  {
    domain: 'sport',
    transcript: 'Séance de mobilité terminée ce matin. Les épaules sont plus souples et je n’ai pas eu mal pendant les mouvements. J’ai aussi marché trente minutes après le déjeuner.',
    summary: ['Séance de mobilité terminée sans douleur.', 'Amplitude des épaules en amélioration.', 'Trente minutes de marche après le déjeuner.'],
  },
  {
    domain: 'nutrition',
    transcript: 'J’ai préparé un petit-déjeuner avec des protéines et j’ai tenu jusqu’au déjeuner sans faim. J’ai bu six verres d’eau dans la journée et le dîner était plus léger.',
    summary: ['Petit-déjeuner protéiné tenu jusqu’au déjeuner.', 'Six verres d’eau sur la journée.', 'Dîner plus léger, sans sensation de restriction.'],
  },
]

const formatVoiceTime = (seconds: number) => `0:${String(seconds % 60).padStart(2, '0')}`

export function JournalBlock({ empty = false }: { empty?: boolean }) {
  const { carnetNotes: notes, addCarnetNote, removeCarnetNote, setEmptyPreview, setThreads, program } = useStore()
  const [filter, setFilter] = useState<SpecDomainId | 'all'>('all')
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState('')
  const [summary, setSummary] = useState('')
  const [domain, setDomain] = useState<SpecDomainId>('mental')
  const [saved, setSaved] = useState(false)
  const [recording, setRecording] = useState(false)
  const [secs, setSecs] = useState(0)
  const [transcribing, setTranscribing] = useState(false)
  const [voiceMode, setVoiceMode] = useState(false)
  const [detectedDomain, setDetectedDomain] = useState<SpecDomainId | null>(null)
  const [shared, setShared] = useState<string | null>(null)
  const [lastAdded, setLastAdded] = useState<string | null>(null)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const voiceIndex = useRef(0)
  const today = new Date().toISOString().slice(0, 10)

  const sortedNotes = useMemo(() => [...(empty ? [] : notes)]
    .filter(note => filter === 'all' || note.domain === filter)
    .sort((a, b) => b.date.localeCompare(a.date)), [notes, filter, empty])

  useEffect(() => () => { if (timerRef.current) clearInterval(timerRef.current) }, [])
  useEffect(() => {
    if (!saved && !shared) return
    const timer = window.setTimeout(() => { setSaved(false); setShared(null); setLastAdded(null) }, 5000)
    return () => window.clearTimeout(timer)
  }, [saved, shared])

  const startRecording = () => {
    if (recording) return
    setOpen(true)
    setRecording(true)
    setVoiceMode(false)
    setDetectedDomain(null)
    setSecs(0)
    setDraft('')
    setSummary('')
    timerRef.current = setInterval(() => setSecs(value => value + 1), 1000)
  }

  const finishRecording = () => {
    if (!recording) return
    setRecording(false)
    if (timerRef.current) clearInterval(timerRef.current)
    setTranscribing(true)
    const demo = VOICE_DEMOS[voiceIndex.current % VOICE_DEMOS.length]
    voiceIndex.current += 1
    window.setTimeout(() => {
      setDraft(demo.transcript)
      setSummary(demo.summary.join('\n'))
      setDomain(demo.domain)
      setDetectedDomain(demo.domain)
      setVoiceMode(true)
      setTranscribing(false)
      setSecs(0)
    }, 1100)
  }

  const addNote = () => {
    const text = draft.trim()
    if (!text) return
    if (empty) setEmptyPreview(false)
    const id = `note-${Date.now()}`
    addCarnetNote({
      id,
      date: today,
      domain,
      text,
      summary: summary.split('\n').map(item => item.trim()).filter(Boolean),
      transcription: voiceMode,
      source: voiceMode ? 'voice' : 'manual',
    })
    setLastAdded(id)
    setDraft('')
    setSummary('')
    setVoiceMode(false)
    setDetectedDomain(null)
    setSaved(true)
  }

  const shareNote = (note: CarnetNote) => {
    const coach = program ? SPEC_EVOLIA_REFERENT : SPEC_COACHES[note.domain]
    const body = note.summary?.length ? note.summary.join(' · ') : note.text
    const message = { from: 'me' as const, text: `Carnet d’évolution · ${SPEC_DOMAINS.find(item => item.id === note.domain)?.label} — ${body}`, time: 'maintenant' }
    setThreads(current => {
      const existing = current.find(thread => !thread.group && thread.coachId === coach.id)
      if (existing) {
        return current.map(thread => thread.id === existing.id
          ? { ...thread, unread: 0, messages: [...thread.messages, message] }
          : thread)
      }
      return [{ id: `t-${coach.id}`, coachId: coach.id, unread: 0, messages: [message] }, ...current]
    })
    setShared(note.id)
  }

  return (
    <section className={'home-journal home-journal-advanced' + (open ? ' open' : '')}>
      <div className="home-section-head home-journal-head">
        <button className="home-journal-toggle" onClick={() => setOpen(value => !value)} aria-expanded={open} aria-controls="home-journal-body">
          <span className="home-journal-title">Carnet d’évolution</span>
          <span className="home-journal-count">{empty ? 0 : notes.length} entrées</span>
          <Icon name="chevron-right" size={14} />
        </button>
        <div className="home-journal-actions">
          {open && (
            <button className="home-journal-mic" onClick={recording ? finishRecording : startRecording} aria-label={recording ? 'Terminer l’enregistrement' : messages.home.record}>
              <Icon name={recording ? 'check' : 'mic'} size={13} />
              <span>{recording ? messages.home.finish : messages.home.record}</span>
            </button>
          )}
        </div>
      </div>

      {open && <div id="home-journal-body">
        <div className="home-journal-filters" aria-label="Filtrer le carnet par domaine">
          <button className={filter === 'all' ? 'on' : ''} onClick={() => setFilter('all')}>Tous</button>
          {SPEC_DOMAINS.map(item => (
            <button key={item.id} className={filter === item.id ? 'on' : ''} onClick={() => setFilter(item.id)}>{item.shortLabel}</button>
          ))}
        </div>

        {recording && (
          <div className="journal-recording" role="status" aria-live="polite">
            <div className="journal-recording-head">
              <span className="journal-recording-dot" /> <strong>Enregistrement en cours</strong>
              <time>{formatVoiceTime(secs)}</time>
            </div>
            <div className="journal-wave" aria-hidden>
              {Array.from({ length: 18 }, (_, index) => <i key={index} style={{ animationDelay: `${-index * .08}s` }} />)}
            </div>
            <button className="btn btn-primary journal-stop" onClick={finishRecording}><Icon name="check" size={14} /><span>Terminer</span></button>
          </div>
        )}

        {transcribing && (
          <div className="journal-transcribing" role="status" aria-live="polite">
            <span className="journal-transcribing-orb" /> <strong>EVA transcrit la note…</strong>
            <small>Synthèse factuelle et tag du domaine en cours.</small>
          </div>
        )}

        <div className="home-journal-list">
          {sortedNotes.map(note => (
            <article className="home-note home-note-rich" key={note.id}>
              <div className="home-note-meta">
                <span className="home-note-domain"><Icon name={domainIcon(note.domain)} size={11} /> {SPEC_DOMAINS.find(d => d.id === note.domain)?.label}</span>
                <time>{formatNoteDate(note.date)}</time>
              </div>
              {note.transcription && <span className="journal-eva-badge"><Icon name="sparkle" size={10} /> Transcription EVA</span>}
              <p>{note.text}</p>
              {note.summary && note.summary.length > 0 && (
                <div className="journal-note-summary">
                  <span>Synthèse EVA</span>
                  <ul>{note.summary.map((item, index) => <li key={index}>{item}</li>)}</ul>
                </div>
              )}
              <button className="journal-share" onClick={() => shareNote(note)}>
                <Icon name="send" size={11} /> Partager à mon coach
              </button>
            </article>
          ))}
          {sortedNotes.length === 0 && (
            <p className="home-empty">Aucune entrée dans ce domaine pour l’instant.</p>
          )}
        </div>

        <div className="home-note-form journal-compose">
          {voiceMode && detectedDomain && (
            <div className="journal-detected"><Icon name="sparkle" size={11} /> Domaine détecté · {SPEC_DOMAINS.find(item => item.id === detectedDomain)?.label}</div>
          )}
          <textarea
            value={draft}
            onChange={e => setDraft(e.target.value)}
            placeholder={voiceMode ? 'Relire ou modifier la transcription…' : 'Écrire une note, ou dicter avec le micro…'}
            rows={3}
            maxLength={600}
            aria-label="Note du carnet"
          />
          {voiceMode && (
            <div className="journal-summary-edit">
              <span><Icon name="sparkle" size={11} /> Synthèse EVA · éditable</span>
              <textarea value={summary} onChange={e => setSummary(e.target.value)} rows={3} aria-label="Synthèse EVA" />
            </div>
          )}
          <div className="home-note-domains">
            {SPEC_DOMAINS.map(item => (
              <button key={item.id} className={'home-domain-chip' + (domain === item.id ? ' on' : '')} onClick={() => setDomain(item.id)} aria-pressed={domain === item.id}>
                {item.shortLabel}
              </button>
            ))}
          </div>
          <button className="btn btn-primary home-note-save" disabled={!draft.trim()} onClick={addNote}>
            <Icon name={voiceMode ? 'check' : 'plus'} size={15} /><span>{voiceMode ? 'Enregistrer la note transcrite' : 'Ajouter au carnet'}</span>
          </button>
        </div>
      </div>}

      {saved && createPortal(
        <div className="v1-checkin-toast" role="status">
          <Icon name="check" size={13} /><span>{messages.home.noteSaved}</span>
          {lastAdded && <button className="toast-undo" onClick={() => { removeCarnetNote(lastAdded); setSaved(false); setLastAdded(null) }}>{messages.home.undo}</button>}
        </div>,
        document.body,
      )}
      {shared && createPortal(
        <div className="v1-checkin-toast" role="status"><Icon name="send" size={13} /><span>Synthèse partagée avec votre coach dans Messages.</span></div>,
        document.body,
      )}
    </section>
  )
}

export function HomeSpec({ onOpenMessages, onOpenEcosystem, onOpenExplorer, onOpenSettings }: {
  onOpenMessages?: (coachId: string) => void
  onOpenEcosystem?: () => void
  onOpenExplorer?: () => void
  onOpenSettings?: () => void
}) {
  const { name, nextSession, emptyPreview, notifications, dismissNotification } = useStore()
  const [notifOpen, setNotifOpen] = useState(false)

  const onAction = (item: SpecNotification) => {
    dismissNotification(item.id)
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
            <p className="home-hello">{messages.common.hello} <span className="sig-name">{name}</span></p>
            <span className="home-date">{new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}</span>
          </div>
          <div className="home-head-actions">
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
        <HomeNotifications items={notifications} onAction={onAction} onOpenAll={() => setNotifOpen(true)} />
        <SessionCard session={emptyPreview ? null : nextSession} onExplore={onOpenExplorer} />
        <HomeEvents />
        <Testimonials />
        <JournalBlock empty={emptyPreview} />
      </div>

      <NotificationsSheet open={notifOpen} items={notifications} onClose={() => setNotifOpen(false)} onAction={onAction} />
    </>
  )
}
