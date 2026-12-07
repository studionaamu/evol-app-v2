import { type ChangeEvent, type ReactNode, useEffect, useRef, useState } from 'react'
import { Icon } from './Icon'
import { COACHES, COACH_CLIENTS } from './data'
import { AgendaScreen, useAgendaModel } from './coachAgenda'
import { U3Orb } from './design3'
import { useStore, type CoacheeBooking, type CoacheeShare, type CoacheeTandem } from './store'
import { haptic } from './haptics'

/* ============================================================
   EVOL COACH — v2
   Sept écrans, une action par écran, beaucoup d'air.
   ============================================================ */

type Step = 'choose' | 'verify' | 'profile' | 'agenda' | 'home' | 'student' | 'messages' | 'clients' | 'business' | 'contents'
type Tab = 'home' | 'agenda' | 'clients' | 'messages' | 'profile'
type StudentId = 'alex' | 'sofia' | 'leila'
type ClientScope = 'solo' | 'group'
type CallTarget = StudentId | 'group'
type CallPhase = 'upcoming' | 'live' | 'done'
type Spec = 'Force' | 'Mobilité' | 'Cardio' | 'Posture' | 'Respiration' | 'Préparation'
type Format = 'Présentiel' | 'Distanciel' | 'Les deux'
type StripeState = 'idle' | 'connecting' | 'on'
type Tone = 'risk' | 'warn' | 'watch'

type Signal = { label: string; value: string; tone: Tone }

type Student = {
  name: string
  first: string
  initials: string
  photo: string
  hue: string
  program: string
  since: string
  summary: string
  goal: string
  lastAction: string
  lastActivity: string
  signals: Signal[]
}

type Message = { from: 'coach' | 'student'; text: string; time: string }
type Doc = { file: string }

const COACH = COACHES.find(c => c.id === 'camille')!
const clientPhoto = (id: string) => COACH_CLIENTS.find(c => c.id === id)?.photo ?? ''

const STUDENTS: Record<StudentId, Student> = {
  alex: {
    name: 'Alex Martin', first: 'Alex', initials: 'AM', photo: clientPhoto('alex'), hue: '152',
    program: 'Force & mobilité', since: 'depuis 3 mois',
    summary: 'Progresse régulièrement. Objectif : reprendre le squat sans douleur.',
    goal: 'Reprendre le squat sans douleur',
    lastAction: 'Message envoyé · il y a 2 h',
    lastActivity: 'il y a 2 h',
    signals: [
      { label: 'Sommeil', value: '5 h 40 de moyenne', tone: 'warn' },
      { label: 'Régularité', value: '1 séance manquée', tone: 'watch' },
    ],
  },
  sofia: {
    name: 'Sofia M.', first: 'Sofia', initials: 'SM', hue: '8',
    photo: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=300&q=80&auto=format&fit=crop',
    program: 'Force & posture', since: 'depuis 2 mois',
    summary: 'Très assidue. Objectif : tenir une heure de footing sans gêne au dos.',
    goal: 'Tenir une heure de footing sans gêne',
    lastAction: 'Séance manquée · hier',
    lastActivity: 'hier',
    signals: [
      { label: 'Régularité', value: '2 séances manquées', tone: 'risk' },
      { label: 'Énergie', value: 'score en baisse', tone: 'warn' },
    ],
  },
  leila: {
    name: 'Leïla B.', first: 'Leïla', initials: 'LB', hue: '268',
    photo: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&q=80&auto=format&fit=crop',
    program: 'Cardio & endurance', since: 'depuis 4 mois',
    summary: 'Régulière. Objectif : courir 10 km sans s’essouffler.',
    goal: 'Courir 10 km sans s’essouffler',
    lastAction: 'Feedback de séance · lundi',
    lastActivity: 'lundi',
    signals: [
      { label: 'Stress', value: 'score élevé', tone: 'risk' },
      { label: 'Sommeil', value: '6 h 10 en moyenne', tone: 'watch' },
    ],
  },
}

type AlertAction = 'message' | 'adjust' | 'point'
type Alert = { id: StudentId; cause: string; action: AlertAction; label: string; tone: Tone }

const ALERTS: Alert[] = [
  { id: 'sofia', cause: '2 séances manquées cette semaine', action: 'message', label: 'Message', tone: 'risk' },
  { id: 'alex', cause: 'sommeil dégradé, 5 h 40 de moyenne', action: 'adjust', label: 'Ajuster', tone: 'warn' },
  { id: 'leila', cause: 'score de vitalité en chute', action: 'point', label: 'Planifier', tone: 'watch' },
]

type ContentKind = 'Programme' | 'Séance type' | 'Plan'
type Content = {
  id: string
  kind: ContentKind
  title: string
  meta: string
  price: number
  free: boolean
  published: boolean
}

const INITIAL_CONTENTS: Content[] = [
  { id: 'c1', kind: 'Programme', title: 'Reprendre le squat sans douleur', meta: '6 semaines · 12 séances', price: 49, free: false, published: true },
  { id: 'c2', kind: 'Séance type', title: 'Mobilité hanches & dos', meta: '20 min · à faire seul', price: 0, free: true, published: true },
  { id: 'c3', kind: 'Plan', title: 'Semaine 1 · Force douce', meta: '4 séances · 35 min', price: 0, free: true, published: false },
  { id: 'c4', kind: 'Séance type', title: 'Respiration & retour au calme', meta: '10 min · tous niveaux', price: 19, free: false, published: false },
]

const BUSINESS = {
  pending: 65,
  nextPayout: 1989,
  quarterGoal: 7500,
}

type BusinessPeriod = 'month' | 'quarter' | 'year'

const BUSINESS_PERIODS: Record<BusinessPeriod, {
  label: string
  revenue: number
  previous: number
  sessions: number
  basket: number
  fill: number
  comparison: string
  goal: number
  goalLabel: string
  values: number[]
  previousValues: number[]
  points: string[]
  trend: number[]
}> = {
  month: {
    label: 'Juin 2026', revenue: 2340, previous: 2180, sessions: 18, basket: 130, fill: 82,
    comparison: '+7 % vs mai', goal: 2500, goalLabel: 'Objectif du mois',
    values: [980, 1240, 1420, 1740, 1980, 2340],
    previousValues: [900, 1100, 1380, 1600, 1940, 2180],
    points: ['S1', 'S2', 'S3', 'S4', 'S5', 'S6'],
    trend: [1680, 1820, 1760, 2140, 2050, 2320, 2180, 2460, 2380, 2280, 2510, 2340],
  },
  quarter: {
    label: 'T2 2026', revenue: 6840, previous: 6120, sessions: 54, basket: 127, fill: 79,
    comparison: '+12 % vs T1', goal: 7500, goalLabel: 'Objectif du trimestre',
    values: [1180, 1420, 1640, 1510, 1760, 1880, 1930, 2010, 2080, 2140, 2210, 2340],
    previousValues: [1020, 1280, 1390, 1480, 1590, 1640, 1710, 1780, 1820, 1890, 1970, 2180],
    points: ['Avr.', 'Mai', 'Juin'],
    trend: [1680, 1820, 1760, 2140, 2050, 2320, 2180, 2460, 2380, 2280, 2510, 2340],
  },
  year: {
    label: '2026', revenue: 26800, previous: 24100, sessions: 212, basket: 126, fill: 81,
    comparison: '+11 % vs 2025', goal: 30000, goalLabel: 'Objectif de l’année',
    values: [1800, 1920, 2140, 2060, 2320, 2460, 2380, 2510, 2340, 2680, 3120, 3070],
    previousValues: [1640, 1780, 1860, 1920, 2040, 2180, 2100, 2260, 2160, 2320, 2460, 2480],
    points: ['Janv.', 'Mars', 'Mai', 'Juil.', 'Sept.', 'Nov.'],
    trend: [1800, 1920, 2140, 2060, 2320, 2460, 2380, 2510, 2340, 2680, 3120, 3070],
  },
}

const ALERT_DETAILS: Record<StudentId, { cause: string; action: AlertAction; label: string }[]> = {
  sofia: [
    { cause: '2 séances manquées cette semaine', action: 'message', label: 'Message' },
    { cause: 'Énergie en baisse sur 3 séances', action: 'adjust', label: 'Ajuster' },
  ],
  alex: [
    { cause: 'Sommeil à 5 h 40 de moyenne', action: 'adjust', label: 'Ajuster' },
    { cause: 'Une séance manquée la semaine dernière', action: 'point', label: 'Planifier' },
  ],
  leila: [
    { cause: 'Score de vitalité en chute', action: 'point', label: 'Planifier' },
    { cause: 'Stress élevé avant les séances', action: 'message', label: 'Message' },
  ],
}

const AI_SUMMARIES = [
  { id: 'alex', name: 'Alex', context: 'Séance du lundi 8 juin · 45 min', title: 'Mobilité en progrès, charge à contenir', bars: [72, 58, 84], validated: false },
  { id: 'sofia', name: 'Sofia', context: 'Séance du mercredi 10 juin · 60 min', title: 'Dos plus libre, régularité fragile', bars: [64, 46, 58], validated: false },
  { id: 'groupe', name: 'Groupe Force', context: 'Séance du mercredi 10 juin · 60 min', title: 'Bon rythme, deux élèves à ménager', bars: [81, 70, 76], validated: false },
] as const

const GROUP = {
  name: 'Force & mobilité',
  members: ['alex', 'sofia', 'leila'] as StudentId[],
  next: 'Mercredi 10 juin · 18:00',
  meta: 'Visio · 60 min · 3 membres',
}

const GROUP_STUDENT: Student = {
  name: 'Groupe Force & mobilité',
  first: 'le groupe',
  initials: '3',
  photo: STUDENTS.alex.photo,
  hue: '152',
  program: '3 élèves · cours collectif',
  since: 'depuis 6 semaines',
  summary: 'Un même fil pour le groupe, sans perdre le suivi individuel.',
  goal: 'Progresser ensemble sur la mobilité',
  lastAction: 'Message de groupe · lundi',
  lastActivity: 'lundi',
  signals: [],
}

const CLIENT_NEXT: Record<StudentId, string> = {
  alex: 'Aujourd’hui · 09:00',
  sofia: 'Mer. 10 juin · 10:00',
  leila: 'Mar. 9 juin · 08:00',
}

const CALL_LABEL: Record<CallPhase, string> = { upcoming: 'À venir', live: 'En cours', done: 'Terminée' }
const CALL_TIME: Record<StudentId, string> = { alex: '09:00', sofia: '10:00', leila: '08:00' }

function formatClock(total: number) {
  const m = Math.floor(total / 60).toString().padStart(2, '0')
  const s = (total % 60).toString().padStart(2, '0')
  return `${m}:${s}`
}

function avgBars(bars: readonly number[]) {
  return Math.round(bars.reduce((sum, n) => sum + n, 0) / Math.max(1, bars.length))
}

const SPECS: Spec[] = ['Force', 'Mobilité', 'Cardio', 'Posture', 'Respiration', 'Préparation']
const FORMATS: Format[] = ['Présentiel', 'Distanciel', 'Les deux']

const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']
const WEEKDAYS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi']

function isoDate(d: Date) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}
function parseIso(s: string) { return new Date(`${s}T12:00:00`) }
function fullDate(s: string) {
  const d = parseIso(s)
  const label = `${WEEKDAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`
  return label.charAt(0).toUpperCase() + label.slice(1)
}

