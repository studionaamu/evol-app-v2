import { useEffect, useState } from 'react'
import { Icon } from './Icon'
import { StoreProvider, useStore } from './store'
import { Welcome, Quiz, QuizResults, ConsentScreen, Onboarding, Programme, ProgramAccess, GuestWelcome } from './entry'
import { Hub, Explorer, Ecosystem, Carnet, EvaPanel } from './screens1'
import { CoachScreen, Synergy, ChatScreen } from './screens2'
import { Profile } from './screens3'
import { CoachV2 } from './coach2'
import { CoacheeApp } from './coach3'
import { clearCoacheeProfile, isCoacheeReady, readCoacheeProfile } from './session'
import { COACHES, EXERCISES, type Coach, type Domain } from './data'

type Phase = 'welcome' | 'programme' | 'programLogin' | 'guestWelcome' | 'quiz' | 'results' | 'consent' | 'onboarding' | 'coachee' | 'app'

const KNOWN_PATHS = new Set(['/', '/index.html', '/classic', '/v2', '/design-system'])

function Evol404() {
  return (
    <div className="evol-404">
      <span className="evol-404-wordmark">EVOL</span>
      <span className="evol-404-code">404</span>
      <h1>Cette page n’existe pas.</h1>
      <p>Le lien est peut-être ancien, ou la page a changé d’adresse. Vos données ne sont pas concernées.</p>
      <a className="evol-404-btn" href="/">Revenir à l’accueil</a>
    </div>
  )
}

