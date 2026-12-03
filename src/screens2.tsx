import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from './Icon'
import { Avatar } from './bits'
import { useStore } from './store'
import { COACHES, type Coach, type Message, type Thread } from './data'
import { EXPLORER_COACHES, coachProfile, explorerDomain } from './spec/explorerData'
import { readCarnetNotes, specDomainLabel, type SpecSession } from './spec/data'
import { messages } from './content/messages'
import { formatDayLong, slotTime } from './date'

const NEXT_BY_COACH: Record<string, string> = {
  camille: 'jeu. 4 déc. · 09:30',
  marc: 'jeu. 3 déc. · 18:00',
  nora: 'ven. 4 déc. · 12:30',
  elodie: 'lun. 7 déc. · 17:00',
  karim: 'mar. 8 déc. · 14:00',
  helene: 'mer. 9 déc. · 11:00',
}

/* =====================================================
   APPELS — audio & visio (spotlight) — partagé coaché / coach
   ===================================================== */

export type CallKind = 'audio' | 'video'

export function CallScreen({ kind, name, photo, hue, initials, group, onEnd }: {
  kind: CallKind
  name: string
  photo?: string
  hue: string
  initials: string
  group?: NonNullable<Thread['group']>
  onEnd: () => void
}) {
  const [secs, setSecs] = useState(2)
  const [camOff, setCamOff] = useState(false)
  const [micOff, setMicOff] = useState(false)
  useEffect(() => {
    const t = setInterval(() => setSecs(s => s + 1), 1000)
    return () => clearInterval(t)
  }, [])
  const mm = String(Math.floor(secs / 60)).padStart(2, '0')
  const ss = String(secs % 60).padStart(2, '0')
  const isVideo = kind === 'video'
  const members = group?.memberIds
    .map(id => coachProfile(id))
    .filter((c): c is Coach => Boolean(c)) ?? []

  return (
    <div className="call-screen">
      <div className="call-bg" aria-hidden />

      <button className="call-back" onClick={onEnd} aria-label="Quitter l'appel">
        <Icon name="chevron-left" size={18} /><span>Quitter</span>
      </button>

      {isVideo && (
        <div className={'video-stage' + (camOff ? ' dimmed' : '')}>
          <span className="vf-live"><i /> EN DIRECT · {mm}:{ss}</span>
          <div className="call-avs">
            {members.length > 0
              ? <div className="group-av head">{members.slice(0, 2).map(c => <Avatar key={c.id} hue={c.hue} initials={c.initials} photo={c.photo} size={44} />)}</div>
              : <Avatar hue={hue} initials={initials} photo={photo} size={104} ring />}
          </div>
          <strong style={{ fontFamily: 'var(--disp)', fontSize: 17 }}>{name}</strong>
          <span style={{ fontSize: 11.5, color: 'rgba(242,241,236,0.6)' }}>{camOff ? 'Camera du coach coupée' : 'Spotlight · caméra du coach'}</span>
          <span className="pip">Vous</span>
        </div>
      )}

      <div className={'call-id ' + (isVideo ? 'low' : 'mid')} style={isVideo ? undefined : { flex: 1, justifyContent: 'center' }}>
        {!isVideo && (
          <div className="call-avs">
            {members.length > 0
              ? <div className="group-av head">{members.slice(0, 2).map(c => <Avatar key={c.id} hue={c.hue} initials={c.initials} photo={c.photo} size={44} />)}</div>
              : <Avatar hue={hue} initials={initials} photo={photo} size={104} ring />}
          </div>
        )}
        <strong>{name}</strong>
        <span>{isVideo ? 'Séance · visio spotlight · ' : 'Appel audio · '}{mm}:{ss}</span>
      </div>
      <div className="wave-bars live" aria-hidden><i /><i /><i /><i /><i /><i /></div>

      <div className="call-controls">
        <button className={'ctl-btn' + (micOff ? ' off' : '')} onClick={() => setMicOff(v => !v)} aria-label="Micro"><Icon name="mic" size={21} /></button>
        {isVideo
          ? <button className={'ctl-btn' + (camOff ? ' off' : '')} onClick={() => setCamOff(v => !v)} aria-label="Caméra"><Icon name="video" size={21} /></button>
          : <button className="ctl-btn" aria-label="Haut-parleur"><Icon name="phone" size={21} /></button>}
        <button className="ctl-btn end" onClick={onEnd} aria-label="Terminer l'appel"><Icon name="phone" size={21} /></button>
      </div>
    </div>
  )
}

/* =====================================================
   COACH PROFILE — vidéo, contenu gratuit, reviews, booking + Stripe
   ===================================================== */