const INITIAL_MESSAGES: Record<StudentId, Message[]> = {
  alex: [
    { from: 'student', text: 'Salut Camille, je suis un peu raide après la séance de mardi.', time: '09:12' },
    { from: 'coach', text: 'C’est normal. On commence par 10 min de mobilité avant le squat tout à l’heure.', time: '09:18' },
    { from: 'student', text: 'Parfait, merci. À tout à l’heure pour 9 h.', time: '08:22' },
  ],
  sofia: [
    { from: 'coach', text: 'Pas de souci. On allège la séance et on travaille la respiration.', time: 'hier' },
    { from: 'student', text: 'Grosse semaine au travail, je serai là jeudi, promis.', time: 'hier' },
  ],
  leila: [
    { from: 'coach', text: 'Parfait pour la séance de lundi. Pensez à vos chaussures de running.', time: 'lun.' },
    { from: 'student', text: 'C’est noté, merci Camille !', time: 'lun.' },
  ],
}

/* ============================================================
   Racine
   ============================================================ */

export function CoachV2({ onExit, onFindCoach }: {
  onExit: () => void
  onFindCoach: () => void
  entry?: 'choose' | 'agenda'
}) {
  /* Démo ancrée sur la semaine type de l’agenda : lundi 8 juin, 9 h. */
  const [today] = useState(() => parseIso('2026-06-08'))
  const [step, setStep] = useState<Step>('home')
  const [verified, setVerified] = useState(false)
  const [stripe, setStripe] = useState<StripeState>('idle')
  const [published, setPublished] = useState(true)
  const [bio, setBio] = useState('Coach sportive depuis 8 ans, je vous aide à retrouver force et mobilité sans douleur, à votre rythme.')
  const [specs, setSpecs] = useState<Spec[]>(['Force', 'Mobilité'])
  const [format, setFormat] = useState<Format>('Les deux')
  const [price, setPrice] = useState('65')
  const [photo, setPhoto] = useState(COACH.photo)
  const [docs, setDocs] = useState<Doc[]>([
    { file: 'BPJEPS · diplôme 2023' },
    { file: 'MAIF · RC Pro 2026' },
  ])
  const [confirm, setConfirm] = useState(false)
  const [validated, setValidated] = useState(false)
  const [student, setStudent] = useState<StudentId | null>(null)
  const [studentBack, setStudentBack] = useState<'home' | 'agenda' | 'clients'>('home')
  const [clientScope, setClientScope] = useState<ClientScope>('solo')
  const [contents, setContents] = useState<Content[]>(INITIAL_CONTENTS)
  const [contentFilter, setContentFilter] = useState<'all' | 'published' | 'draft'>('all')
  const [contentSheet, setContentSheet] = useState(false)
  const [call, setCall] = useState<{ id: CallTarget; phase: CallPhase; time: string } | null>(null)
  const [callPhases, setCallPhases] = useState<Partial<Record<CallTarget, CallPhase>>>({})
  const [adminOpen, setAdminOpen] = useState(false)
  const [adminDone, setAdminDone] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [evaOpen, setEvaOpen] = useState(false)
  const [inviteOpen, setInviteOpen] = useState(false)
  const [tandemOpen, setTandemOpen] = useState(false)
  const [synthDone, setSynthDone] = useState<Record<string, boolean>>({})
  const [invited, setInvited] = useState<string[]>(['leila'])
  const [thread, setThread] = useState<StudentId | null>(null)
  const [threads, setThreads] = useState<Record<StudentId, Message[]>>(INITIAL_MESSAGES)
  const [groupMessages, setGroupMessages] = useState<Message[]>([
    { from: 'coach', text: 'Bonjour à tous, mercredi on travaille la mobilité avant le circuit.', time: 'lun.' },
    { from: 'student', text: 'Parfait, je serai là avec 5 min d’avance.', time: 'lun.' },
  ])
  const [groupThread, setGroupThread] = useState(false)
  const [groupDraft, setGroupDraft] = useState('')
  const [unread, setUnread] = useState<StudentId[]>(['sofia'])
  const [draft, setDraft] = useState('')
  const [toast, setToast] = useState<string | null>(null)
  const { coacheeBooking, coacheeShares, coacheeTandems, setCoacheeTandems, coachOpen, setCoachOpen } = useStore()
  /* Chaque coach ne voit que ce qui le concerne. */
  const myBooking = coacheeBooking?.coachId === COACH.id ? coacheeBooking : null
  const myShare = coacheeShares.find(s => s.coachId === COACH.id) ?? null
  const agenda = useAgendaModel(myBooking)

  const docInput = useRef<HTMLInputElement>(null)
  const docTarget = useRef(0)

  const todayIso = isoDate(today)
  const priceValue = Number.parseInt(price, 10) || 0
  const canPublish = bio.trim().length >= 20 && specs.length > 0 && priceValue > 0
  const showNav = (step === 'home' || step === 'agenda' || step === 'clients' || step === 'messages' || step === 'profile') && !thread && !groupThread
  const freeUsed = contents.filter(c => c.free).length
  const callTarget = call
    ? call.id === 'group'
      ? { name: GROUP.name, first: 'le groupe', photo: '', initials: '3', time: call.time, meta: GROUP.meta }
      : { ...STUDENTS[call.id], time: call.time, meta: 'Visio · 45 min · Mobilité' }
    : null

  /* L'espace coach est une ambiance sombre, quel que soit le thème choisi côté coaché. */
  useEffect(() => {
    const root = document.documentElement
    const wasDark = root.classList.contains('dark')
    root.classList.add('dark')
    return () => { if (!wasDark) root.classList.remove('dark') }
  }, [])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 2600)
    return () => clearTimeout(t)
  }, [toast])

  useEffect(() => {
    if (stripe !== 'connecting') return
    const t = setTimeout(() => { setStripe('on'); setVerified(true) }, 1200)
    return () => clearTimeout(t)
  }, [stripe])

  const goTab = (t: Tab) => {
    haptic('light')
    setThread(null)
    setStep(t)
  }

  const toggleSpec = (s: Spec) => {
    setSpecs(prev => prev.includes(s)
      ? prev.filter(x => x !== s)
      : prev.length >= 3 ? prev : [...prev, s])
  }

  const publish = () => {
    if (!canPublish) return
    haptic('success')
    if (!published) {
      setPublished(true)
      setStep('agenda')
      setToast('Profil publié. Vos créneaux sont visibles.')
      return
    }
    setToast('Profil enregistré.')
  }

  const openStudent = (id: StudentId, back: 'home' | 'agenda' | 'clients') => {
    setStudent(id)
    setStudentBack(back)
    setStep('student')
  }

  const openThread = (id: StudentId) => {
    setThread(id)
    setStep('messages')
    setUnread(prev => prev.filter(x => x !== id))
  }

  const openCall = (id: CallTarget, time?: string) => {
    const fallback = id === 'group' ? '18:00' : CALL_TIME[id]
    setCall({ id, phase: callPhases[id] ?? 'upcoming', time: time ?? fallback })
  }

  const updateCallPhase = (phase: CallPhase) => {
    if (!call) return
    setCall({ ...call, phase })
    setCallPhases(prev => ({ ...prev, [call.id]: phase }))
  }

  const handleAlert = (alert: Alert) => {
    haptic('light')
    if (alert.action === 'message') {
      openThread(alert.id)
      return
    }
    if (alert.action === 'point') {
      setDraft(`Bonjour ${STUDENTS[alert.id].first}, on planifie un point cette semaine ?`)
      openThread(alert.id)
      return
    }
    setToast(`Séance de ${STUDENTS[alert.id].first} allégée.`)
    openStudent(alert.id, 'home')
  }

  const toggleContent = (id: string) => {
    haptic('select')
    setContents(prev => prev.map(c => (c.id === id ? { ...c, published: !c.published } : c)))
  }

  const addContent = (content: Omit<Content, 'id'>) => {
    haptic('success')
    setContents(prev => [...prev, { ...content, id: `c${Date.now()}` }])
    setContentSheet(false)
    setToast(content.published ? 'Contenu publié.' : 'Brouillon enregistré.')
  }

  const validateCall = () => {
    haptic('success')
    setValidated(true)
    setCallPhases(prev => ({ ...prev, ...(call ? { [call.id]: 'done' as CallPhase } : {}) }))
    setCall(null)
    setToast('Séance validée.')
  }

  const pickDoc = (index: number) => {
    docTarget.current = index
    docInput.current?.click()
  }

  const onDocFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.currentTarget.files?.[0]
    if (!file) return
    const index = docTarget.current
    setDocs(prev => prev.map((d, i) => (i === index ? { file: file.name } : d)))
    setToast('Justificatif mis à jour.')
    e.currentTarget.value = ''
  }

  const sendMessage = () => {
    const id = thread
    const text = draft.trim()
    if (!id || !text) return
    const time = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
    setThreads(prev => ({ ...prev, [id]: [...prev[id], { from: 'coach', text, time }] }))
    setDraft('')
    haptic('light')
  }

  const sendGroupMessage = () => {
    const text = groupDraft.trim()
    if (!text) return
    const time = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
    setGroupMessages(prev => [...prev, { from: 'coach', text, time }])
    setGroupDraft('')
    haptic('light')
  }

  const validateSynth = (id: string) => {
    haptic('success')
    setSynthDone(prev => ({ ...prev, [id]: true }))
    setToast('Synthèse validée. Elle rejoint la fiche de l’élève.')
  }

  const synthPending = AI_SUMMARIES.filter(s => !synthDone[s.id]).length
  const studentTandem = student ? coacheeTandems.find(t => t.studentId === student) : undefined

  const toggleTandem = (active: boolean) => {
    if (!studentTandem) return
    haptic(active ? 'success' : 'light')
    setCoacheeTandems(prev => prev.map(t => (t.id === studentTandem.id ? { ...t, active } : t)))
    setToast(active ? 'Tandem ouvert. Chaque coach garde son périmètre.' : 'Tandem fermé. L’archive reste consultable.')
  }

  const requestTandem = () => {
    if (!student || studentTandem) return
    haptic('success')
    setCoacheeTandems(prev => [
      ...prev,
      {
        id: `tandem-${student}-${Date.now()}`,
        studentId: student,
        studentName: STUDENTS[student].name,
        coachIds: ['camille', 'nora'],
        coachNames: ['Camille Renard', 'Nora Benali'],
        active: false,
        studentConsent: false,
        since: 'Demande envoyée à l’instant',
      },
    ])
    setToast(`Demande envoyée à Nora. ${STUDENTS[student].first} doit encore consentir.`)
  }

  return (
    <div className="phone c2-phone">
      <input
        ref={docInput}
        type="file"
        accept=".pdf,.jpg,.jpeg,.png"
        hidden
        onChange={onDocFile}
      />

      {step === 'choose' && (
        <ChooseScreen onCoach={() => setStep('verify')} onFindCoach={onFindCoach} onExit={onExit} />
      )}

      {step === 'verify' && (
        <VerifyScreen
          verified={verified}
          stripe={stripe}
          docs={docs}
          onBack={() => setStep('choose')}
          onConnect={() => setStripe('connecting')}
          onPickDoc={pickDoc}
          onContinue={() => setStep('profile')}
        />
      )}

      {step === 'profile' && (
        <ProfileScreen
          photo={photo}
          onPhoto={setPhoto}
          bio={bio}
          setBio={setBio}
          specs={specs}
          toggleSpec={toggleSpec}
          format={format}
          setFormat={setFormat}
          price={price}
          setPrice={setPrice}
          published={published}
          canPublish={canPublish}
          onPublish={publish}
          contentSummary={`${contents.length} contenus · ${contents.filter(c => !c.published).length} brouillon${contents.filter(c => !c.published).length > 1 ? 's' : ''}`}
          onOpenContents={() => setStep('contents')}
          onOpenBusiness={() => setStep('business')}
          onOpenInvite={() => setInviteOpen(true)}
          onExit={onExit}
          onBack={published ? undefined : () => setStep('verify')}
        />
      )}

      {step === 'agenda' && (
        <AgendaScreen
          model={agenda}
          defaultPrice={priceValue || 65}
          onOpenStudent={id => openStudent(id, 'agenda')}
        />
      )}

      {step === 'home' && (
        <HomeScreen
          dateLabel={fullDate(todayIso).toUpperCase()}
          booking={myBooking}
          photo={photo}
          validated={validated}
          callPhase={callPhases.alex ?? 'upcoming'}
          adminDone={adminDone}
          unavailable={!coachOpen}
          synthPending={synthPending}
          onToggleAvailability={() => { haptic('light'); setCoachOpen(!coachOpen) }}
          onOpenAgenda={() => goTab('agenda')}
          onOpenCall={() => openCall('alex', '09:00')}
          onAlert={handleAlert}
          onOpenNotifications={() => setNotificationsOpen(true)}
          onOpenEva={() => setEvaOpen(true)}
          onOpenInvite={() => setInviteOpen(true)}
          onProfile={() => goTab('profile')}
        />
      )}

      {step === 'clients' && (
        <ClientsScreen
          scope={clientScope}
          setScope={setClientScope}
          share={myShare}
          callPhase={callPhases.group ?? 'upcoming'}
          onOpenStudent={id => openStudent(id, 'clients')}
          onOpenCall={openCall}
          onGroupMessage={() => { setGroupThread(true); setStep('messages') }}
        />
      )}

      {step === 'business' && (
        <BusinessScreen
          onBack={() => goTab('profile')}
          onWithdraw={() => { haptic('success'); setToast(`Versement de ${BUSINESS.nextPayout.toLocaleString('fr-FR')} € programmé.`) }}
          onRemind={() => setToast('Relance envoyée par EVA.')}
        />
      )}

      {step === 'contents' && (
        <ContentsScreen
          contents={contents}
          filter={contentFilter}
          setFilter={setContentFilter}
          freeUsed={freeUsed}
          onToggle={toggleContent}
          onNew={() => setContentSheet(true)}
          onBack={() => goTab('profile')}
        />
      )}

      {step === 'student' && student && (
        <StudentScreen
          student={STUDENTS[student]}
          validated={validated && student === 'alex'}
          booking={student === 'alex' ? myBooking : null}
          share={student === 'alex' ? myShare : null}
          tandem={studentTandem}
          callPhase={callPhases[student] ?? 'upcoming'}
          nextLabel={CLIENT_NEXT[student]}
          onBack={() => setStep(studentBack)}
          onMessage={() => openThread(student)}
          onVisio={() => openCall(student, student === 'alex' && myBooking ? myBooking.time : CLIENT_NEXT[student].split(' · ').pop())}
          onTandem={() => setTandemOpen(true)}
        />
      )}

      {step === 'messages' && !thread && !groupThread && (
        <MessagesScreen
          threads={threads}
          unread={unread}
          onOpenThread={openThread}
          onOpenGroup={() => setGroupThread(true)}
        />
      )}

      {step === 'messages' && thread && (
        <ThreadScreen
          student={STUDENTS[thread]}
          messages={threads[thread]}
          draft={draft}
          setDraft={setDraft}
          onSend={sendMessage}
          onBack={() => setThread(null)}
        />
      )}

      {step === 'messages' && groupThread && (
        <ThreadScreen
          student={GROUP_STUDENT}
          messages={groupMessages}
          draft={groupDraft}
          setDraft={setGroupDraft}
          onSend={sendGroupMessage}
          onBack={() => setGroupThread(false)}
        />
      )}

      {showNav && (
        <nav className="c2-nav" aria-label="Navigation coach">
          {([
            { id: 'home', icon: 'home', label: 'Accueil' },
            { id: 'agenda', icon: 'calendar', label: 'Agenda' },
            { id: 'clients', icon: 'users', label: 'Clients' },
            { id: 'messages', icon: 'chat', label: 'Messages' },
            { id: 'profile', icon: 'user', label: 'Profil' },
          ] as const).map(t => (
            <button
              key={t.id}
              type="button"
              className={'c2-nav-btn' + (step === t.id ? ' is-on' : '')}
              onClick={() => goTab(t.id)}
              aria-current={step === t.id ? 'page' : undefined}
            >
              <span className="c2-nav-ico">
                <Icon name={t.icon} size={21} strokeWidth={step === t.id ? 2 : 1.65} />
                {t.id === 'messages' && unread.length > 0 && <i className="c2-nav-dot" />}
              </span>
              <span>{t.label}</span>
            </button>
          ))}
        </nav>
      )}

      {confirm && (
        <ConfirmSheet
          onConfirm={() => { setValidated(true); setConfirm(false); setToast('Séance validée.') }}
          onClose={() => setConfirm(false)}
        />
      )}

      {call && callTarget && (
        <VisioSheet
          target={callTarget}
          phase={call.phase}
          onJoin={() => updateCallPhase('live')}
          onEnd={() => updateCallPhase('done')}
          onValidate={validateCall}
          onClose={() => setCall(null)}
        />
      )}

      {adminOpen && (
        <AdminSheet
          done={adminDone}
          onApprove={() => { haptic('success'); setAdminDone(true); setAdminOpen(false); setToast('Facture validée. EVA s’occupe du reste.') }}
          onClose={() => setAdminOpen(false)}
        />
      )}

      {contentSheet && (
        <ContentSheet
          freeLeft={3 - freeUsed}
          onClose={() => setContentSheet(false)}
          onSave={addContent}
        />
      )}

      {notificationsOpen && (
        <NotificationsSheet onClose={() => setNotificationsOpen(false)} onAlert={handleAlert} />
      )}

      {evaOpen && (
        <EvaSheet
          done={adminDone}
          synthDone={synthDone}
          onValidate={validateSynth}
          onOpenAdmin={() => { setEvaOpen(false); setAdminOpen(true) }}
          onClose={() => setEvaOpen(false)}
        />
      )}

      {inviteOpen && (
        <InviteSheet
          invited={invited}
          onInvite={id => {
            haptic('success')
            setInvited(prev => [...prev, id])
            setToast(`Invitation envoyée à ${STUDENTS[id as StudentId]?.first ?? 'votre client'}.`)
          }}
          onClose={() => setInviteOpen(false)}
        />
      )}

      {tandemOpen && student && (
        <TandemSheet
          tandem={studentTandem}
          student={STUDENTS[student]}
          onToggle={toggleTandem}
          onRequest={requestTandem}
          onClose={() => setTandemOpen(false)}
        />
      )}

      {toast && <div className="c2-toast" role="status">{toast}</div>}
    </div>
  )
}