function Shell() {
  const {
    role, setRole, setName, setGuest, tab, setTab,
    hideExplorer, setHideExplorer, program,
    setThreads, setQuizDomains, setPersonalization, reset,
    setProgram, setConsent,
  } = useStore()
  /* Le profil local suffit à reprendre la session après un rechargement. */
  const initialProfile = readCoacheeProfile()
  const [phase, setPhase] = useState<Phase>(() => initialProfile ? 'coachee' : 'welcome')
  const [coacheeStart, setCoacheeStart] = useState<'onboarding' | 'home'>(() => isCoacheeReady(initialProfile) ? 'home' : 'onboarding')
  const [coachEntry, setCoachEntry] = useState<'choose' | 'agenda'>('choose')
  const [coachView, setCoachView] = useState<Coach | null>(null)
  const [chatId, setChatId] = useState<string | null>(null)
  const [exerciseId, setExerciseId] = useState<string | null>(null)
  const [savedResults, setSavedResults] = useState<Domain[]>([])
  const [eva, setEva] = useState<{ open: boolean; prefill?: string }>({ open: false })
  const openEva = (prefill?: string) => setEva({ open: true, prefill })

  if (!KNOWN_PATHS.has(window.location.pathname)) return <Evol404 />

  const openChat = (coachId: string) => {
    setThreads(ts => {
      const cleared = ts.map(t => t.coachId === coachId ? { ...t, unread: 0 } : t)
      if (ts.some(t => !t.group && t.coachId === coachId)) return cleared
      const c = COACHES.find(x => x.id === coachId)
      return [{
        id: 't-' + coachId,
        coachId,
        unread: 0,
        messages: [{
          from: 'coach' as const,
          text: `Bonjour, je suis ${c?.name ?? 'votre coach'}. Comment puis-je vous aider ?`,
          time: 'maintenant',
        }],
      }, ...cleared]
    })
    setCoachView(null)
    setChatId(coachId)
  }

  /* overlays */
  if (eva.open) return <EvaPanel role={role} prefill={eva.prefill} onClose={() => setEva({ open: false })} />

  if (exerciseId) return <PlayerScreen id={exerciseId} onExit={() => setExerciseId(null)} />
  if (chatId) return <ChatScreen coachId={chatId} onBack={() => setChatId(null)} />
  if (coachView) return (
    <CoachScreen
      coach={coachView}
      onBack={() => setCoachView(null)}
      onBooked={() => { setCoachView(null); if (phase !== 'app') enterApp('Alex', false) }}
      onChat={() => openChat(coachView.id)}
    />
  )

  /* création de compte : quiz results → consent → onboarding */
  function enterApp(n: string, asGuest: boolean, target: Phase = 'onboarding') {
    setName(n.charAt(0).toUpperCase() + n.slice(1))
    setGuest(asGuest)
    setRole('coache')
    setPhase(target)
  }

  if (phase === 'welcome') return (
    <Welcome
      onLogin={(email) => {
        try { if (email) window.localStorage.setItem('evol-coachee-email', email) } catch { /* stockage indisponible */ }
        const profile = readCoacheeProfile()
        const ready = isCoacheeReady(profile)
        if (ready) setName(profile.name)
        setCoacheeStart(ready ? 'home' : 'onboarding')
        setRole('coache')
        setPhase('coachee')
      }}
      onSignup={() => {
        clearCoacheeProfile()
        try { window.localStorage.removeItem('evol-coachee-email') } catch { /* stockage indisponible */ }
        setName('')
        setCoacheeStart('onboarding')
        setRole('coache')
        setPhase('coachee')
      }}
      onProgramme={() => setPhase('programme')}
      onCoach={() => { setCoachEntry('choose'); setRole('coach'); setPhase('app'); setTab('hub') }}
    />
  )

  if (phase === 'programme') return (
    <Programme
      onBack={() => setPhase('welcome')}
      onLogin={() => setPhase('programLogin')}
      onGuest={() => { setGuest(true); setProgram(false); setHideExplorer(true); setPhase('guestWelcome') }}
    />
  )

  if (phase === 'guestWelcome') return (
    <GuestWelcome
      onEnter={() => setPhase('app')}
      onBack={() => setPhase('programme')}
    />
  )

  if (phase === 'programLogin') return (
    <ProgramAccess
      onBack={() => setPhase('programme')}
      onAccess={(n) => {
        setGuest(false)
        setHideExplorer(false)
        setProgram(true)
        /* programme encadré : toutes les options sont activées par défaut */
        setConsent({ account: true, health: true, journal: true, shareCoach: true })
        setName(n)
        setRole('coache')
        setTab('hub')
        setPhase('app')
      }}
    />
  )

  if (phase === 'quiz') return (
    <Quiz
      onExit={() => setPhase('welcome')}
      onDone={(domains, mode) => {
        setQuizDomains(domains)
        setSavedResults(domains)
        if (mode) setPersonalization(p => ({ ...p, quizMode: mode }))
        setPhase('results')
      }}
    />
  )

  if (phase === 'results') return (
    <QuizResults
      domains={savedResults}
      onOpenCoach={c => setCoachView(c)}
      onCreateAccount={() => setPhase('consent')}
    />
  )

  if (phase === 'consent') return (
    <ConsentScreen
      onBack={() => setPhase('welcome')}
      onAccept={() => { setHideExplorer(false); enterApp('Alex', false, 'coachee') }}
    />
  )

  if (phase === 'onboarding') return <Onboarding onDone={() => setPhase('app')} />

  /* ---- PARCOURS COACHÉ v3 ---- */
  if (phase === 'coachee') return (
    <CoacheeApp
      startAt={coacheeStart}
      onExit={() => { clearCoacheeProfile(); setName(''); setPhase('welcome') }}
      onOpenCoach={() => { setCoachEntry('agenda'); setRole('coach'); setPhase('app'); setTab('hub') }}
    />
  )

  /* ---- APP ---- */
  if (role === 'coach') return (
    <CoachV2
      entry={coachEntry}
      onExit={() => { setRole('coache'); reset(); setCoachEntry('choose'); setPhase('welcome') }}
    />
  )

  return (
    <div className="phone">
      <main className="tab-content" key={tab}>
        {tab === 'hub' && (
          <Hub
            onOpenCoach={c => setCoachView(c)}
            onOpenChat={openChat}
            onOpenEva={openEva}
          />
        )}
        {tab === 'ecosystem' && (
          <Ecosystem
            onOpenCoach={c => setCoachView(c)}
            onOpenChat={openChat}
          />
        )}
        {tab === 'explorer' && !hideExplorer && <Explorer onOpenCoach={c => setCoachView(c)} />}
        {tab === 'carnet' && <Carnet onOpenChat={openChat} onOpenEva={openEva} />}
        {tab === 'synergy' && <Synergy onOpenChat={openChat} />}
        {tab === 'profile' && <Profile onGoCoach={() => setRole('coach')} />}
      </main>

      <nav className="tabbar" aria-label="Navigation principale">
        {([
          { id: 'hub', icon: 'home', label: 'Accueil' },
          ...(program ? [{ id: 'carnet' as const, icon: 'file' as const, label: 'Évolution' }] : []),
          { id: 'ecosystem', icon: 'grid', label: 'Écosystème' },
          ...(!program && !hideExplorer ? [{ id: 'explorer' as const, icon: 'compass' as const, label: 'Explorer' }] : []),
          { id: 'synergy', icon: 'chat', label: 'Message' },
          { id: 'profile', icon: 'user', label: 'Réglages' },
        ] as const).map(t => (
          <button key={t.id} className={'tab' + (tab === t.id ? ' on' : '')} onClick={() => setTab(t.id)} aria-label={t.label}>
            <span className="tab-icon">
              <Icon name={t.icon} size={21} filled={tab === t.id} />
            </span>
            <span className="tab-label">{t.label}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}

/* lectrice de respiration (inchangée, déplacée ici pour clarté) */
function PlayerScreen({ id, onExit }: { id: string; onExit: () => void }) {
  const [running, setRunning] = useState(true)
  const [elapsed, setElapsed] = useState(0)
  const ex = EXERCISES.find(e => e.id === id) ?? EXERCISES[0]
  const total = ex.duration * 60
  useEffect(() => {
    if (!running) return
    const t = setInterval(() => setElapsed(s => Math.min(s + 1, total)), 1000)
    return () => clearInterval(t)
  }, [running, total])

  const cycle = 19
  const inCycle = elapsed % cycle
  const phase = inCycle < 4 ? 'Inspirez' : inCycle < 11 ? 'Retenez' : 'Expirez'
  const frac = inCycle < 4 ? inCycle / 4 : inCycle < 11 ? (inCycle - 4) / 7 : (inCycle - 11) / 8
  const scale = phase === 'Inspirez' ? 0.65 + frac * 0.35 : phase === 'Retenez' ? 1 : 1 - frac * 0.35
  const mm = String(Math.floor((total - elapsed) / 60)).padStart(2, '0')
  const ss = String((total - elapsed) % 60).padStart(2, '0')
  const done = elapsed >= total

  return (
    <div className="player-screen">
      <header className="chat-head">
        <button className="icon-btn" onClick={onExit} aria-label="Fermer"><Icon name="close" size={19} /></button>
        <strong style={{ fontSize: 15.5 }}>{ex.title}</strong>
        <span className="dim" style={{ width: 40, textAlign: 'right' }}>{ex.duration} min</span>
      </header>
      <div className="player-body">
        <div className="breath-stage">
          <div className={'breath-orb' + (running ? '' : ' paused')} style={{ transform: `scale(${scale})` }} />
          <div className="breath-label">{done ? 'Terminé' : running ? phase : 'En pause'}</div>
          <div className="breath-count">{done ? 'Bravo ✦' : `${mm}:${ss}`}</div>
        </div>
        <div className="steps">
          {ex.steps.map((s, k) => (
            <div key={k} className={'step' + (elapsed > (k * total) / ex.steps.length ? ' past' : '')}>
              <span className="step-n">{k + 1}</span><p>{s}</p>
            </div>
          ))}
        </div>
      </div>
      <div className="player-controls">
        <button className="round-btn big" onClick={() => setRunning(r => !r)}>
          <Icon name={running ? 'pause' : 'play'} size={20} />
        </button>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  )
}