export function CoachScreen({ coach, onBack, onBooked, onChat }: {
  coach: Coach
  onBack: () => void
  onBooked: () => void
  onChat: () => void
}) {
  const { program, bookSession } = useStore()
  const [slot, setSlot] = useState<string | null>(null)
  const [days, setDays] = useState<number | null>(null)
  const [bookingOpen, setBookingOpen] = useState(false)

  const dayList = useMemo(() => {
    const out: { d: number; wd: string; full: string }[] = []
    const base = new Date()
    for (let i = 0; i <= 6; i++) {
      const d = new Date(base); d.setDate(base.getDate() + i)
      out.push({
        d: d.getDate(),
        wd: d.toLocaleDateString('fr-FR', { weekday: 'narrow' }),
        full: formatDayLong(d),
      })
    }
    return out
  }, [])
  const chosenDay = dayList.find(item => item.d === days) ?? dayList[0]
  const isToday = chosenDay.full === formatDayLong(new Date())
  const now = new Date()
  const nowTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
  const visibleSlots = coach.slots.filter(item => {
    if (/^aujourd/i.test(item)) return isToday && slotTime(item) >= nowTime
    if (/^demain/i.test(item)) return !isToday
    return !isToday || slotTime(item) >= nowTime
  })

  return (
    <div className="coach-screen">
      <div className="coach-hero" >
        <img className="hero-photo" src={coach.photo} alt={coach.name} />
        <div className="hero-shade" />
        <button className="icon-btn on-art" onClick={onBack} aria-label="Retour"><Icon name="chevron-left" size={19} /></button>
        <div className="hero-foot">
          <h1>{coach.name}</h1>
          <p>{coach.role}</p>
          <div className="hero-meta">
            <span className="rating"><Icon name="star" size={12} /> {coach.rating.toFixed(1).replace('.', ',')} / 5</span>
            <span><Icon name="location" size={12} /> {coach.city}</span>
            <span><Icon name="check" size={12} /> Vérifié</span>
          </div>
        </div>
      </div>

      <div className="coach-body">
        <div className="coach-intro">
          <Avatar hue={coach.hue} initials={coach.initials} photo={coach.photo} size={64} ring />
          <strong>{coach.name}</strong>
          <span className="intro-role"><Icon name="sparkle" size={12} /> {coach.role}</span>
        </div>

        {/* vignette vidéo éditoriale */}
        {coach.video && (
          <button className="video-feature" aria-label={`Lire la vidéo de présentation de ${coach.name}`}>
            <img src={coach.video.thumb} alt="" />
            <span className="vf-shade" />
            <span className="vf-play"><Icon name="play" size={22} /></span>
            <span className="vf-label">Présentation · {coach.video.duration}</span>
          </button>
        )}

        <div className="block-title">Expertises</div>
        <div className="tag-row expertise-tags">
          {coach.tags.map(t => <span className="tag glass-lite expertise-tag" key={t}>{t}</span>)}
          {coach.domains.filter(d => !coach.tags.includes(d)).map(d => (
            <span className="tag glass-lite expertise-tag" key={d}>{d}</span>
          ))}
        </div>

        <div className="block-title">À propos</div>
        <p className="bio">{coach.bio}</p>
        <div className="exp-list">
          {coach.experience.map((e, k) => (
            <div key={k} className="exp"><Icon name="check" size={14} /> {e}</div>
          ))}
        </div>

        <div className="block-title">Témoignages <em>avis des élèves</em></div>
        <div className="reviews">
          {coach.testimonial.map((t, k) => (
            <div className="review glass-lite testimonial-card" key={k}>
              <div className="review-top">
                <span className="stars">{'★'.repeat(5)}</span>
                <strong>{t.author}</strong>
              </div>
              <p>« {t.text} »</p>
            </div>
          ))}
        </div>

        <div className="block-title">Offert par {coach.name.split(' ')[0]}</div>
        <div className="freelist">
          {coach.freeContent.map((f, k) => (
            <button className="free-item" key={k}>
              <span className="free-kind">{f.kind}</span>
              <span className="free-title">{f.title}</span>
              <span className="free-dur">{f.duration}</span>
              <Icon name="play" size={14} />
            </button>
          ))}
        </div>

        {/* calendrier interactif */}
        <div className="card booking-card">
          <div className="card-kicker"><Icon name="calendar" size={13} /> RÉSERVER</div>
          <div className="days-row">
            {dayList.map(d => (
              <button key={d.d} className={'day' + ((days ?? chosenDay.d) === d.d ? ' on' : '')} onClick={() => { setDays(d.d); setSlot(null) }}>
                <span>{d.wd}</span><strong>{d.d}</strong>
              </button>
            ))}
          </div>
          {visibleSlots.length > 0 ? (
            <div className="slots">
              {visibleSlots.map(s => (
                <button key={s} className={'slot' + (slot === s ? ' on' : '')} onClick={() => { setSlot(s); setBookingOpen(true) }}>{slotTime(s)}</button>
              ))}
            </div>
          ) : (
            <p className="booking-safety"><Icon name="calendar" size={12} /> Aucun créneau restant aujourd’hui. Choisissez un autre jour.</p>
          )}
          <div className="price-line">
            {!program && <strong>{coach.price} €</strong>}
            <span className="dim">· 45 min · annulation gratuite 24 h avant</span>
          </div>
        </div>

      </div>

      {/* barre d'action flottante en verre, au-dessus du défilement */}
      <div className="coach-ctabar glass-lite">
        <button className="btn btn-glass solid" disabled={!slot} onClick={() => setBookingOpen(true)}>
          <span>{slot ? `Réserver · ${slotTime(slot)}` : 'Choisissez un créneau'}</span><Icon name="lock" size={15} />
        </button>
        <button className="btn btn-glass round-cta" onClick={onChat} aria-label="Envoyer un message">
          <Icon name="chat" size={18} />
        </button>
      </div>
      <div className="stripe-note"><Icon name="lock" size={12} /> Paiement sécurisé · aperçu de démonstration</div>

      {bookingOpen && slot && chosenDay && (
        <BookingTunnel
          coach={coach}
          day={chosenDay.full}
          slot={slot}
          included={program}
          onClose={() => setBookingOpen(false)}
          onConfirmed={session => bookSession(session)}
          onChat={() => { setBookingOpen(false); onChat() }}
          onHome={() => { setBookingOpen(false); onBooked() }}
        />
      )}
    </div>
  )
}

