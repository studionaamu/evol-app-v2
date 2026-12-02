import { useEffect, useState } from 'react'
import { Icon } from './Icon'
import { EvaOrb } from './bits'
import { StoreProvider, useStore } from './store'
import { Explorer } from './screens1'
import { CoachScreen, Synergy, ChatScreen } from './screens2'
import { Profile, CoachSpace, type CoachTab, type VitrineSub } from './screens3'
import { EXERCISES, type Coach } from './data'
import { DesignSystemPage, EvolV2 } from './v2/EvolV2'
import { WelcomeScreen, GoalsScreen, ObjectsScreen, StartScreen, CoachSignup } from './spec/Onboarding'
import { ProgramCode, ProgramHome } from './spec/Program'
import { EcosystemSpec } from './spec/Ecosystem'
import { HomeSpec } from './spec/Home'
import { EvoliaHome } from './spec/Evolia'
import { CarnetPage } from './spec/Carnet'
import { EvaImmersive } from './spec/Eva'
import { coachProfile, explorerDomain } from './spec/explorerData'
import { DomainPage } from './spec/Domain'
import { SharedDossier } from './spec/Dossier'
import { themeCssVariables, themeTokens } from './design/tokens'

type Phase = 'welcome' | 'goals' | 'objects' | 'start' | 'programCode' | 'programHome' | 'coachSignup' | 'app'