/* ============================================================
   1 · Onboarding — le choix
   ============================================================ */

function ChooseScreen({ onCoach, onFindCoach, onExit }: {
  onCoach: () => void
  onFindCoach: () => void
  onExit: () => void
}) {
  return (
    <div className="c2-screen c2-choose">
      <header className="c2-choose-head">
        <span className="c2-wordmark">EVOL</span>
        <button type="button" className="c2-icon" onClick={onExit} aria-label="Fermer l’espace coach">
          <Icon name="close" size={18} />
        </button>
      </header>

      <div className="c2-choose-body">
        <span className="c2-eyebrow">ESPACE COACH</span>
        <h1>Commençons<br />par vous.</h1>
        <p>Gérez votre clientèle et vos créneaux. Un espace calme, pensé pour le terrain.</p>

        <div className="c2-choices">
          <button type="button" className="c2-choice is-accent" onClick={onCoach}>
            <span className="c2-choice-ico"><Icon name="activity" size={20} strokeWidth={1.9} /></span>
            <span className="c2-choice-copy">
              <strong>Je suis coach</strong>
              <span>Gérer mes élèves et mes créneaux</span>
            </span>
            <Icon name="arrow-right" size={18} />
          </button>

          <button type="button" className="c2-choice" onClick={onFindCoach}>
            <span className="c2-choice-ico"><Icon name="search" size={19} strokeWidth={1.9} /></span>
            <span className="c2-choice-copy">
              <strong>Je cherche un coach</strong>
              <span>Trouver le bon accompagnement</span>
            </span>
            <Icon name="arrow-right" size={18} />
          </button>
        </div>
      </div>

      <p className="c2-choose-foot">Vous pourrez changer d’espace à tout moment.</p>
    </div>
  )
}

/* ============================================================
   2 · Vérification
   ============================================================ */

function VerifyScreen({ verified, stripe, docs, onBack, onConnect, onPickDoc, onContinue }: {
  verified: boolean
  stripe: StripeState
  docs: Doc[]
  onBack: () => void
  onConnect: () => void
  onPickDoc: (index: number) => void
  onContinue: () => void
}) {
  return (
    <div className="c2-screen">
      <C2Bar
        title="Vérification"
        onBack={onBack}
        right={<span className="c2-step">1 / 2</span>}
      />

      <main className="c2-scroll c2-page">
        <div className="c2-page-head">
          <span className="c2-eyebrow">VÉRIFICATION</span>
          <h1>Une vérification,<br />puis vous êtes visible.</h1>
          <p>Trois éléments suffisent. Vos documents ne sont jamais partagés avec vos élèves.</p>
        </div>

        <section className={'c2-status' + (verified ? ' is-ok' : '')} aria-live="polite">
          <span className="c2-status-ico">
            <Icon name={verified ? 'check' : 'clock'} size={19} strokeWidth={2} />
          </span>
          <div className="c2-status-copy">
            <strong>{verified ? 'Compte validé' : 'Vérification en attente'}</strong>
            <span>
              {verified
                ? 'Diplômes, assurance et paiements : tout est en règle.'
                : 'Diplômes et assurance validés. Il reste à relier vos paiements.'}
            </span>
          </div>
        </section>

        <section className="c2-card c2-docs">
          <div className="c2-card-head">
            <span>Justificatifs</span>
            <span className="c2-count">{stripe === 'on' ? '3 sur 3' : '2 sur 3'}</span>
          </div>

          <button type="button" className="c2-doc" onClick={() => onPickDoc(0)}>
            <span className="c2-doc-ico"><Icon name="award" size={18} /></span>
            <span className="c2-doc-copy">
              <strong>Diplôme d’État</strong>
              <span>{docs[0].file}</span>
            </span>
            <span className="c2-ok"><Icon name="check" size={11} strokeWidth={2.4} /> Validé</span>
          </button>

          <button type="button" className="c2-doc" onClick={() => onPickDoc(1)}>
            <span className="c2-doc-ico"><Icon name="shield" size={18} /></span>
            <span className="c2-doc-copy">
              <strong>Assurance RC Pro</strong>
              <span>{docs[1].file}</span>
            </span>
            <span className="c2-ok"><Icon name="check" size={11} strokeWidth={2.4} /> Validé</span>
          </button>

          <div className="c2-doc">
            <span className="c2-doc-ico"><Icon name="card" size={18} /></span>
            <span className="c2-doc-copy">
              <strong>Paiements Stripe</strong>
              <span>{stripe === 'on' ? 'Compte relié · virements sous 2 jours' : 'Encaissez vos séances en ligne'}</span>
            </span>
            {stripe === 'on' ? (
              <span className="c2-ok"><Icon name="check" size={11} strokeWidth={2.4} /> Connecté</span>
            ) : (
              <button
                type="button"
                className="c2-doc-btn"
                onClick={onConnect}
                disabled={stripe === 'connecting'}
              >
                {stripe === 'connecting' ? 'Connexion…' : 'Connecter'}
              </button>
            )}
          </div>

          <p className="c2-doc-hint">Touchez un justificatif pour le remplacer.</p>
        </section>

      </main>

      <div className="c2-actionbar">
        <button type="button" className="c2-btn" disabled={!verified} onClick={onContinue}>
          {verified ? 'Continuer vers mon profil' : 'Reliez Stripe pour continuer'}
          {verified && <Icon name="arrow-right" size={17} />}
        </button>
        <p className="c2-cta-hint"><Icon name="lock" size={12} /> Données chiffrées · conservées en Europe.</p>
      </div>
    </div>
  )
}