/* =====================================================
   TUNNEL DE RÉSERVATION — 3 étapes depuis Explorer
   ===================================================== */

function BookingTunnel({ coach, day, slot, included, onClose, onConfirmed, onChat, onHome }: {
  coach: Coach
  day: string
  slot: string
  included: boolean
  onClose: () => void
  onConfirmed: (session: SpecSession) => void
  onChat: () => void
  onHome: () => void
}) {
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [mode, setMode] = useState<'Distanciel' | 'Présentiel'>('Distanciel')
  const [dataConsent, setDataConsent] = useState(false)
  const [withdrawalConsent, setWithdrawalConsent] = useState(false)
  const [calendarAdded, setCalendarAdded] = useState(false)

  /* Dès la séance confirmée, le radar de vie prend le relais : le nouvel axe
     apparaît immédiatement, sans objectif tant que la séance n'a pas eu lieu. */
  useEffect(() => {
    if (step !== 3) return
    const timer = window.setTimeout(onHome, 1800)
    return () => window.clearTimeout(timer)
  }, [step, onHome])
  const time = slotTime(slot)
  const domain = explorerDomain(coach) ?? 'votre suivi'
  const service = coach.tags[0] ? `${coach.tags[0]} · séance découverte` : 'Séance découverte'
  const session: SpecSession = {
    coachId: coach.id,
    coach: coach.name.split(' ')[0],
    title: service,
    date: day,
    time,
    format: mode,
    place: mode === 'Distanciel' ? 'Visio sécurisée Evol' : `${coach.city} · zone à 800 m`,
    domainId: (explorerDomain(coach) ?? 'Sport').toLowerCase() as SpecSession['domainId'],
  }

  const confirm = () => {
    if (!dataConsent || !withdrawalConsent) return
    onConfirmed(session)
    setStep(3)
  }

  return createPortal((
    <div className="booking-flow" role="dialog" aria-modal="true" aria-label="Réservation d’une séance">
      <header className="booking-flow-head">
        <button className="icon-btn" onClick={onClose} aria-label="Fermer"><Icon name="close" size={18} /></button>
        <div className="booking-steps" aria-label={`Étape ${step} sur 3`}>
          {[1, 2, 3].map(item => <i key={item} className={item <= step ? 'on' : ''} />)}
        </div>
        <span className="booking-step-label">{step}/3</span>
      </header>

      <div className="booking-flow-body">
        {step === 1 && (
          <>
            <div className="prog-kicker">VOTRE RÉSERVATION</div>
            <h1>Vérifiez votre<br />réservation.</h1>
            <p className="booking-lede">Vérifiez les informations avant de confirmer.</p>

            <section className="booking-summary">
              <div className="booking-summary-top">
                <Avatar hue={coach.hue} initials={coach.initials} photo={coach.photo} size={48} ring />
                <div className="booking-summary-copy"><strong>{coach.name}</strong><span>{coach.role}</span></div>
                <strong className="booking-price">{included ? 'Inclus' : `${coach.price} €`}</strong>
              </div>
              <div className="booking-summary-row"><Icon name="sparkle" size={14} /><span>{service}</span></div>
              <div className="booking-summary-row"><Icon name="calendar" size={14} /><span>{day} · {time}</span></div>
              <div className="booking-summary-row"><Icon name={mode === 'Distanciel' ? 'video' : 'location'} size={14} /><span>{mode === 'Distanciel' ? 'Distanciel · visio sécurisée' : 'Présentiel · zone à 800 m'}</span></div>
            </section>

            <div className="booking-mode" role="group" aria-label="Modalité de la séance">
              {(['Distanciel', 'Présentiel'] as const).map(item => (
                <button key={item} className={mode === item ? 'on' : ''} onClick={() => setMode(item)} aria-pressed={mode === item}>
                  <Icon name={item === 'Distanciel' ? 'video' : 'location'} size={15} />{item}
                </button>
              ))}
            </div>

            {mode === 'Présentiel' ? (
              <div className="booking-zone">
                <div className="booking-zone-map" aria-hidden>
                  <span /><span /><span />
                  <i><Icon name="location" size={14} /></i>
                </div>
                <p><strong>Zone approximative · 800 m</strong><span>{coach.city} · l’adresse exacte est partagée après confirmation.</span></p>
              </div>
            ) : (
              <p className="booking-safety"><Icon name="shield" size={12} /> Lien de visio envoyé après confirmation. Aucun numéro partagé.</p>
            )}

            <button className="btn btn-primary booking-main" onClick={() => setStep(2)}>
              <span>Continuer</span><Icon name="arrow-right" size={16} />
            </button>
          </>
        )}

        {step === 2 && (
          <>
            <div className="prog-kicker">CONSENTEMENTS & VALIDATION</div>
            <h1>Avant de<br />confirmer.</h1>
            <p className="booking-lede">Ce partage concerne uniquement votre suivi {domain.toLowerCase()} avec {coach.name.split(' ')[0]}.</p>

            <label className="booking-consent">
              <input
                type="checkbox"
                checked={dataConsent}
                onChange={event => setDataConsent(event.target.checked)}
              />
              <span className="booking-consent-box">{dataConsent && <Icon name="check" size={12} strokeWidth={2.5} />}</span>
              <span>J’autorise {coach.name.split(' ')[0]} à consulter uniquement mes données <strong>{domain}</strong> (séances, ressenti et objectifs partagés). Mes autres données restent privées.</span>
            </label>

            <label className="booking-consent">
              <input
                type="checkbox"
                checked={withdrawalConsent}
                onChange={event => setWithdrawalConsent(event.target.checked)}
              />
              <span className="booking-consent-box">{withdrawalConsent && <Icon name="check" size={12} strokeWidth={2.5} />}</span>
              <span>Je reconnais que cette prestation commence immédiatement et renonce expressément à mon droit de rétractation de 14 jours, conformément à l’article L221-28 du Code de la consommation.</span>
            </label>

            <div className="booking-total">
              <span>{service}<em>{day} · {time} · {mode}</em></span>
              <strong>{included ? 'Inclus' : `${coach.price} €`}</strong>
            </div>

            <button className="btn btn-primary booking-main" disabled={!dataConsent || !withdrawalConsent} onClick={confirm}>
              <Icon name="lock" size={15} /><span>Confirmer et payer</span>
            </button>
            <button className="booking-back-link" onClick={() => setStep(1)}>Revenir au récapitulatif</button>
          </>
        )}

        {step === 3 && (
          <div className="booking-confirmed">
            <span className="booking-confirmed-ico"><Icon name="check" size={28} strokeWidth={2.2} /></span>
            <div className="prog-kicker">SÉANCE CONFIRMÉE</div>
            <h1>La séance est<br />confirmée.</h1>
            <p className="booking-lede">Votre séance est ajoutée à l’accueil et le fil de discussion avec {coach.name.split(' ')[0]} est prêt dans Messages.</p>
            <section className="booking-summary compact">
              <div className="booking-summary-row"><Icon name="calendar" size={14} /><span>{day} · {time}</span></div>
              <div className="booking-summary-row"><Icon name="sparkle" size={14} /><span>{service}</span></div>
              <div className="booking-summary-row"><Icon name={mode === 'Distanciel' ? 'video' : 'location'} size={14} /><span>{session.place}</span></div>
            </section>
            <button className={'btn btn-soft booking-calendar' + (calendarAdded ? ' added' : '')} onClick={() => setCalendarAdded(true)}>
              <Icon name={calendarAdded ? 'check' : 'calendar'} size={15} />
              <span>{calendarAdded ? 'Ajouté à votre calendrier' : 'Ajouter à mon calendrier'}</span>
            </button>
            <button className="btn btn-primary booking-main" onClick={onChat}>
              <Icon name="chat" size={15} /><span>Ouvrir la conversation</span>
            </button>
            <p className="booking-auto-redirect" role="status">
              <i /> Ouverture de votre radar de vie…
            </p>
            <button className="booking-back-link" onClick={onHome}>Ouvrir mon radar maintenant</button>
          </div>
        )}
      </div>
    </div>
  ), document.body)
}