function Shell({ initialPhase = 'welcome' }: { initialPhase?: Phase }) {
  const {
    role, setRole, setName, setGuest, tab, setTab,
    hideExplorer, setHideExplorer, program, goals,
    threads, setThreads, setProgram,
    setGoals, setObjectives, setSourceChoices,
    extraCoachIds, setExtraCoachIds,
    theme,
  } = useStore()
  const [phase, setPhase] = useState<Phase>(initialPhase)
  const [coachTab, setCoachTab] = useState<CoachTab>('bord')
  const [coachThreadId, setCoachThreadId] = useState<string | null>(null)
  const [coachVSub, setCoachVSub] = useState<VitrineSub>('business')
  const [coachView, setCoachView] = useState<Coach | null>(null)
  const [radarFocusCoachId, setRadarFocusCoachId] = useState<string | null>(null)
  const [dossierCoachId, setDossierCoachId] = useState<string | null>(null)
  const [coachPageId, setCoachPageId] = useState<string | null>(null)
  const [chatId, setChatId] = useState<string | null>(null)
  const [exerciseId, setExerciseId] = useState<string | null>(null)
  const [eva, setEva] = useState<{ open: boolean; prefill?: string }>({ open: false })
  const [explorerPreset, setExplorerPreset] = useState<string[] | null>(null)
  const [programMonths, setProgramMonths] = useState<6 | 12>(6)

  /* Le parcours coach suit la même préférence de thème que le parcours coaché. */
  useEffect(() => {
    const effectiveTheme = theme
    const root = document.documentElement
    root.classList.toggle('dark', effectiveTheme === 'dark')
    root.dataset.theme = effectiveTheme
    root.style.colorScheme = effectiveTheme
    for (const [key, value] of Object.entries(themeCssVariables(effectiveTheme))) {
      root.style.setProperty(key, value)
    }
    const meta = document.querySelector('meta[name=theme-color]')
    if (meta) meta.setAttribute('content', themeTokens[effectiveTheme].color.bg.base)
  }, [role, phase, theme])

  const openEva = (prefill?: string) => setEva({ open: true, prefill })

  const openChat = (coachId: string) => {
    const groupThread = threads.find(t => t.id === coachId && t.group)
    if (groupThread) {
      setChatId(groupThread.id)
      return
    }
    setThreads(ts => {
      const cleared = ts.map(t => t.coachId === coachId ? { ...t, unread: 0 } : t)
      if (ts.some(t => !t.group && t.coachId === coachId)) return cleared
      const c = coachProfile(coachId)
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

  type MainTab = { id: 'hub' | 'carnet' | 'ecosystem' | 'explorer' | 'program' | 'synergy' | 'profile'; icon: 'home' | 'edit' | 'grid' | 'compass' | 'calendar' | 'chat' | 'user'; label: string }
  const coachTabs = [
    { id: 'bord', icon: 'home', label: 'Accueil' },
    { id: 'clients', icon: 'users', label: 'Suivi' },
    { id: 'vitrine', icon: 'chart', label: 'Hub' },
    { id: 'messagerie', icon: 'chat', label: 'Messages' },
    { id: 'reglages', icon: 'user', label: 'Profil' },
  ] as const
  /* Deux entrées de chaque côté de l’orbe EVA : cinq emplacements partout. */
  const mainTabs: MainTab[] = program
    ? [
        { id: 'hub', icon: 'home', label: 'Accueil' },
        { id: 'ecosystem', icon: 'grid', label: 'Écosystème' },
        { id: 'synergy', icon: 'chat', label: 'Messages' },
        { id: 'profile', icon: 'user', label: 'Réglages' },
      ]
    : [
        { id: 'hub', icon: 'home', label: 'Accueil' },
        { id: 'ecosystem', icon: 'grid', label: 'Écosystème' },
        { id: 'explorer', icon: 'compass', label: 'Explorer' },
        { id: 'synergy', icon: 'chat', label: 'Messages' },
      ]

  /* overlays */
  if (eva.open) return <EvaImmersive prefill={eva.prefill} onClose={() => setEva({ open: false })} />

  const coachChatOpen = phase === 'app' && role === 'coach' && coachTab === 'messagerie' && !!coachThreadId

  if (exerciseId) return <PlayerScreen id={exerciseId} onExit={() => setExerciseId(null)} />
  if (chatId) return <ChatScreen coachId={chatId} onBack={() => setChatId(null)} />
  if (dossierCoachId) {
    return (
      <SharedDossier
        coachId={dossierCoachId}
        onBack={() => setDossierCoachId(null)}
        onContact={coachId => { setDossierCoachId(null); setTab('synergy'); openChat(coachId) }}
      />
    )
  }
  if (coachPageId) {
    const profile = coachProfile(coachPageId)
    const domainId = (profile ? explorerDomain(profile) : 'Sport')?.toLowerCase() as 'sport' | 'nutrition' | 'mental' | 'organisation'
    return (
      <DomainPage
        domainId={domainId}
        focusCoachId={coachPageId}
        followedIds={extraCoachIds}
        onBack={() => setCoachPageId(null)}
        onContact={coachId => { setCoachPageId(null); setTab('synergy'); openChat(coachId) }}
        onOpenDossier={coachId => setDossierCoachId(coachId)}
        onToggleFollow={coachId => setExtraCoachIds(current => current.includes(coachId) ? current.filter(id => id !== coachId) : [...current, coachId])}
      />
    )
  }
  if (coachView) return (
    <CoachScreen
      coach={coachView}
      onBack={() => setCoachView(null)}
      onBooked={() => { setRadarFocusCoachId(coachView.id); setCoachView(null); setPhase('app'); setTab('ecosystem') }}
      onChat={() => openChat(coachView.id)}
    />
  )

  if (phase === 'welcome') return (
    <WelcomeScreen
      onAccount={() => {
        setGuest(false); setName('Alex'); setGoals([]); setObjectives({}); setSourceChoices({}); setPhase('goals')
      }}
      onCoach={() => setPhase('coachSignup')}
      onProgramme={() => setPhase('programCode')}
    />
  )

  if (phase === 'goals') return (
    <GoalsScreen
      onBack={() => setPhase('welcome')}
      onNext={() => setPhase('objects')}
      onSkip={() => {
        setGoals([])
        setObjectives({})
        setSourceChoices({})
        setGuest(false)
        setProgram(false)
        setHideExplorer(false)
        setRole('coache')
        setExplorerPreset(null)
        setTab('explorer')
        setPhase('app')
      }}
    />
  )

  if (phase === 'objects') return (
    <ObjectsScreen
      onBack={() => setPhase('goals')}
      onDone={() => setPhase('start')}
    />
  )

  if (phase === 'start') return (
    <StartScreen
      onBack={() => setPhase('objects')}
      onEnter={() => { setHideExplorer(false); setProgram(false); setRole('coache'); setExplorerPreset(null); setTab('ecosystem'); setPhase('app') }}
      onFindCoach={() => {
        setHideExplorer(false); setProgram(false); setRole('coache')
        setExplorerPreset(goals)
        setTab('explorer')
        setPhase('app')
      }}
    />
  )

  if (phase === 'programCode') return (
    <ProgramCode
      onBack={() => setPhase('welcome')}
      onAccess={(months) => { setProgramMonths(months); setGuest(false); setProgram(true); setHideExplorer(true); setRole('coache'); setTab('ecosystem'); setPhase('programHome') }}
    />
  )

  if (phase === 'programHome') return (
    <ProgramHome
      onBack={() => setPhase('programCode')}
      onEnter={() => { setProgram(true); setHideExplorer(true); setTab('hub'); setPhase('app') }}
      months={programMonths}
    />
  )

  if (phase === 'coachSignup') return (
    <CoachSignup
      onBack={() => setPhase('welcome')}
      onEnter={() => { setRole('coach'); setCoachTab('bord'); setCoachVSub('creneaux'); setPhase('app') }}
    />
  )

  /* ---- APP ---- */
  if (role === 'coach') return (
    <div className={'phone coach-app' + (coachChatOpen ? ' chat-fullscreen' : '')}>
      <main className="tab-content" key={coachTab}>
        <CoachSpace
          coachTab={coachTab}
          onChangeCoachTab={setCoachTab}
          onExit={() => { setCoachThreadId(null); setRole('coache') }}
          onLogout={() => { setCoachThreadId(null); setRole('coache'); setPhase('welcome') }}
          onOpenEva={openEva}
          activeThreadId={coachThreadId}
          onChangeThread={setCoachThreadId}
          vitrineSub={coachVSub}
          onChangeVitrineSub={setCoachVSub}
        />
      </main>
      {!coachChatOpen && (
        <nav className="tabbar eva-nav coach-tabbar" aria-label="Navigation coach">
          <div className="tabbar-side">
            {coachTabs.slice(0, 2).map(t => (
              <button
                key={t.id}
                className={'tab' + (coachTab === t.id ? ' on' : '')}
                onClick={() => {
                  setCoachTab(t.id)
                  if (t.id === 'vitrine') setCoachVSub('business')
                  if (t.id === 'messagerie') setCoachThreadId(null)
                }}
                aria-label={t.label}
              >
                <span className="tab-icon"><Icon name={t.icon} size={20} filled={coachTab === t.id} /></span>
                <span className="tab-label">{t.label}</span>
              </button>
            ))}
          </div>
          <EvaNavButton onClick={() => openEva()} label="EVA Business" business />
          <div className="tabbar-side">
            {coachTabs.slice(2).map(t => (
              <button
                key={t.id}
                className={'tab' + (coachTab === t.id ? ' on' : '')}
                onClick={() => {
                  setCoachTab(t.id)
                  if (t.id === 'vitrine') setCoachVSub('business')
                  if (t.id === 'messagerie') setCoachThreadId(null)
                }}
                aria-label={t.label}
              >
                <span className="tab-icon"><Icon name={t.icon} size={20} filled={coachTab === t.id} /></span>
                <span className="tab-label">{t.label}</span>
              </button>
            ))}
          </div>
        </nav>
      )}
    </div>
  )

  return (
    <div className="phone">
      <main className={'tab-content' + (tab === 'explorer' ? ' explorer-content' : '')} key={tab}>
        {tab === 'hub' && (program
          ? <EvoliaHome months={programMonths} onOpenMessages={(coachId) => { setTab('synergy'); openChat(coachId) }} onOpenEcosystem={() => setTab('ecosystem')} onOpenSettings={() => setTab('profile')} />
          : <HomeSpec onOpenMessages={(coachId) => { setTab('synergy'); openChat(coachId) }} onOpenEcosystem={() => setTab('ecosystem')} onOpenExplorer={() => setTab('explorer')} onOpenSettings={() => setTab('profile')} />)}
        {tab === 'carnet' && program && <CarnetPage onBack={() => setTab('ecosystem')} />}
        {tab === 'ecosystem' && (
          <EcosystemSpec
            program={program}
            onContactCoach={(coachId) => { setTab('synergy'); openChat(coachId) }}
            onOpenCoach={coachId => setCoachPageId(coachId)}
            onOpenDossier={coachId => setDossierCoachId(coachId)}
            onExplore={() => setTab('explorer')}
            onOpenCarnet={() => setTab('carnet')}
            onOpenSettings={() => setTab('profile')}
            focusCoachId={radarFocusCoachId}
            onFocusHandled={() => setRadarFocusCoachId(null)}
          />
        )}
        {tab === 'explorer' && !hideExplorer && (
          <Explorer
            onOpenCoach={c => setCoachView(c)}
            presetDomains={explorerPreset}
            onClearPreset={() => setExplorerPreset(null)}
          />
        )}
        {tab === 'synergy' && <Synergy onOpenChat={openChat} onExplore={() => setTab(program ? 'ecosystem' : 'explorer')} />}
        {tab === 'profile' && <Profile onBack={() => setTab('hub')} onLogout={() => setPhase('welcome')} />}
      </main>

      <nav className={'tabbar eva-nav' + (program ? ' program-nav' : '')} aria-label="Navigation principale">
        <div className="tabbar-side">
          {mainTabs.slice(0, 2).map(t => (
            <button key={t.id} className={'tab' + (tab === t.id ? ' on' : '')} onClick={() => setTab(t.id)} aria-label={t.label}>
              <span className="tab-icon"><Icon name={t.icon} size={21} filled={tab === t.id} /></span>
              <span className="tab-label">{t.label}</span>
            </button>
          ))}
        </div>
        <EvaNavButton onClick={() => openEva()} />
        <div className="tabbar-side">
          {mainTabs.slice(2).map(t => (
            <button key={t.id} className={'tab' + (tab === t.id ? ' on' : '')} onClick={() => setTab(t.id)} aria-label={t.label}>
              <span className="tab-icon"><Icon name={t.icon} size={21} filled={tab === t.id} /></span>
              <span className="tab-label">{t.label}</span>
            </button>
          ))}
        </div>
      </nav>
    </div>
  )
}

function EvaNavButton({ onClick, label = 'EVA', business = false }: { onClick: () => void; label?: string; business?: boolean }) {
  return (
    <button className={'tab-eva' + (business ? ' business' : '')} onClick={onClick} aria-label={`Ouvrir ${label}`} title={business ? 'Interroger EVA Business' : 'Interroger EVA'}>
      <EvaOrb size={37} state="idle" />
      <span className="tab-eva-label">{label}</span>
    </button>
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
  const path = typeof window === 'undefined'
    ? '/'
    : window.location.pathname.replace(/\/+$/, '') || '/'

  if (path === '/design-system') return <DesignSystemPage />
  if (path === '/v2') return <EvolV2 />

  /* La V1 reste l'application principale. /classic et /classic?app=1 restent
     des alias directs pour les liens et les anciens parcours. */
  const params = typeof window === 'undefined' ? null : new URLSearchParams(window.location.search)
  return <StoreProvider><Shell initialPhase={path === '/classic' && params?.get('app') === '1' ? 'app' : 'welcome'} /></StoreProvider>
}