/* ============================================================
   3 · Profil coach
   ============================================================ */

function ProfileScreen({ photo, onPhoto, bio, setBio, specs, toggleSpec, format, setFormat, price, setPrice, published, canPublish, onPublish, contentSummary, onOpenContents, onOpenBusiness, onOpenInvite, onBack, onExit }: {
  photo: string
  onPhoto: (src: string) => void
  bio: string
  setBio: (v: string) => void
  specs: Spec[]
  toggleSpec: (s: Spec) => void
  format: Format
  setFormat: (f: Format) => void
  price: string
  setPrice: (v: string) => void
  published: boolean
  canPublish: boolean
  onPublish: () => void
  contentSummary: string
  onOpenContents: () => void
  onOpenBusiness: () => void
  onOpenInvite: () => void
  onBack?: () => void
  onExit: () => void
}) {
  const photoInput = useRef<HTMLInputElement>(null)

  const pickPhoto = (file?: File) => {
    if (!file || !file.type.startsWith('image/')) return
    const reader = new FileReader()
    reader.onload = () => { if (typeof reader.result === 'string') onPhoto(reader.result) }
    reader.readAsDataURL(file)
  }

  return (
    <div className="c2-screen">
      <C2Bar
        title="Profil coach"
        onBack={onBack}
        right={published
          ? <span className="c2-pill is-live">Publié</span>
          : <span className="c2-step">2 / 2</span>}
      />

      <main className="c2-scroll c2-page c2-profile">
        <section className="c2-card c2-identity">
          <div className="c2-identity-top">
            <button type="button" className="c2-photo" onClick={() => photoInput.current?.click()} aria-label="Changer la photo de profil">
              <img src={photo} alt="" />
              <span className="c2-photo-badge"><Icon name="camera" size={13} /></span>
            </button>
            <div className="c2-identity-copy">
              <strong>Camille Renard</strong>
              <span>Coach course à pied · Lyon</span>
            </div>
          </div>

          <label className="c2-bio">
            <span className="c2-field-label">Bio courte <em>{bio.length} / 160</em></span>
            <textarea
              value={bio}
              maxLength={160}
              rows={2}
              onChange={e => setBio(e.target.value)}
              placeholder="Votre approche, en deux phrases."
            />
          </label>

          <input
            ref={photoInput}
            type="file"
            accept="image/*"
            hidden
            onChange={e => {
              const input = e.currentTarget
              pickPhoto(input.files?.[0])
              input.value = ''
            }}
          />
        </section>

        <section className="c2-card c2-offer">
          <div className="c2-field">
            <span className="c2-field-label">Spécialités <em>{specs.length} / 3</em></span>
            <div className="c2-chips">
              {SPECS.map(s => (
                <button
                  key={s}
                  type="button"
                  className={'c2-chip' + (specs.includes(s) ? ' is-on' : '')}
                  onClick={() => toggleSpec(s)}
                  aria-pressed={specs.includes(s)}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="c2-field">
            <span className="c2-field-label">Formats</span>
            <div className="c2-seg" role="group" aria-label="Format des séances">
              {FORMATS.map(f => (
                <button
                  key={f}
                  type="button"
                  className={format === f ? 'is-on' : ''}
                  onClick={() => setFormat(f)}
                  aria-pressed={format === f}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div className="c2-field c2-price">
            <span className="c2-field-label">Tarif par séance</span>
            <div className="c2-price-row">
              <input
                value={price}
                inputMode="numeric"
                aria-label="Tarif par séance en euros"
                onChange={e => setPrice(e.target.value.replace(/\D/g, '').slice(0, 3))}
              />
              <span>€</span>
            </div>
          </div>
        </section>

        {published && (
          <section className="c2-tools" aria-label="Espace professionnel">
            <button type="button" className="c2-tool" onClick={onOpenContents}>
              <span className="c2-tool-ico"><Icon name="file" size={17} /></span>
              <span className="c2-tool-copy">
                <strong>Contenus & programmes</strong>
                <em>{contentSummary}</em>
              </span>
              <Icon name="chevron-right" size={16} />
            </button>
            <button type="button" className="c2-tool" onClick={onOpenBusiness}>
              <span className="c2-tool-ico"><Icon name="chart" size={17} /></span>
              <span className="c2-tool-copy">
                <strong>Business</strong>
                <em>Revenus, objectifs & paiements</em>
              </span>
              <Icon name="chevron-right" size={16} />
            </button>
            <button type="button" className="c2-tool" onClick={onOpenInvite}>
              <span className="c2-tool-ico"><Icon name="users" size={17} /></span>
              <span className="c2-tool-copy">
                <strong>Inviter mes clients</strong>
                <em>Fidéliser · suivre leur progression</em>
              </span>
              <Icon name="chevron-right" size={16} />
            </button>
          </section>
        )}

      </main>

      <div className="c2-actionbar">
        <button type="button" className="c2-btn" disabled={!canPublish} onClick={onPublish}>
          {published ? 'Enregistrer les modifications' : 'Publier mon profil'}
          {!published && <Icon name="arrow-right" size={17} />}
        </button>
        <p className="c2-cta-hint">
          <Icon name="eye" size={12} />
          {published
            ? 'Vos modifications sont visibles immédiatement.'
            : canPublish
              ? 'Votre profil devient visible dès la publication.'
              : 'Ajoutez une bio, une spécialité et un tarif pour publier.'}
        </p>
        {published && (
          <button type="button" className="c2-quit" onClick={onExit}>Quitter l’espace coach</button>
        )}
      </div>
    </div>
  )
}

/* ============================================================
   5 · Accueil coach
   ============================================================ */

const BOOKING_MODALITY: Record<CoacheeBooking['modality'], string> = { visio: 'Visio', presentiel: 'Présentiel', appel: 'Appel' }
const BOOKING_FORMAT: Record<CoacheeBooking['format'], string> = { prive: 'Privé', groupe: 'Groupe' }

function HomeScreen({ dateLabel, booking, photo, validated, callPhase, adminDone, unavailable, synthPending, onToggleAvailability, onOpenCall, onAlert, onOpenNotifications, onOpenEva, onOpenAgenda, onOpenInvite, onProfile }: {
  dateLabel: string
  booking: CoacheeBooking | null
  photo: string
  validated: boolean
  callPhase: CallPhase
  adminDone: boolean
  unavailable: boolean
  synthPending: number
  onToggleAvailability: () => void
  onOpenCall: () => void
  onAlert: (alert: Alert) => void
  onOpenNotifications: () => void
  onOpenEva: () => void
  onOpenAgenda: () => void
  onOpenInvite: () => void
  onProfile: () => void
}) {
  return (
    <div className="c2-screen">
      <main className="c2-scroll c2-home">
        <header className="c2-home-head">
          <div>
            <span className="c2-eyebrow">{dateLabel}</span>
            <h1>Bonjour<br /><span className="c2-grad-text">Camille.</span></h1>
          </div>
          <button type="button" className="c2-avatar-btn" onClick={onProfile} aria-label="Voir mon profil">
            <img src={photo} alt="" />
          </button>
        </header>

        <button
          type="button"
          role="switch"
          className={'c2-availbar' + (unavailable ? ' is-off' : '')}
          onClick={onToggleAvailability}
          aria-checked={!unavailable}
          aria-label={unavailable ? 'Ouvrir mes créneaux de réservation' : 'Fermer mes créneaux de réservation'}
        >
          <span className="c2-availbar-dot" aria-hidden="true" />
          <span className="c2-availbar-copy">
            <strong>{unavailable ? 'Fermé' : 'Vos créneaux sont ouverts'}</strong>
            <em>{unavailable ? 'Aucune réservation possible pour le moment.' : 'Les élèves peuvent réserver cette semaine.'}</em>
          </span>
          <span className="c2-availbar-switch" aria-hidden="true"><i /></span>
        </button>

        <section className="c2-alerts" aria-label="Signaux à surveiller">
          <div className="c2-sec-head">
            <h2>À surveiller</h2>
            <button type="button" className="c2-sec-link" onClick={onOpenNotifications}>Tout voir</button>
          </div>
          <div className="c2-alert-list">
            {ALERTS.slice(0, 3).map(a => {
              const details = ALERT_DETAILS[a.id]
              return (
                <div key={a.id} className={'c2-alert is-' + a.tone}>
                  <span className="c2-alert-dot" aria-hidden="true" />
                  <p>
                    <strong>{STUDENTS[a.id].first}</strong> · {a.cause}
                    {details.length > 1 && <em className="c2-alert-count">+{details.length - 1}</em>}
                  </p>
                  <button type="button" onClick={() => onAlert(a)}>
                    {a.label} <Icon name="arrow-right" size={11} />
                  </button>
                </div>
              )
            })}
          </div>
        </section>

        <section className={'c2-today' + (callPhase === 'live' ? ' is-live' : '')} aria-label="Prochaine séance">
          <div className="c2-today-top">
            <span className="c2-eyebrow">PROCHAINE SÉANCE</span>
            <span className={'c2-state is-' + callPhase}>
              {callPhase === 'live' && <i aria-hidden="true" />}
              {CALL_LABEL[callPhase]}
            </span>
          </div>
          <div className="c2-today-person">
            <span className="c2-today-avatar">
              <img src={STUDENTS.alex.photo} alt="" />
            </span>
            <div className="c2-today-copy">
              <h2>Alex Martin</h2>
              <p>Aujourd’hui · 09:00 · Visio · 45 min</p>
            </div>
            <span className="c2-today-orb"><U3Orb size={38} /></span>
          </div>
          <p className="c2-today-note">
            {callPhase === 'done'
              ? validated ? 'Séance terminée et validée. Le compte-rendu est prêt.' : 'Séance terminée. Validez-la pour clôturer.'
              : callPhase === 'live'
                ? 'Alex est dans la salle d’attente.'
                : 'Mobilité · hanches & dos. Dernier point : sommeil à surveiller.'}
          </p>
          <button type="button" className="c2-btn c2-today-btn" onClick={onOpenCall}>
            <Icon name={callPhase === 'done' ? 'check' : 'video'} size={17} />
            {callPhase === 'upcoming'
              ? 'Lancer la visio'
              : callPhase === 'live'
                ? 'Rejoindre la séance'
                : validated ? 'Séance validée' : 'Voir le récapitulatif'}
          </button>
          <div className="c2-today-foot">
            <span>Puis · Groupe Force & mobilité · mer. 18:00</span>
            <button type="button" onClick={onOpenAgenda}>Agenda <Icon name="chevron-right" size={12} /></button>
          </div>
        </section>

        <button type="button" className="c2-eva-summary" onClick={onOpenEva}>
          <span className="c2-eva-summary-head">
            <span className="c2-eva-orb"><U3Orb size={36} /></span>
            <span className="c2-eva-copy">
              <strong>{synthPending > 0 ? `${synthPending} synthèses prêtes` : 'Synthèses à jour'}</strong>
              <em>{adminDone ? 'Rien d’autre ne requiert votre accord.' : 'Et 1 facture attend votre accord.'}</em>
            </span>
            <span className="c2-eva-go"><Icon name="arrow-right" size={15} /></span>
          </span>
          <span className="c2-eva-bars" aria-hidden="true">
            {AI_SUMMARIES.slice(0, 3).map(s => (
              <span key={s.id} className="c2-eva-bar">
                <i style={{ height: `${s.bars[0]}%` }} />
                <i style={{ height: `${s.bars[1]}%` }} />
                <i style={{ height: `${s.bars[2]}%` }} />
                <em>{s.name}</em>
              </span>
            ))}
          </span>
          <span className="c2-eva-foot">
            <span>Lecture par EVA · prêt à valider ou ajuster</span>
            <span>{synthPending > 0 ? 'Relire' : 'Ouvrir'}</span>
          </span>
        </button>

        <button type="button" className="c2-loyalty" onClick={onOpenInvite}>
          <span className="c2-loyalty-ico"><Icon name="users" size={16} /></span>
          <span><strong>Inviter mes clients existants</strong><em>Suivre leur progression dans EVOL</em></span>
          <Icon name="chevron-right" size={15} />
        </button>

        {booking && (
          <button type="button" className="c2-booking-banner" onClick={onOpenAgenda}>
            <span className="c2-booking-ico"><Icon name="calendar" size={17} /></span>
            <span>
              <em>NOUVELLE RÉSERVATION</em>
              <strong>Alex · {fullDate(booking.date)} · {booking.time}</strong>
              <span>{BOOKING_MODALITY[booking.modality]} · {BOOKING_FORMAT[booking.format]} · {booking.price} €</span>
            </span>
            <Icon name="chevron-right" size={16} />
          </button>
        )}
      </main>
    </div>
  )
}

/* ============================================================
   6 · Fiche élève
   ============================================================ */

function StudentScreen({ student, validated, booking, share, tandem, callPhase, nextLabel, onBack, onMessage, onVisio, onTandem }: {
  student: Student
  validated: boolean
  booking: CoacheeBooking | null
  share: CoacheeShare | null
  tandem: CoacheeTandem | undefined
  callPhase: CallPhase
  nextLabel: string
  onBack: () => void
  onMessage: () => void
  onVisio: () => void
  onTandem: () => void
}) {
  const [details, setDetails] = useState(false)

  return (
    <div className="c2-screen">
      <C2Bar title="Fiche élève" onBack={onBack} />

      <main className="c2-scroll c2-page">
        <section className="c2-student">
          <img className="c2-student-photo" src={student.photo} alt="" />
          <span className="c2-eyebrow">ÉLÈVE · {student.since.toUpperCase()}</span>
          <h1>{student.name}</h1>
          <p className="c2-student-meta">{student.program} · dernière activité {student.lastActivity}</p>
        </section>

        <section className="c2-card c2-focus" aria-label="Objectif en cours">
          <span className="c2-eyebrow">CE QU’ON TRAVAILLE</span>
          <h2>{student.goal}</h2>
          <p>{student.summary}</p>
          <div className="c2-focus-action">
            <span><Icon name="clock" size={12} /> {student.lastAction}</span>
            <span className="c2-tag is-shared">{share ? `${share.metrics.length} données partagées` : 'Sans partage'}</span>
          </div>
        </section>

        <section className="c2-card c2-sessions">
          <div className="c2-sess-row">
            <div className="c2-sess-top">
              <span className="c2-sess-label">PROCHAINE SÉANCE</span>
              <span className={'c2-state is-' + callPhase}>
                {callPhase === 'live' && <i aria-hidden="true" />}
                {CALL_LABEL[callPhase]}
              </span>
            </div>
            <div className="c2-sess-main">
              <strong>
                {booking
                  ? `${fullDate(booking.date)} · ${booking.time}`
                  : nextLabel}
              </strong>
              <span className="c2-tag is-confirmed">
                {booking ? BOOKING_MODALITY[booking.modality] : 'Visio'}
              </span>
            </div>
            <button type="button" className="c2-btn c2-visio-btn" onClick={onVisio}>
              <Icon name={callPhase === 'done' ? 'check' : 'video'} size={16} />
              {callPhase === 'upcoming'
                ? 'Lancer la visio'
                : callPhase === 'live'
                  ? 'Rejoindre la séance'
                  : validated ? 'Séance validée' : 'Voir le récapitulatif'}
            </button>
          </div>
        </section>

        <section className="c2-card c2-signals" aria-label="Signaux en cours">
          <div className="c2-sec-head">
            <h2>Signaux</h2>
            <span>{student.signals.length} en cours</span>
          </div>
          {student.signals.map(s => (
            <div key={s.label} className={'c2-signal is-' + s.tone}>
              <i aria-hidden="true" />
              <span>{s.label}</span>
              <strong>{s.value}</strong>
            </div>
          ))}
        </section>

        <button
          type="button"
          className={'c2-more' + (details ? ' is-open' : '')}
          onClick={() => { haptic('light'); setDetails(v => !v) }}
          aria-expanded={details}
        >
          <span>Périmètre partagé & tandem</span>
          <Icon name="chevron-right" size={15} />
        </button>

        {details && (
          <div className="c2-details">
            <section className="c2-card c2-shared">
              <span className="c2-eyebrow">DONNÉES PARTAGÉES</span>
              {share && share.metrics.length > 0 ? (
                <>
                  <div className="c2-share-head">
                    <span className="c2-share-ico"><Icon name="eye" size={15} /></span>
                    <p><strong>{share.metrics.length} données partagées</strong><em>Objectif : {share.goal}</em></p>
                    <span className="c2-tag is-shared">Consentement actif</span>
                  </div>
                  <div className="c2-share-list">
                    {share.metrics.map(m => (
                      <div key={m.key} className="c2-share-row">
                        <span>{m.label}</span>
                        <strong>{m.value}</strong>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <p className="c2-share-empty">Aucune métrique partagée. {student.first} voit uniquement sa prochaine séance et ses messages.</p>
              )}
              <p className="c2-share-note"><Icon name="lock" size={11} /> Ce périmètre est le vôtre. Les autres coachs ne sont pas visibles.</p>
            </section>

            <section className="c2-card c2-tandem-card">
              <div className="c2-sec-head">
                <h2>Tandem coachs</h2>
                <span className={tandem?.active ? 'is-on' : ''}>{tandem?.active ? 'Ouvert' : tandem ? 'En attente' : 'Aucun'}</span>
              </div>
              <p>
                {tandem?.active
                  ? 'Un espace commun avec Nora pour coordonner le suivi. Chacun garde son périmètre.'
                  : tandem
                    ? 'La demande doit être validée des deux côtés et par l’élève.'
                    : 'Demandez un coup d’œil à un autre coach sur ce qui a été travaillé.'}
              </p>
              <button type="button" className="c2-btn c2-btn-quiet" onClick={onTandem}>
                <Icon name="users" size={16} /> {tandem?.active ? 'Ouvrir l’espace tandem' : tandem ? 'Voir la demande' : 'Demander un tandem'}
              </button>
            </section>
          </div>
        )}

        <div className="c2-cta">
          <button type="button" className="c2-btn c2-btn-quiet c2-message-btn" onClick={onMessage}>
            <Icon name="chat" size={17} /> Envoyer un message
          </button>
        </div>
      </main>
    </div>
  )
}

/* ============================================================
   7 · Messagerie
   ============================================================ */

function MessagesScreen({ threads, unread, onOpenThread, onOpenGroup }: {
  threads: Record<StudentId, Message[]>
  unread: StudentId[]
  onOpenThread: (id: StudentId) => void
  onOpenGroup: () => void
}) {
  const ids: StudentId[] = ['alex', 'sofia', 'leila']

  return (
    <div className="c2-screen">
      <main className="c2-scroll c2-page c2-messages">
        <div className="c2-page-head">
          <span className="c2-eyebrow c2-eyebrow-orb"><C2OrbMark size={12} /> MESSAGERIE</span>
          <h1>Messages</h1>
          <p>En privé ou avec le groupe, sans quitter le suivi.</p>
        </div>

        <div className="c2-convos">
          <button type="button" className="c2-convo c2-convo-group" onClick={onOpenGroup}>
            <span className="c2-convo-avatar c2-convo-stack">
              {ids.slice(0, 3).map(id => <img key={id} src={STUDENTS[id].photo} alt="" />)}
            </span>
            <span className="c2-convo-copy">
              <span className="c2-convo-top">
                <strong>{GROUP.name}</strong>
                <em>lun.</em>
              </span>
              <span className="c2-convo-preview">Mercredi on travaille la mobilité avant le circuit.</span>
            </span>
            <Icon name="chevron-right" size={15} />
          </button>
          {ids.map(id => {
            const s = STUDENTS[id]
            const list = threads[id]
            const last = list[list.length - 1]
            const isUnread = unread.includes(id)
            return (
              <button key={id} type="button" className="c2-convo" onClick={() => onOpenThread(id)}>
                <span className="c2-convo-avatar">
                  <img src={s.photo} alt="" />
                  {isUnread && <i />}
                </span>
                <span className="c2-convo-copy">
                  <span className="c2-convo-top">
                    <strong>{s.name}</strong>
                    <em>{last.time}</em>
                  </span>
                  <span className={'c2-convo-preview' + (isUnread ? ' is-unread' : '')}>{last.text}</span>
                </span>
                <Icon name="chevron-right" size={15} />
              </button>
            )
          })}
        </div>

        <p className="c2-privacy"><Icon name="lock" size={12} /> Échanges privés · visibles de vous et votre élève uniquement.</p>
      </main>
    </div>
  )
}

function ThreadScreen({ student, messages, draft, setDraft, onSend, onBack }: {
  student: Student
  messages: Message[]
  draft: string
  setDraft: (v: string) => void
  onSend: () => void
  onBack: () => void
}) {
  const body = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = body.current
    if (el) el.scrollTop = el.scrollHeight
  }, [messages])

  return (
    <div className="c2-screen c2-chat">
      <header className="c2-chat-head">
        <button type="button" className="c2-icon" onClick={onBack} aria-label="Retour aux messages">
          <Icon name="chevron-left" size={19} />
        </button>
        <img className="c2-chat-avatar" src={student.photo} alt="" />
        <div className="c2-chat-id">
          <strong>{student.name}</strong>
          <span>{student.program}</span>
        </div>
      </header>

      <div className="c2-chat-body" ref={body}>
        <div className="c2-day-sep">Aujourd’hui</div>
        {messages.map((m, i) => (
          <div key={`${m.time}-${i}`} className={'c2-msg-row ' + (m.from === 'coach' ? 'is-me' : 'is-them')}>
            <div>
              <div className="c2-bubble">{m.text}</div>
              <span className="c2-msg-time">{m.time}</span>
            </div>
          </div>
        ))}
      </div>

      <form
        className="c2-composer"
        onSubmit={e => { e.preventDefault(); onSend() }}
      >
        <input
          value={draft}
          onChange={e => setDraft(e.target.value)}
          placeholder={`Écrire à ${student.first}…`}
          aria-label={`Écrire à ${student.first}`}
        />
        <button type="submit" className="c2-send" disabled={!draft.trim()} aria-label="Envoyer">
          <Icon name="send" size={18} />
        </button>
      </form>
    </div>
  )
}

/* ============================================================
   8 · Clients & groupe
   ============================================================ */

function ClientsScreen({ scope, setScope, share, callPhase, onOpenStudent, onOpenCall, onGroupMessage }: {
  scope: ClientScope
  setScope: (s: ClientScope) => void
  share: CoacheeShare | null
  callPhase: CallPhase
  onOpenStudent: (id: StudentId) => void
  onOpenCall: (id: CallTarget, time?: string) => void
  onGroupMessage: () => void
}) {
  const ids = GROUP.members

  return (
    <div className="c2-screen">
      <main className="c2-scroll c2-page c2-clients">
        <div className="c2-page-head">
          <span className="c2-eyebrow c2-eyebrow-orb"><C2OrbMark size={12} /> SUIVI</span>
          <h1>Clients</h1>
          <p>Individuels et groupes au même endroit, sans perdre le fil.</p>
        </div>

        <div className="c2-seg c2-scope" role="group" aria-label="Vue des clients">
          <button type="button" className={scope === 'solo' ? 'is-on' : ''} onClick={() => setScope('solo')} aria-pressed={scope === 'solo'}>
            Individuels
          </button>
          <button type="button" className={scope === 'group' ? 'is-on' : ''} onClick={() => setScope('group')} aria-pressed={scope === 'group'}>
            Groupes
          </button>
        </div>

        {scope === 'solo' ? (
          <div className="c2-client-list">
            {ids.map(id => {
              const s = STUDENTS[id]
              const signal = s.signals[0]
              const shared = id === 'alex' && share ? share.metrics.length : 0
              return (
                <button key={id} type="button" className="c2-client" onClick={() => onOpenStudent(id)}>
                  <span className="c2-client-avatar"><img src={s.photo} alt="" /></span>
                  <span className="c2-client-main">
                    <span className="c2-client-top">
                      <strong>{s.name}</strong>
                      <em>{CLIENT_NEXT[id]}</em>
                    </span>
                    <span className="c2-client-signal">
                      <i className={'c2-tone is-' + signal.tone} />
                      {signal.label} · {signal.value}
                    </span>
                    <span className="c2-client-foot">
                      <span className="c2-client-status">Actif · dernière activité {s.lastActivity}</span>
                      <span>{shared ? `${shared} métriques partagées` : 'Pas de partage'}</span>
                    </span>
                  </span>
                  <Icon name="chevron-right" size={15} />
                </button>
              )
            })}
          </div>
        ) : (
          <>
            <section className="c2-group" aria-label={`Groupe ${GROUP.name}`}>
              <div className="c2-group-top">
                <span className="c2-group-avatars" aria-hidden="true">
                  {ids.map(id => <img key={id} src={STUDENTS[id].photo} alt="" />)}
                </span>
                <span className="c2-group-tags">
                  <span className="c2-tag is-confirmed">3 membres</span>
                  <span className={'c2-state is-' + callPhase}>
                    {callPhase === 'live' && <i aria-hidden="true" />}
                    {CALL_LABEL[callPhase]}
                  </span>
                </span>
              </div>
              <span className="c2-eyebrow">GROUPE · FORCE & MOBILITÉ</span>
              <h2>{GROUP.name}</h2>
              <p>{GROUP.next} · {GROUP.meta}</p>
              <div className="c2-group-signal">
                <Icon name="alert" size={14} />
                2 membres en baisse de régularité
              </div>
              <button type="button" className="c2-btn c2-group-btn" onClick={() => onOpenCall('group', '18:00')}>
                <Icon name="video" size={16} /> Lancer la visio du groupe
              </button>
              <button type="button" className="c2-group-msg" onClick={onGroupMessage}>
                <Icon name="chat" size={15} /> Message au groupe
              </button>
            </section>

            <section className="c2-card c2-group-members">
              <div className="c2-sec-head">
                <h2>Membres</h2>
                <span>Vue groupe</span>
              </div>
              {ids.map(id => {
                const s = STUDENTS[id]
                const signal = s.signals[0]
                return (
                  <button key={id} type="button" className="c2-member" onClick={() => onOpenStudent(id)}>
                    <img src={s.photo} alt="" />
                    <span className="c2-member-copy">
                      <strong>{s.name}</strong>
                      <em><i className={'c2-tone is-' + signal.tone} />{signal.label} · {signal.value}</em>
                    </span>
                    <span className="c2-member-next">{CLIENT_NEXT[id]}</span>
                    <Icon name="chevron-right" size={14} />
                  </button>
                )
              })}
            </section>
          </>
        )}
      </main>
    </div>
  )
}

/* ============================================================
   9 · Business
   ============================================================ */

function BusinessCurve({ period }: { period: BusinessPeriod }) {
  const data = BUSINESS_PERIODS[period]
  const all = [...data.values, ...data.previousValues]
  const max = Math.max(...all)
  const min = Math.min(...all) * 0.72
  const xy = (value: number, i: number, list: number[]) => {
    const x = 6 + (i / Math.max(1, list.length - 1)) * 288
    const y = 92 - ((value - min) / Math.max(1, max - min)) * 78
    return [x, y] as const
  }
  const line = (list: number[]) => list.map((v, i) => {
    const [x, y] = xy(v, i, list)
    return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`
  }).join(' ')
  const area = `${line(data.values)} L294 98 L6 98 Z`

  return (
    <div className="c2-curve">
      <svg viewBox="0 0 300 104" role="img" aria-label={`Revenus ${data.label}, comparés à la période précédente`}>
        <defs>
          <linearGradient id="c2BizFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#8A5CF0" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#8A5CF0" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={area} fill="url(#c2BizFill)" />
        <path d={line(data.previousValues)} fill="none" stroke="rgba(255,255,255,0.20)" strokeWidth="1.4" strokeDasharray="4 5" strokeLinecap="round" />
        <path d={line(data.values)} fill="none" stroke="#B49CFF" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
        {data.values.map((v, i) => {
          const [x, y] = xy(v, i, data.values)
          return <circle key={i} cx={x} cy={y} r={i === data.values.length - 1 ? 3.4 : 1.8} fill={i === data.values.length - 1 ? '#F6B6C4' : '#B49CFF'} />
        })}
      </svg>
      <div className="c2-curve-labels">
        {data.points.map(label => <span key={label}>{label}</span>)}
      </div>
      <div className="c2-curve-legend">
        <span><i /> Cette période</span>
        <span><i className="is-prev" /> Période précédente</span>
      </div>
    </div>
  )
}

function BusinessScreen({ onBack, onWithdraw, onRemind }: {
  onBack: () => void
  onWithdraw: () => void
  onRemind: () => void
}) {
  const [period, setPeriod] = useState<BusinessPeriod>('month')
  const [reminded, setReminded] = useState(false)
  const data = BUSINESS_PERIODS[period]
  const quarter = BUSINESS_PERIODS.quarter
  const goalPct = Math.round((quarter.revenue / BUSINESS.quarterGoal) * 100)
  const trendMax = Math.max(...BUSINESS_PERIODS.month.trend)
  const periodLabel = period === 'month' ? 'Mois' : period === 'quarter' ? 'Trimestre' : 'Année'

  return (
    <div className="c2-screen">
      <C2Bar title="Business" onBack={onBack} right={<span className="c2-pill">Un seul endroit</span>} />
      <main className="c2-scroll c2-page c2-business">
        <div className="c2-biz-period" role="group" aria-label="Période business">
          {(['month', 'quarter', 'year'] as BusinessPeriod[]).map(p => (
            <button key={p} type="button" className={period === p ? 'is-on' : ''} onClick={() => { haptic('select'); setPeriod(p) }} aria-pressed={period === p}>
              {p === 'month' ? 'Mois' : p === 'quarter' ? 'Trimestre' : 'Année'}
            </button>
          ))}
        </div>

        <section className="c2-biz-hero" aria-label={`Revenus ${periodLabel}`}>
          <div className="c2-biz-hero-top">
            <span className="c2-eyebrow">REVENUS · {data.label.toUpperCase()}</span>
            <span className="c2-biz-compare">{data.comparison}</span>
          </div>
          <strong className="c2-money-value">{data.revenue.toLocaleString('fr-FR')} <em>€</em></strong>
          <p className="c2-biz-compare-note">Période précédente · {data.previous.toLocaleString('fr-FR')} €</p>
          <BusinessCurve period={period} />
        </section>

        <section className="c2-biz-read" aria-label="Lecture de la période">
          <div className="c2-biz-read-head">
            <span className="c2-eyebrow">{periodLabel.toUpperCase()} · MÊME LECTURE</span>
            <span>{data.fill} % rempli</span>
          </div>
          <div className="c2-biz-metrics">
            <div><strong>{data.sessions}</strong><span>séances réalisées</span></div>
            <div><strong>{data.basket}<em>€</em></strong><span>panier moyen</span></div>
            <div><strong>{data.fill}<em>%</em></strong><span>taux de remplissage</span></div>
          </div>

          <div className="c2-goal">
            <div className="c2-goal-top">
              <span>Objectif · T2 2026</span>
              <strong>{quarter.revenue.toLocaleString('fr-FR')} / {BUSINESS.quarterGoal.toLocaleString('fr-FR')} €</strong>
            </div>
            <div className="c2-goal-track" aria-hidden="true"><i style={{ width: `${Math.min(100, goalPct)}%` }} /></div>
            <p>{goalPct} % de l’objectif trimestriel · {BUSINESS.quarterGoal - quarter.revenue} € restants</p>
          </div>

          <div className="c2-trend">
            <div className="c2-trend-top">
              <span>12 mois glissants</span>
              <strong>{BUSINESS_PERIODS.year.revenue.toLocaleString('fr-FR')} €</strong>
            </div>
            <div className="c2-trend-bars" aria-hidden="true">
              {BUSINESS_PERIODS.month.trend.map((v, i) => (
                <i key={i} className={i === BUSINESS_PERIODS.month.trend.length - 1 ? 'is-on' : ''} style={{ height: `${Math.round((v / trendMax) * 100)}%` }} />
              ))}
            </div>
            <p>Tendance stable sur l’année. Le dernier mois repart au-dessus de la moyenne.</p>
          </div>
        </section>

        <section className="c2-biz-actions" aria-label="Paiements en attente">
          <div className="c2-pending-top">
            <span className="c2-pending-ico"><Icon name="clock" size={16} /></span>
            <div>
              <strong>Leïla B. · séance du 9 juin</strong>
              <em>Paiement en attente depuis 2 jours</em>
            </div>
            <span className="c2-tag is-pending">{BUSINESS.pending} €</span>
          </div>
          <div className="c2-biz-actions-foot">
            <span>EVA a préparé la relance.</span>
            <button
              type="button"
              className="c2-link-btn"
              disabled={reminded}
              onClick={() => { setReminded(true); onRemind() }}
            >
              {reminded ? 'Relance envoyée' : 'Relancer'}
            </button>
          </div>
        </section>
      </main>

      <div className="c2-actionbar">
        <button type="button" className="c2-btn" onClick={onWithdraw}>Demander un versement</button>
        <p className="c2-cta-hint">EVA prépare le virement · suivi dans vos paiements.</p>
      </div>
    </div>
  )
}

/* ============================================================
   10 · Contenus & programmes
   ============================================================ */

const CONTENT_KINDS: ContentKind[] = ['Programme', 'Séance type', 'Plan']

function ContentsScreen({ contents, filter, setFilter, freeUsed, onToggle, onNew, onBack }: {
  contents: Content[]
  filter: 'all' | 'published' | 'draft'
  setFilter: (f: 'all' | 'published' | 'draft') => void
  freeUsed: number
  onToggle: (id: string) => void
  onNew: () => void
  onBack: () => void
}) {
  const filtered = contents.filter(c => filter === 'all' || (filter === 'published' ? c.published : !c.published))
  const counts = {
    all: contents.length,
    published: contents.filter(c => c.published).length,
    draft: contents.filter(c => !c.published).length,
  }
  const filters: { id: 'all' | 'published' | 'draft'; label: string }[] = [
    { id: 'all', label: `Tous · ${counts.all}` },
    { id: 'published', label: `Publiés · ${counts.published}` },
    { id: 'draft', label: `Brouillons · ${counts.draft}` },
  ]

  return (
    <div className="c2-screen">
      <C2Bar title="Contenus" onBack={onBack} right={freeUsed >= 3 ? <span className="c2-step">{freeUsed} / 3</span> : undefined} />
      <main className="c2-scroll c2-page c2-contents">
        <div className="c2-page-head">
          <span className="c2-eyebrow">CONTENUS & PROGRAMMES</span>
          <h1>Ce que vous<br /><span className="c2-grad-text">transmettez.</span></h1>
          <p>Vos programmes et séances types, au même endroit, publiés ou en brouillon.</p>
        </div>

        {freeUsed >= 3 && (
          <div className="c2-freebar is-full">
            <div><span>3 contenus gratuits publiés</span><em>Quota atteint</em></div>
            <p>Vous avez atteint vos 3 contenus gratuits. Les suivants sont des programmes ou séances types payants.</p>
          </div>
        )}

        <div className="c2-seg c2-filter" role="group" aria-label="Filtrer les contenus">
          {filters.map(f => (
            <button key={f.id} type="button" className={filter === f.id ? 'is-on' : ''} onClick={() => setFilter(f.id)} aria-pressed={filter === f.id}>
              {f.label}
            </button>
          ))}
        </div>

        <div className="c2-content-list">
          {filtered.map(c => (
            <article key={c.id} className="c2-content">
              <span className="c2-content-ico">
                <Icon name={c.kind === 'Programme' ? 'award' : c.kind === 'Plan' ? 'grid' : 'file'} size={17} />
              </span>
              <div className="c2-content-main">
                <span className="c2-content-kicker">{c.kind} · {c.free ? 'Gratuit' : `${c.price} €`}</span>
                <strong>{c.title}</strong>
                <em>{c.meta}</em>
              </div>
              <button
                type="button"
                className={'c2-pubstate' + (c.published ? ' is-on' : '')}
                onClick={() => onToggle(c.id)}
                aria-pressed={c.published}
              >
                {c.published ? 'Publié' : 'Brouillon'}
              </button>
            </article>
          ))}
          {filtered.length === 0 && (
            <div className="c2-empty"><p>Aucun contenu ici.</p><span>Créez votre premier programme.</span></div>
          )}
        </div>
      </main>

      <div className="c2-actionbar">
        <button type="button" className="c2-btn" onClick={onNew}>
          <Icon name="plus" size={17} /> Créer un contenu
        </button>
        <p className="c2-cta-hint">Un seul écran · publié ou brouillon</p>
      </div>
    </div>
  )
}

/* ============================================================
   11 · Feuilles visio, admin & contenu
   ============================================================ */

function VisioSheet({ target, phase, onJoin, onEnd, onValidate, onClose }: {
  target: { name: string; initials: string; time: string; meta: string }
  phase: CallPhase
  onJoin: () => void
  onEnd: () => void
  onValidate: () => void
  onClose: () => void
}) {
  const [seconds, setSeconds] = useState(0)

  useEffect(() => {
    if (phase !== 'live') return
    const t = setInterval(() => setSeconds(s => s + 1), 1000)
    return () => clearInterval(t)
  }, [phase])

  return (
    <div className="c2-sheet-backdrop" onClick={onClose}>
      <div
        className="c2-sheet c2-visio"
        role="dialog"
        aria-modal="true"
        aria-label={`Visio avec ${target.name}`}
        onClick={e => e.stopPropagation()}
      >
        <span className="c2-sheet-grip" />
        <div className="c2-visio-head">
          <span className={'c2-state is-' + phase}>
            {phase === 'live' && <i aria-hidden="true" />}
            {CALL_LABEL[phase]}
          </span>
          <button type="button" className="c2-icon" onClick={onClose} aria-label="Fermer">
            <Icon name="close" size={17} />
          </button>
        </div>

        <div className="c2-visio-stage">
          <U3Orb size={92} className={phase === 'live' ? 'is-pulsing' : ''} />
          {phase === 'live'
            ? <span className="c2-visio-timer">{formatClock(seconds)}</span>
            : <span className="c2-visio-time">{target.time}</span>}
          <h2>{target.name}</h2>
          <p>{target.meta}</p>
        </div>

        {phase === 'upcoming' && (
          <>
            <button type="button" className="c2-btn" onClick={onJoin}>
              <Icon name="video" size={17} /> Rejoindre la visio
            </button>
            <p className="c2-visio-note">Un seul tap. EVOL ouvre la salle et prévient l’élève.</p>
          </>
        )}

        {phase === 'live' && (
          <>
            <span className="c2-visio-live"><i /> Micro actif · caméra active</span>
            <button type="button" className="c2-btn is-stop" onClick={onEnd}>Terminer la séance</button>
          </>
        )}

        {phase === 'done' && (
          <>
            <button type="button" className="c2-btn" onClick={onValidate}>
              <Icon name="check" size={17} /> Marquer comme validée
            </button>
            <button type="button" className="c2-btn c2-btn-quiet" onClick={onClose}>Fermer</button>
          </>
        )}
      </div>
    </div>
  )
}

function AdminSheet({ done, onApprove, onClose }: {
  done: boolean
  onApprove: () => void
  onClose: () => void
}) {
  return (
    <div className="c2-sheet-backdrop" onClick={onClose}>
      <div className="c2-sheet c2-admin-sheet" role="dialog" aria-modal="true" aria-label="Résumé admin EVA" onClick={e => e.stopPropagation()}>
        <span className="c2-sheet-grip" />
        <div className="c2-admin-head">
          <span className="c2-eva-orb"><U3Orb size={38} /></span>
          <span className="c2-eyebrow">EVA · BACK-OFFICE</span>
        </div>
        <h2>{done ? 'Tout est à jour.' : 'Une décision, pas dix.'}</h2>
        <p>{done ? 'EVA veille. Vous n’avez rien à traiter.' : 'EVA a préparé le reste. Vous ne voyez que ce qui bloque.'}</p>

        {!done && (
          <div className="c2-admin-task">
            <span className="c2-pending-ico"><Icon name="card" size={17} /></span>
            <div><strong>Facture Stripe · juin</strong><em>24 € · commission incluse</em></div>
          </div>
        )}

        <div className="c2-admin-done">
          <span><Icon name="check" size={12} /> 2 relances envoyées</span>
          <span><Icon name="check" size={12} /> 4 rappels de séance</span>
          <span><Icon name="check" size={12} /> 3 comptes-rendus rédigés</span>
        </div>

        {!done ? (
          <>
            <button type="button" className="c2-btn" onClick={onApprove}>Valider la facture</button>
            <button type="button" className="c2-btn c2-btn-quiet" onClick={onClose}>Plus tard</button>
          </>
        ) : (
          <button type="button" className="c2-btn" onClick={onClose}>Fermer</button>
        )}
      </div>
    </div>
  )
}

function ContentSheet({ freeLeft, onClose, onSave }: {
  freeLeft: number
  onClose: () => void
  onSave: (content: Omit<Content, 'id'>) => void
}) {
  const [kind, setKind] = useState<ContentKind>('Programme')
  const [title, setTitle] = useState('')
  const [meta, setMeta] = useState('')
  const [price, setPrice] = useState('')
  const priceNum = Number.parseInt(price, 10) || 0
  const free = priceNum === 0
  const freeBlocked = free && freeLeft <= 0
  const valid = title.trim().length >= 3

  const save = (published: boolean) => {
    if (!valid || freeBlocked) return
    onSave({
      kind,
      title: title.trim(),
      meta: meta.trim() || 'Nouveau contenu',
      price: priceNum,
      free,
      published,
    })
  }

  return (
    <div className="c2-sheet-backdrop" onClick={onClose}>
      <div className="c2-sheet c2-content-sheet" role="dialog" aria-modal="true" aria-label="Nouveau contenu" onClick={e => e.stopPropagation()}>
        <span className="c2-sheet-grip" />
        <div className="c2-sheet-head">
          <div>
            <span className="c2-eyebrow">NOUVEAU CONTENU</span>
            <h2>À transmettre.</h2>
          </div>
          <button type="button" className="c2-icon" onClick={onClose} aria-label="Fermer">
            <Icon name="close" size={17} />
          </button>
        </div>

        <div className="c2-seg c2-kind" role="group" aria-label="Type de contenu">
          {CONTENT_KINDS.map(k => (
            <button key={k} type="button" className={kind === k ? 'is-on' : ''} onClick={() => setKind(k)} aria-pressed={kind === k}>
              {k}
            </button>
          ))}
        </div>

        <label className="c2-field-line">
          <span>Titre</span>
          <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Ex. Mobilité hanches & dos" />
        </label>
        <label className="c2-field-line">
          <span>Format</span>
          <input value={meta} onChange={e => setMeta(e.target.value)} placeholder="6 semaines · 12 séances" />
        </label>
        <label className="c2-field-line">
          <span>Prix</span>
          <input value={price} inputMode="numeric" onChange={e => setPrice(e.target.value.replace(/\D/g, '').slice(0, 3))} placeholder="0 pour gratuit" />
        </label>

        {freeBlocked && (
          <p className="c2-sheet-note is-warn">
            Quota gratuit atteint. Indiquez un prix pour publier ce contenu.
          </p>
        )}

        <button type="button" className="c2-btn" disabled={!valid || freeBlocked} onClick={() => save(true)}>
          Publier maintenant
        </button>
        <button type="button" className="c2-btn c2-btn-quiet" disabled={!valid || freeBlocked} onClick={() => save(false)}>
          Enregistrer en brouillon
        </button>
      </div>
    </div>
  )
}

/* ============================================================
   12 · Notifications, EVA, invitation, tandem
   ============================================================ */

function NotificationsSheet({ onClose, onAlert }: {
  onClose: () => void
  onAlert: (alert: Alert) => void
}) {
  return (
    <div className="c2-sheet-backdrop" onClick={onClose}>
      <div className="c2-sheet c2-notif-sheet" role="dialog" aria-modal="true" aria-label="Notifications par élève" onClick={e => e.stopPropagation()}>
        <span className="c2-sheet-grip" />
        <div className="c2-sheet-head">
          <div>
            <span className="c2-eyebrow">NOTIFICATIONS</span>
            <h2>Un élève, une ligne.</h2>
          </div>
          <button type="button" className="c2-icon" onClick={onClose} aria-label="Fermer">
            <Icon name="close" size={17} />
          </button>
        </div>
        <p className="c2-sheet-sub">Les signaux sont regroupés par élève. Une cause, une action directe.</p>

        <div className="c2-notif-list">
          {ALERTS.map(group => (
            <section key={group.id} className="c2-notif-group">
              <div className="c2-notif-person">
                <img src={STUDENTS[group.id].photo} alt="" />
                <span><strong>{STUDENTS[group.id].name}</strong><em>{ALERT_DETAILS[group.id].length} signaux</em></span>
              </div>
              {ALERT_DETAILS[group.id].map(detail => (
                <div key={detail.cause} className={'c2-notif-row is-' + group.tone}>
                  <i aria-hidden="true" />
                  <p>{detail.cause}</p>
                  <button
                    type="button"
                    onClick={() => { haptic('light'); onAlert({ ...group, cause: detail.cause, action: detail.action, label: detail.label }); onClose() }}
                  >
                    {detail.label} <Icon name="arrow-right" size={10} />
                  </button>
                </div>
              ))}
            </section>
          ))}
        </div>
        <p className="c2-sheet-hint"><Icon name="lock" size={11} /> Aucun signal n’est partagé avec un autre coach.</p>
      </div>
    </div>
  )
}

function EvaSheet({ done, synthDone, onValidate, onOpenAdmin, onClose }: {
  done: boolean
  synthDone: Record<string, boolean>
  onValidate: (id: string) => void
  onOpenAdmin: () => void
  onClose: () => void
}) {
  const [adjusting, setAdjusting] = useState<string | null>(null)
  const [note, setNote] = useState('')

  return (
    <div className="c2-sheet-backdrop" onPointerDown={onClose}>
      <div className="c2-sheet c2-eva-sheet" role="dialog" aria-modal="true" aria-label="Synthèses EVA" onClick={e => e.stopPropagation()} onPointerDown={e => e.stopPropagation()}>
        <span className="c2-sheet-grip" />
        <div className="c2-eva-sheet-head">
          <span className="c2-eva-orb"><U3Orb size={46} /></span>
          <div>
            <span className="c2-eyebrow">EVA · APRÈS LES SÉANCES</span>
            <h2>Prêt à valider.</h2>
          </div>
          <button type="button" className="c2-icon" onClick={onClose} aria-label="Fermer">
            <Icon name="close" size={17} />
          </button>
        </div>
        <p className="c2-sheet-sub">EVA a écouté, résumé et rangé. Vous validez ou vous ajustez — jamais tout ressaisir.</p>

        <div className="c2-synth-list">
          {AI_SUMMARIES.map(summary => {
            const validated = Boolean(synthDone[summary.id])
            const avg = avgBars(summary.bars)
            return (
              <article key={summary.id} className={'c2-synth' + (validated ? ' is-done' : '')}>
                <div className="c2-synth-top">
                  <span><strong>{summary.name}</strong><em>{summary.context}</em></span>
                  <span className={'c2-synth-state' + (validated ? ' is-done' : '')}>{validated ? 'Validée' : 'À valider'}</span>
                </div>
                <h3>{summary.title}</h3>
                <div className="c2-synth-visual">
                  <div className="c2-synth-ring" style={{ background: `conic-gradient(#B49CFF ${avg}%, rgba(255,255,255,0.07) 0)` }}>
                    <span>{avg}<em>%</em></span>
                  </div>
                  <div className="c2-synth-bars">
                    {['Mobilité', 'Charge', 'Régularité'].map((label, i) => (
                      <span key={label}><em>{label}</em><i><b style={{ width: `${summary.bars[i]}%` }} /></i></span>
                    ))}
                  </div>
                </div>
                {adjusting === summary.id ? (
                  <div className="c2-synth-adjust">
                    <textarea value={note} onChange={e => setNote(e.target.value)} placeholder="Ce que vous ajustez dans la synthèse…" rows={2} />
                    <button type="button" className="c2-btn" onClick={() => { onValidate(summary.id); setAdjusting(null); setNote('') }}>
                      Enregistrer l’ajustement
                    </button>
                  </div>
                ) : (
                  <div className="c2-synth-actions">
                    <button type="button" className="c2-btn" disabled={validated} onClick={() => onValidate(summary.id)}>
                      <Icon name="check" size={15} /> {validated ? 'Validée' : 'Valider'}
                    </button>
                    <button type="button" className="c2-synth-adjust-btn" disabled={validated} onClick={() => setAdjusting(adjusting === summary.id ? null : summary.id)}>
                      Ajuster
                    </button>
                  </div>
                )}
              </article>
            )
          })}
        </div>

        <button type="button" className="c2-eva-admin" onClick={onOpenAdmin}>
          <span className="c2-pending-ico"><Icon name="card" size={16} /></span>
          <span><strong>{done ? 'Back-office à jour' : 'Facture Stripe · 1 décision'}</strong><em>{done ? 'EVA ne vous demande rien.' : '24 € · commission incluse'}</em></span>
          <Icon name="chevron-right" size={15} />
        </button>

        <p className="c2-sheet-hint">
          <Icon name="sparkle" size={11} /> EVA reste sur le bien-être et les habitudes. Pas de diagnostic, pas de conseil médical : en cas de doute, renvoyer vers un professionnel de santé.
        </p>
      </div>
    </div>
  )
}

function InviteSheet({ invited, onInvite, onClose }: {
  invited: string[]
  onInvite: (name: string) => void
  onClose: () => void
}) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    haptic('success')
    try { await navigator.clipboard.writeText('https://evol.app/invite/camille') } catch { /* presse-papiers indisponible */ }
    setCopied(true)
  }
  return (
    <div className="c2-sheet-backdrop" onClick={onClose}>
      <div className="c2-sheet c2-invite-sheet" role="dialog" aria-modal="true" aria-label="Inviter mes clients" onClick={e => e.stopPropagation()}>
        <span className="c2-sheet-grip" />
        <div className="c2-sheet-head">
          <div>
            <span className="c2-eyebrow">FIDÉLISATION</span>
            <h2>Ils continuent avec vous.</h2>
          </div>
          <button type="button" className="c2-icon" onClick={onClose} aria-label="Fermer">
            <Icon name="close" size={17} />
          </button>
        </div>
        <p className="c2-sheet-sub">Invitez vos clients existants à rejoindre EVOL pour suivre leur progression et garder la dynamique entre les séances.</p>

        <div className="c2-invite-link">
          <span><Icon name="sparkle" size={13} /> evol.app/invite/camille</span>
          <button type="button" onClick={copy}>{copied ? 'Copié' : 'Copier'}</button>
        </div>

        <div className="c2-invite-list">
          {(['alex', 'sofia', 'leila'] as StudentId[]).map(id => {
            const sent = invited.includes(id)
            return (
              <div key={id} className="c2-invite-row">
                <img src={STUDENTS[id].photo} alt="" />
                <span><strong>{STUDENTS[id].name}</strong><em>{sent ? 'Invitation envoyée' : 'Pas encore sur EVOL'}</em></span>
                <button type="button" disabled={sent} onClick={() => onInvite(id)}>
                  {sent ? <><Icon name="check" size={12} /> Invité</> : 'Inviter'}
                </button>
              </div>
            )
          })}
        </div>
        <p className="c2-sheet-hint"><Icon name="lock" size={11} /> L’invitation ne partage aucune donnée. Votre client choisit ce qu’il ouvre.</p>
      </div>
    </div>
  )
}

function TandemSheet({ tandem, student, onToggle, onRequest, onClose }: {
  tandem: CoacheeTandem | undefined
  student: Student
  onToggle: (active: boolean) => void
  onRequest: () => void
  onClose: () => void
}) {
  const [message, setMessage] = useState('')
  const [thread, setThread] = useState([
    { from: 'Nora', text: 'J’ai vu le travail sur la hanche droite. On garde la même progression ?' },
    { from: 'Camille', text: 'Oui, j’allège la charge jeudi et je partage le retour de séance.' },
  ])
  const active = Boolean(tandem?.active)
  const send = () => {
    const text = message.trim()
    if (!text) return
    setThread(prev => [...prev, { from: 'Camille', text }])
    setMessage('')
    haptic('light')
  }

  return (
    <div className="c2-sheet-backdrop" onClick={onClose}>
      <div className="c2-sheet c2-tandem-sheet" role="dialog" aria-modal="true" aria-label="Espace tandem" onClick={e => e.stopPropagation()}>
        <span className="c2-sheet-grip" />
        <div className="c2-sheet-head">
          <div>
            <span className="c2-eyebrow">TANDEM · {student.first.toUpperCase()}</span>
            <h2>Deux coachs, un cadre.</h2>
          </div>
          <button type="button" className="c2-icon" onClick={onClose} aria-label="Fermer">
            <Icon name="close" size={17} />
          </button>
        </div>

        <div className="c2-tandem-people">
          <span className="c2-tandem-avatar"><img src={COACH.photo} alt="" /></span>
          <span className="c2-tandem-link" aria-hidden="true"><Icon name="users" size={15} /></span>
          <span className="c2-tandem-avatar"><span>NB</span></span>
          <span className="c2-tandem-person"><strong>Vous + Nora</strong><em>{student.name}</em></span>
          <span className={'c2-tandem-state' + (active ? ' is-on' : '')}>{active ? 'Ouvert' : tandem?.studentConsent ? 'Archivé' : 'En attente'}</span>
        </div>

        <div className="c2-tandem-steps">
          <span className="is-done"><Icon name="check" size={11} /> Vous</span>
          <span className={active || tandem?.studentConsent ? 'is-done' : ''}><Icon name={active || tandem?.studentConsent ? 'check' : 'clock'} size={11} /> Nora</span>
          <span className={active || tandem?.studentConsent ? 'is-done' : ''}><Icon name={active || tandem?.studentConsent ? 'check' : 'clock'} size={11} /> {student.first}</span>
        </div>

        {active ? (
          <>
            <section className="c2-tandem-period">
              <span className="c2-eyebrow">CE QUI A ÉTÉ TRAVAILLÉ · 4 SEMAINES</span>
              <div className="c2-tandem-facts">
                <span><em>Séances</em><strong>6</strong></span>
                <span><em>Focus</em><strong>Mobilité</strong></span>
                <span><em>Partagé</em><strong>3 données</strong></span>
              </div>
              <p>Chacun garde son périmètre. L’espace sert à se coordonner, pas à ouvrir le dossier complet.</p>
            </section>

            <div className="c2-tandem-thread">
              {thread.map((m, i) => (
                <div key={i} className={'c2-tandem-msg' + (m.from === 'Camille' ? ' is-me' : '')}>
                  <em>{m.from}</em>
                  <p>{m.text}</p>
                </div>
              ))}
            </div>
            <form className="c2-tandem-composer" onSubmit={e => { e.preventDefault(); send() }}>
              <input value={message} onChange={e => setMessage(e.target.value)} placeholder="Coordonner avec Nora…" aria-label="Message à Nora" />
              <button type="submit" disabled={!message.trim()} aria-label="Envoyer"><Icon name="send" size={16} /></button>
            </form>
            <button type="button" className="c2-tandem-close" onClick={() => onToggle(false)}>Fermer le tandem en un geste</button>
          </>
        ) : (
          <div className="c2-tandem-pending">
            <span className="c2-tandem-pending-ico"><Icon name="lock" size={18} /></span>
            <h3>{tandem ? 'La demande attend encore un accord.' : 'Aucun tandem ouvert.'}</h3>
            <p>{tandem ? 'La double validation et le consentement de l’élève sont requis avant d’ouvrir le fil et la vue partagée.' : 'Demandez un coup d’œil à un autre coach sur ce qui a été travaillé. L’élève décide.'}</p>
            <p className="c2-tandem-archive"><Icon name="file" size={12} /> Les tandems fermés restent consultables dans les archives.</p>
          </div>
        )}

        {!active && tandem?.studentConsent && (
          <button type="button" className="c2-btn" onClick={() => onToggle(true)}>Réouvrir le tandem</button>
        )}
        {!tandem && (
          <button type="button" className="c2-btn" onClick={onRequest}>Demander un tandem à Nora</button>
        )}
      </div>
    </div>
  )
}

/* ============================================================
   Petits blocs partagés
   ============================================================ */

function C2Bar({ title, onBack, right }: { title: string; onBack?: () => void; right?: ReactNode }) {
  return (
    <header className="c2-bar">
      <span className="c2-bar-side">
        {onBack && (
          <button type="button" className="c2-icon" onClick={onBack} aria-label="Retour">
            <Icon name="chevron-left" size={19} />
          </button>
        )}
      </span>
      <span className="c2-bar-title"><C2OrbMark size={14} />{title}</span>
      <span className="c2-bar-side c2-bar-right">{right}</span>
    </header>
  )
}

function C2OrbMark({ size = 15 }: { size?: number }) {
  return <span className="c2-orb-mark" aria-hidden="true"><U3Orb size={size} /></span>
}

function ConfirmSheet({ onConfirm, onClose }: { onConfirm: () => void; onClose: () => void }) {
  return (
    <div className="c2-sheet-backdrop" onClick={onClose}>
      <div
        className="c2-sheet c2-confirm"
        role="dialog"
        aria-modal="true"
        aria-label="Valider la séance"
        onClick={e => e.stopPropagation()}
      >
        <span className="c2-sheet-grip" />
        <span className="c2-confirm-ico"><Icon name="check" size={22} strokeWidth={2.2} /></span>
        <span className="c2-eyebrow">SÉANCE · 09:00</span>
        <h2>Valider la séance<br />avec Alex ?</h2>
        <p>Elle sera ajoutée à sa fiche et à votre agenda.</p>
        <button type="button" className="c2-btn" onClick={onConfirm}>Oui, valider la séance</button>
        <button type="button" className="c2-btn c2-btn-quiet" onClick={onClose}>Plus tard</button>
      </div>
    </div>
  )
}