/* =====================================================
   SYNERGY — liste + création multi-coachs + gestion participants
   ===================================================== */

export function Synergy({ onOpenChat, onExplore }: { onOpenChat: (coachId: string) => void; onExplore?: () => void }) {
  const { threads, setThreads, program, emptyPreview, nextSession } = useStore()
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState<'all' | 'coach' | 'group'>('all')

  /* Tous les fils existants : 1:1 coachs et groupes de séance */
  const shown = useMemo(() => {
    const ql = q.trim().toLowerCase()
    return (emptyPreview ? [] : threads)
      .filter(t => (filter === 'all' ? true : filter === 'group' ? Boolean(t.group) : !t.group))
      .filter(t => {
        if (!ql) return true
        const c = coachProfile(t.coachId)
        const title = (t.group?.name ?? c?.name ?? '').toLowerCase()
        const last = (t.messages[t.messages.length - 1]?.text ?? '').toLowerCase()
        return title.includes(ql) || last.includes(ql)
      })
  }, [threads, q, filter, emptyPreview])

  const unread = shown.reduce((n, t) => n + t.unread, 0)
  const totalUnread = (emptyPreview ? [] : threads).reduce((n, t) => n + t.unread, 0)
  const count = (emptyPreview ? [] : threads).filter(t => !t.group).length
  const markAll = () => setThreads(ts => ts.map(t => ({ ...t, unread: 0 })))

  const threadRow = (t: Thread) => {
    const c = coachProfile(t.coachId) ?? COACHES[0]
    const last = t.messages[t.messages.length - 1]
    const title = t.group?.name ?? c.name
    return (
      <button className={'thread' + (t.unread > 0 ? ' unread' : '')} key={t.id} onClick={() => onOpenChat(t.group ? t.id : t.coachId)}>
        <div className="thread-av">
          {t.group
            ? <div className="group-av">
                {(t.group.students?.length
                  ? t.group.students.map(st => ({ id: st.name, hue: st.hue, initials: st.name.slice(0, 2).toUpperCase(), photo: undefined as string | undefined }))
                  : t.group.memberIds.map(id => {
                      const cc = coachProfile(id) ?? COACHES[0]
                      return { id, hue: cc.hue, initials: cc.initials, photo: cc.photo as string | undefined }
                    })).slice(0, 2).map(f => (
                  <Avatar key={f.id} hue={f.hue} initials={f.initials} photo={f.photo} size={30} />
                ))}
              </div>
            : <Avatar hue={c.hue} initials={c.initials} photo={c.photo} size={count >= 4 ? 40 : 48} />}
          {t.unread > 0 && <span className="badge">{t.unread}</span>}
        </div>
        <div className="thread-info">
          <div className="thread-top">
            <strong>{title}</strong>
            <span className="tag mini">
              {t.group
                ? t.group.students?.length ? `${t.group.students.length + 1} élèves` : `${t.group.memberIds.length} experts`
                : c.domains[0]}
            </span>
            <span>{last?.time}</span>
          </div>
          {!t.group && (
            <span className="thread-next">
              <Icon name="calendar" size={10} />
              {(nextSession.coachId === t.coachId ? `${nextSession.date} · ${nextSession.time}` : NEXT_BY_COACH[t.coachId])
                ? `Prochaine séance · ${nextSession.coachId === t.coachId ? `${nextSession.date} · ${nextSession.time}` : NEXT_BY_COACH[t.coachId]}`
                : 'Aucune séance programmée'}
            </span>
          )}
          <p>
            {last?.from === 'me' && <Icon name="check" size={12} />}
            {last?.from === 'me' ? 'Vous : ' : ''}{last?.text}
          </p>
        </div>
      </button>
    )
  }

  return (
    <div className="tab-page synergy-page msg-immersive">
      <header className="page-head">
        <div>
          <h1>Messages</h1>
        </div>
        {totalUnread > 0 && <span className="tag mini">{totalUnread} non lus</span>}
      </header>

      <div className="search glass-lite">
        <Icon name="search" size={17} />
        <input placeholder="Rechercher une conversation…" value={q} onChange={e => setQ(e.target.value)} />
      </div>

      <div className="msg-filters">
        {threads.length > 4 && ([['all', 'Tous'], ['coach', 'Coachs'], ['group', 'Groupes']] as const).map(([id, label]) => (
          <button key={id} className={'msg-filter' + (filter === id ? ' on' : '')} onClick={() => setFilter(id)}>
            {label}
          </button>
        ))}
        {unread > 0 && <button className="link-btn" style={{ marginLeft: 'auto' }} onClick={markAll}>Tout lire</button>}
      </div>

      {([
        ['', shown.filter(t => !t.group)],
        ['Groupes de coachs', shown.filter(t => t.group?.kind === 'coaches')],
        ['Cours collectifs', shown.filter(t => t.group?.kind === 'class')],
        ['Post-séance', shown.filter(t => t.group?.kind === 'post')],
      ] as const).map(([label, items]) => items.length > 0 && (
        <section className="spec-msg-section" key={label}>
          {label && <div className="card-kicker">{label}</div>}
          <div className={'thread-list' + (count >= 4 ? ' compact' : '')}>
            {items.map(threadRow)}
          </div>
        </section>
      ))}
      {shown.length === 0 && (
        (emptyPreview || threads.length === 0) ? (
          <div className="empty msg-empty-state">
            <span className="msg-empty-ico"><Icon name="chat" size={22} /></span>
            <p>Aucun échange en cours.</p>
            <button className="btn btn-soft sm" onClick={onExplore}>
              <Icon name="compass" size={14} />
              <span>{program ? 'Voir l’équipe EVOLIA' : 'Explorer les coachs'}</span>
            </button>
          </div>
        ) : (
          <div className="empty">
            <Icon name="chat" size={26} />
            <p>Aucune conversation ne correspond.</p>
          </div>
        )
      )}

      <footer className="tab-footer">{messages.messages.privacy}</footer>
    </div>
  )
}

/* =====================================================
   CHAT 1:1 & GROUPE — gestion des participants
   ===================================================== */

export function ChatScreen({ coachId, onBack }: { coachId: string; onBack: () => void }) {
  const { threads, setThreads } = useStore()
  /* coachId peut désigner l'id d'un fil (groupe) ou celui du coach (1:1) */
  const thread = threads.find(t => t.id === coachId) ?? threads.find(t => t.coachId === coachId)
  const [draft, setDraft] = useState('')
  const [managing, setManaging] = useState(false)
  const [safety, setSafety] = useState<'reported' | 'blocked' | null>(null)
  const [notes] = useState(() => readCarnetNotes())
  const [call, setCall] = useState<CallKind | null>(null)
  const endRef = useRef<HTMLDivElement>(null)
  const documentRef = useRef<HTMLInputElement>(null)
  const c = coachProfile(coachId) ?? coachProfile(thread?.coachId ?? '') ?? COACHES[0]
  const group = thread?.group
  const students = group?.students ?? []
  const groupFaces = group
    ? students.length > 0
      ? students.map(s => ({ hue: s.hue, initials: s.name.slice(0, 2).toUpperCase(), photo: undefined as string | undefined }))
      : group.memberIds.map(id => {
          const cc = coachProfile(id) ?? COACHES[0]
          return { hue: cc.hue, initials: cc.initials, photo: cc.photo as string | undefined }
        })
    : []

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [thread?.messages.length])

  const send = () => {
    if (!draft.trim() || !thread) return
    const now = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
    const msg: Message = { from: 'me', text: draft.trim(), time: now }
    setThreads(ts => ts.map(t => t.id === thread.id ? { ...t, messages: [...t.messages, msg] } : t))
    setDraft('')
    /* réponse simulée */
    setTimeout(() => {
      const reply: Message = { from: 'coach', text: 'Bien noté, merci pour ce partage. On en reparle à la prochaine séance.', time: now, author: group ? c.name.split(' ')[0] : undefined }
      setThreads(ts => ts.map(t => t.id === thread.id ? { ...t, messages: [...t.messages, reply] } : t))
    }, 1200)
  }

  const addMember = (id: string) => {
    if (!thread) return
    const nc = coachProfile(id) ?? COACHES[0]
    if (group) {
      setThreads(ts => ts.map(t => t.id === thread.id
        ? { ...t, group: { ...group, memberIds: [...group.memberIds, id] }, messages: [...t.messages, { from: 'me', text: `J'invite ${nc.name} dans cette Synergy pour synchroniser notre suivi.`, time: 'maintenant' }] }
        : t))
    } else {
      /* Conversation 1:1 → Synergy : le coaché crée le pont entre ses intervenants. */
      const first = c.name.split(' ')[0]
      const second = nc.name.split(' ')[0]
      setThreads(ts => ts.map(t => t.id === thread.id
        ? { ...t, group: { name: `Synergy · ${first} × ${second}`, memberIds: [coachId, id] }, messages: [...t.messages, { from: 'me', text: `J'invite ${second} dans cette conversation pour synchroniser notre suivi.`, time: 'maintenant' }] }
        : t))
    }
  }
  const shareNote = (noteId: string) => {
    if (!thread) return
    const note = notes.find(item => item.id === noteId)
    if (!note) return
    const now = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
    setThreads(ts => ts.map(t => t.id === thread.id
      ? { ...t, messages: [...t.messages, { from: 'me', text: `Note du carnet · ${specDomainLabel(note.domain)} — ${note.text}`, time: now }] }
      : t))
    setManaging(false)
  }

  const shareDocument = (file: File) => {
    if (!thread) return
    const now = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
    setThreads(ts => ts.map(t => t.id === thread.id
      ? { ...t, messages: [...t.messages, { from: 'me', text: `Document partagé · ${file.name}`, time: now }] }
      : t))
    setManaging(false)
  }

  const removeMember = (id: string) => {
    if (!thread || !group) return
    if (group.memberIds.length <= 2) return
    const nc = coachProfile(id) ?? COACHES[0]
    setThreads(ts => ts.map(t => t.id === thread.id
      ? { ...t, group: { ...group, memberIds: group.memberIds.filter(m => m !== id) }, messages: [...t.messages, { from: 'me', text: `${nc.name} a été retiré de la Synergy.`, time: 'maintenant' }] }
      : t))
  }

  const candidates = group
    ? EXPLORER_COACHES.filter(x => !group.memberIds.includes(x.id))
    : EXPLORER_COACHES.filter(x => x.id !== coachId)

  if (call) {
    return (
      <CallScreen
        kind={call}
        name={group?.name ?? c.name}
        photo={c.photo}
        hue={c.hue}
        initials={c.initials}
        group={group}
        onEnd={() => setCall(null)}
      />
    )
  }

  return (
    <div className="chat-screen">
      <header className="chat-head chat-head-unified">
        <button className="icon-btn chat-head-back" onClick={onBack} aria-label="Retour aux messages"><Icon name="chevron-left" size={18} /></button>
        <div className="chat-identity">
          {group
            ? <div className="avatar-stack">{groupFaces.slice(0, 2).map((f, k) => (
                <Avatar key={k} hue={f.hue} initials={f.initials} photo={f.photo} size={30} />
              ))}</div>
            : <Avatar hue={c.hue} initials={c.initials} photo={c.photo} size={36} />}
          <div className="chat-identity-copy">
            <strong>{group?.name ?? c.name}</strong>
            <span>
              {students.length > 0
                ? `${students.length + 1} participants`
                : group
                  ? `${group.memberIds.length} participants`
                  : messages.messages.sla}
            </span>
          </div>
        </div>
        <div className="chat-head-actions">
          <button className="chat-head-action" onClick={() => setCall('audio')} aria-label="Appel audio"><Icon name="phone" size={16} /></button>
          <button className="chat-head-action" onClick={() => setCall('video')} aria-label="Appel visio"><Icon name="video" size={16} /></button>
        </div>
      </header>
      {group && <p className="chat-sla">{messages.messages.sla}</p>}

      <div className="chat-body">
        <div className="chat-day">Aujourd’hui</div>
        {thread?.messages.map((m, k) => {
          const mine = m.from === 'me'
          const authorFirst = m.author ?? c.name.split(' ')[0]
          const authorCoach = EXPLORER_COACHES.find(x => x.name.split(' ')[0] === authorFirst) ?? COACHES.find(x => x.name.split(' ')[0] === authorFirst)
          const multiCoach = Boolean(group && /[,&]/.test(authorFirst) && COACHES.some(x => authorFirst.includes(x.name.split(' ')[0])))
          const authorRole = !mine
            ? multiCoach
              ? 'Coachs du groupe'
              : authorCoach?.role ?? (group ? 'Membre du groupe' : c.role)
            : ''
          return (
            <div key={k} className={'chat-line ' + (mine ? 'out' : 'in')}>
              {!mine && (
                <div className="chat-line-author">
                  <strong>{authorFirst}</strong>
                  <span>{authorRole}</span>
                </div>
              )}
              {mine
                ? <div className="chat-out-bubble"><p>{m.text}</p><time>{m.time}</time></div>
                : <div className="chat-in-copy"><p>{m.text}</p><time>{m.time}</time></div>}
            </div>
          )
        })}
        <div ref={endRef} />
      </div>

      <div className="chat-composer-wrap">
        <div className="chat-composer">
          <button className="chat-composer-plus" onClick={() => setManaging(true)} aria-label="Partager une entrée du carnet ou un document">
            <Icon name="plus" size={17} />
          </button>
          <input
            placeholder="Écrire un message…"
            value={draft}
            onChange={e => setDraft(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && send()}
            aria-label="Votre message"
          />
          <button className={'chat-composer-send' + (draft.trim() ? ' ready' : '')} onClick={send} aria-label="Envoyer">
            <Icon name="send" size={16} />
          </button>
        </div>
      </div>

      {managing && (
        <div className="pay-layer" onClick={() => setManaging(false)}>
          <div className="pay-sheet" onClick={e => e.stopPropagation()}>
            <h2 style={{ marginBottom: 4 }}>{group ? 'Participants' : 'Inviter dans cette conversation'}</h2>
            <p style={{ fontSize: 13, color: 'var(--ink-2)', marginBottom: 14 }}>
              {group ? 'Ajoutez ou retirez des intervenants. Vous gardez le contrôle.' : 'Créez un pont entre vos intervenants en les réunissant ici.'}
            </p>
            <div className="chat-share">
              <div className="card-kicker"><Icon name="edit" size={12} /> PARTAGER DANS LA CONVERSATION</div>
              {notes.slice(0, 3).map(note => (
                <button key={note.id} className="chat-share-note" onClick={() => shareNote(note.id)}>
                  <span>
                    <strong>{specDomainLabel(note.domain)} · Carnet</strong>
                    <em>{note.text}</em>
                  </span>
                  <Icon name="share" size={14} />
                </button>
              ))}
              <button className="chat-share-note" onClick={() => documentRef.current?.click()}>
                <span>
                  <strong>Document</strong>
                  <em>PDF, image ou audio</em>
                </span>
                <Icon name="plus" size={14} />
              </button>
              <input
                ref={documentRef}
                type="file"
                hidden
                onChange={event => {
                  const file = event.target.files?.[0]
                  if (file) shareDocument(file)
                  event.target.value = ''
                }}
              />
            </div>
            {group && (
              <div className="pick-list">
                {group.memberIds.map(id => {
                  const cc = coachProfile(id) ?? COACHES[0]
                  return (
                    <div className="pick static" key={id}>
                      <Avatar hue={cc.hue} initials={cc.initials} photo={cc.photo} size={40} />
                      <span className="pick-name"><strong>{cc.name}</strong><span>{cc.role}</span></span>
                      <button className="remove-btn" onClick={() => removeMember(id)} aria-label={`Retirer ${cc.name}`}>
                        <Icon name="close" size={14} />
                      </button>
                    </div>
                  )
                })}
              </div>
            )}
            {candidates.length > 0 && (
              <>
                <div className="card-kicker" style={{ marginTop: group ? 14 : 0 }}>DISPONIBLES</div>
                <div className="pick-list">
                  {candidates.map(cc => (
                    <button className="pick" key={cc.id} onClick={() => addMember(cc.id)}>
                      <Avatar hue={cc.hue} initials={cc.initials} photo={cc.photo} size={40} />
                      <span className="pick-name"><strong>{cc.name}</strong><span>{cc.role}</span></span>
                      <Icon name="plus" size={16} />
                    </button>
                  ))}
                </div>
              </>
            )}
            <div className="chat-safety">
              <button className="chat-safety-link" onClick={() => setSafety('reported')}>
                <Icon name="alert" size={14} /><span>{messages.messages.report}</span>
              </button>
              <button className="chat-safety-link" onClick={() => setSafety('blocked')}>
                <Icon name="shield" size={14} /><span>{messages.messages.block}</span>
              </button>
            </div>
            {safety && (
              <p className="chat-safety-note" role="status">
                <Icon name={safety === 'reported' ? 'check' : 'shield'} size={12} />
                {safety === 'reported' ? messages.messages.reportDone : messages.messages.blockDone}
              </p>
            )}
            <button className="btn btn-soft" onClick={() => setManaging(false)}>Terminé</button>
          </div>
        </div>
      )}
    </div>
  )
}
