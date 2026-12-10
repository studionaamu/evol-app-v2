import { type ChangeEvent, type ReactNode, useEffect, useRef, useState } from 'react'
import { Icon } from './Icon'
import { COACHES, COACH_CLIENTS } from './data'
import { AgendaScreen, useAgendaModel } from './coachAgenda'
import { EvaOrb } from './Eva'
import { useStore, type CoacheeBooking, type CoacheeShare, type CoacheeTandem } from './store'
import { haptic } from './haptics'
import { saveCoachStep } from './session'
import { Segmented } from './Segmented'

/* ============================================================
   EVOL COACH — v2
   Sept écrans, une action par écran, beaucoup d'air.
   ============================================================ */

type Step = 'verify' | 'profile' | 'agenda' | 'home' | 'student' | 'messages' | 'clients' | 'business' | 'contents'
type Tab = 'home' | 'agenda' | 'clients' | 'business' | 'profile'
type ClientFilter = 'all' | 'risk' | 'quiet' | 'new'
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
    lastActivity: 'aujourd’hui',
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
    lastActivity: 'il y a 2 jours',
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
    lastAction: 'Feedback de séance · il y a 24 jours',
    lastActivity: 'il y a 24 jours',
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
    label: 'Mois en cours', revenue: 2312, previous: 2150, sessions: 18, basket: 128, fill: 82,
    comparison: '+7 % vs mois précédent', goal: 3000, goalLabel: 'Objectif du mois',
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
  next: 'Mercredi · 18:00',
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
  sofia: 'Dans 2 jours · 10:00',
  leila: 'Demain · 08:00',
}

const NEW_CLIENTS = new Set<StudentId>(['sofia'])
const DAYS_SINCE_SESSION: Record<StudentId, number> = { alex: 0, sofia: 2, leila: 24 }

const CALL_LABEL: Record<CallPhase, string> = { upcoming: 'À venir', live: 'En cours', done: 'Terminée' }
const CALL_TIME: Record<StudentId, string> = { alex: '09:00', sofia: '10:00', leila: '08:00' }

function formatClock(total: number) {
  const m = Math.floor(total / 60).toString().padStart(2, '0')
  const s = (total % 60).toString().padStart(2, '0')
  return `${m}:${s}`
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

export function CoachV2({ onExit }: {
  onExit: () => void
  entry?: 'choose' | 'agenda'
}) {
  const [today] = useState(() => new Date())
  const [step, setStep] = useState<Step>('home')
  const [verified, setVerified] = useState(false)
  const [stripe, setStripe] = useState<StripeState>('idle')
  const [published, setPublished] = useState(true)
  const [bio, setBio] = useState('Coach sportive depuis huit ans, je vous accompagne vers une pratique durable, sans douleur et sans culte de la performance. J’ai commencé par le running, puis la préparation physique, avant de me spécialiser dans le retour au mouvement après une blessure. Avec moi, on apprend à écouter son corps, à progresser par petites touches et à reprendre confiance. Chaque séance mêle mobilité, renforcement et respiration. Le programme s’adapte à votre semaine, pas l’inverse. Mes élèves viennent pour le sport et restent pour le calme. Ce calme, je le construis avec vous : des objectifs clairs, un rythme tenable et des points réguliers pour ajuster. Je travaille en visio, à domicile et en salle à Lyon. Si vous hésitez, commençons par un bilan de vingt minutes, offert, pour poser un cap.')
  const [longBio, setLongBio] = useState('Je reçois des personnes qui veulent bouger sans se faire mal : reprise après blessure, post-partum, télétravail qui raidit le dos, ou simple envie de retrouver une routine. Le premier rendez-vous sert à comprendre votre histoire et vos contraintes. Ensuite, je construis un plan de quatre à six semaines, avec une séance guidée et une séance courte à faire seul. Je vous laisse toujours un point de sortie : si la douleur monte, on ajuste avant la prochaine séance. Mon cabinet se trouve à Lyon, dans un studio lumineux avec tout le matériel nécessaire. En visio, je vous envoie une fiche simple et des démonstrations courtes. Aucune application à installer, aucun jargon.')
  const [specs, setSpecs] = useState<Spec[]>(['Force', 'Mobilité'])
  const [format, setFormat] = useState<Format>('Les deux')
  const [price, setPrice] = useState('65')
  const [photo, setPhoto] = useState(COACH.photo)
  const [gallery, setGallery] = useState('')
  const [videoUrl, setVideoUrl] = useState('')
  const [location, setLocation] = useState('Studio EVOL · 12 rue de la République, Lyon 2e')
  const [languages, setLanguages] = useState('Français, anglais')
  const [clientFilter, setClientFilter] = useState<ClientFilter>('all')
  const [savedProfile, setSavedProfile] = useState('')
  const [pendingTab, setPendingTab] = useState<Tab | null>(null)
  const [exitConfirm, setExitConfirm] = useState(false)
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
  const [editingContent, setEditingContent] = useState<Content | null>(null)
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
  const { coacheeBooking, coacheeShares, coacheeTandems, setCoacheeTandems, coachOpen, setCoachOpen, theme, setTheme } = useStore()
  /* Chaque coach ne voit que ce qui le concerne. */
  const myBooking = coacheeBooking?.coachId === COACH.id ? coacheeBooking : null
  const myShare = coacheeShares.find(s => s.coachId === COACH.id) ?? null
  const agenda = useAgendaModel(myBooking)

  const docInput = useRef<HTMLInputElement>(null)
  const docTarget = useRef(0)

  const todayIso = isoDate(today)
  const priceValue = Number.parseInt(price, 10) || 0
  const canPublish = bio.trim().length >= 20 && specs.length > 0 && priceValue > 0
  const showNav = (step === 'home' || step === 'agenda' || step === 'clients' || step === 'business' || step === 'profile') && !thread && !groupThread
  const freeUsed = contents.filter(c => c.free).length
  const callTarget = call
    ? call.id === 'group'
      ? { name: GROUP.name, first: 'le groupe', photo: '', initials: '3', time: call.time, meta: GROUP.meta }
      : { ...STUDENTS[call.id], time: call.time, meta: 'Visio · 45 min · Mobilité' }
    : null

  useEffect(() => {
    saveCoachStep(step)
  }, [step])

  const profileSignature = JSON.stringify({ bio, longBio, specs, format, price, photo, gallery, videoUrl, location, languages })
  const profileDirty = savedProfile !== '' && profileSignature !== savedProfile

  useEffect(() => {
    if (!savedProfile) setSavedProfile(profileSignature)
  }, [profileSignature, savedProfile])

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

  const requestTab = (t: Tab) => {
    if (step === 'profile' && profileDirty && t !== 'profile') {
      setPendingTab(t)
      return
    }
    goTab(t)
  }

  const saveProfile = () => {
    setSavedProfile(profileSignature)
    setToast('Modifications enregistrées.')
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
      setSavedProfile(profileSignature)
      setStep('agenda')
      setToast('Profil publié. Vos créneaux sont visibles.')
      return
    }
    saveProfile()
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

  const saveContent = (content: Omit<Content, 'id'>, id?: string) => {
    haptic('success')
    if (id) {
      setContents(prev => prev.map(c => c.id === id ? { ...content, id } : c))
      setToast('Contenu mis à jour.')
    } else {
      setContents(prev => [...prev, { ...content, id: `c${Date.now()}` }])
      setToast(content.published ? 'Contenu publié.' : 'Brouillon enregistré.')
    }
    setContentSheet(false)
    setEditingContent(null)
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

      {step === 'verify' && (
        <VerifyScreen
          verified={verified}
          stripe={stripe}
          docs={docs}
          onBack={() => setStep('profile')}
          onConnect={() => setStripe('connecting')}
          onPickDoc={pickDoc}
          onContinue={() => setStep('home')}
        />
      )}

      {step === 'profile' && (
        <ProfileScreen
          photo={photo}
          onPhoto={setPhoto}
          gallery={gallery}
          setGallery={setGallery}
          videoUrl={videoUrl}
          setVideoUrl={setVideoUrl}
          location={location}
          setLocation={setLocation}
          languages={languages}
          setLanguages={setLanguages}
          longBio={longBio}
          setLongBio={setLongBio}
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
          dirty={profileDirty}
          onPublish={publish}
          programs={contents.filter(c => c.published)}
          theme={theme}
          onTheme={setTheme}
          unreadCount={unread.length}
          onMessages={() => { setThread(null); setGroupThread(false); setStep('messages') }}
          verified={verified}
          contentSummary={`${contents.length} contenus · ${contents.filter(c => !c.published).length} brouillon${contents.filter(c => !c.published).length > 1 ? 's' : ''}`}
          onOpenVerification={() => setStep('verify')}
          onOpenContents={() => setStep('contents')}
          onOpenBusiness={() => requestTab('business')}
          onOpenInvite={() => setInviteOpen(true)}
          onExit={() => setExitConfirm(true)}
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
          unreadCount={unread.length}
          onMessages={() => { haptic('light'); setThread(null); setGroupThread(false); setStep('messages') }}
          validated={validated}
          callPhase={callPhases.alex ?? 'upcoming'}
          adminDone={adminDone}
          unavailable={!coachOpen}
          synthPending={synthPending}
          onToggleAvailability={() => { haptic('light'); setCoachOpen(!coachOpen) }}
          onOpenAgenda={() => goTab('agenda')}
          onOpenCall={() => openCall('alex', '09:00')}
          onOpenEva={() => setEvaOpen(true)}
          onOpenInvite={() => setInviteOpen(true)}
          onProfile={() => goTab('profile')}
        />
      )}

      {step === 'clients' && (
        <ClientsScreen
          scope={clientScope}
          setScope={setClientScope}
          filter={clientFilter}
          setFilter={setClientFilter}
          share={myShare}
          callPhase={callPhases.group ?? 'upcoming'}
          unreadCount={unread.length}
          onMessages={() => { setThread(null); setGroupThread(false); setStep('messages') }}
          onOpenStudent={id => openStudent(id, 'clients')}
          onOpenCall={openCall}
          onGroupMessage={() => { setGroupThread(true); setStep('messages') }}
        />
      )}

      {step === 'business' && (
        <BusinessScreen
          contents={contents}
          price={priceValue}
          unreadCount={unread.length}
          onMessages={() => { setThread(null); setGroupThread(false); setStep('messages') }}
          onOpenClients={filter => { setClientFilter(filter); goTab('clients') }}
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
          onNew={() => { setEditingContent(null); setContentSheet(true) }}
          onEdit={c => { setEditingContent(c); setContentSheet(true) }}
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
          onBack={() => goTab('home')}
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
            { id: 'business', icon: 'chart', label: 'Business' },
            { id: 'profile', icon: 'user', label: 'Profil' },
          ] as const).map(t => (
            <button
              key={t.id}
              type="button"
              className={'c2-nav-btn' + (step === t.id ? ' is-on' : '')}
              onClick={() => requestTab(t.id)}
              aria-current={step === t.id ? 'page' : undefined}
              aria-label={t.label}
            >
              <span className="c2-nav-ico">
                <Icon name={t.icon} size={22} strokeWidth={step === t.id ? 2.1 : 1.6} filled={step === t.id} />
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
          initial={editingContent ?? undefined}
          onClose={() => { setContentSheet(false); setEditingContent(null) }}
          onSave={saveContent}
        />
      )}

      {notificationsOpen && (
        <NotificationsSheet onClose={() => setNotificationsOpen(false)} onAlert={handleAlert} />
      )}

      {evaOpen && (
        <EvaSheet
          price={priceValue}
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

      {pendingTab && (
        <div className="c2-sheet-backdrop" onClick={() => setPendingTab(null)}>
          <div className="c2-sheet c2-confirm-sheet" role="dialog" aria-modal="true" aria-label="Modifications non enregistrées" onClick={e => e.stopPropagation()}>
            <span className="c2-sheet-grip" />
            <span className="c2-eyebrow">PROFIL</span>
            <h2>Modifications non enregistrées.</h2>
            <p className="c2-sheet-sub">Vos changements ne sont pas encore visibles par vos élèves.</p>
            <button type="button" className="c2-btn" onClick={() => { saveProfile(); const target = pendingTab; setPendingTab(null); goTab(target) }}>Enregistrer et quitter</button>
            <button type="button" className="c2-btn c2-btn-quiet" onClick={() => { const target = pendingTab; setPendingTab(null); goTab(target) }}>Quitter sans enregistrer</button>
            <button type="button" className="c2-link-btn c2-keep-btn" onClick={() => setPendingTab(null)}>Rester sur le profil</button>
          </div>
        </div>
      )}

      {exitConfirm && (
        <div className="c2-sheet-backdrop" onClick={() => setExitConfirm(false)}>
          <div className="c2-sheet c2-confirm-sheet" role="dialog" aria-modal="true" aria-label="Quitter l’espace coach" onClick={e => e.stopPropagation()}>
            <span className="c2-sheet-grip" />
            <span className="c2-eyebrow">ESPACE COACH</span>
            <h2>Quitter l’espace coach ?</h2>
            <p className="c2-sheet-sub">Vous revenez à la connexion. Vos modifications non enregistrées seront perdues.</p>
            <button type="button" className="c2-btn" onClick={() => { setExitConfirm(false); onExit() }}>Quitter l’espace</button>
            <button type="button" className="c2-btn c2-btn-quiet" onClick={() => setExitConfirm(false)}>Rester</button>
          </div>
        </div>
      )}

      {toast && <div className="c2-toast" role="status">{toast}</div>}
    </div>
  )
}

/* ============================================================
   1 · Onboarding — le choix
   ============================================================ */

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
        right={<span className="c2-step">Après la découverte</span>}
      />

      <main className="c2-scroll c2-page">
        <div className="c2-page-head">
          <span className="c2-eyebrow">VÉRIFICATION</span>
          <h1>Une vérification,<br />quand vous voulez.</h1>
          <p>Votre espace est déjà ouvert. Complétez ces éléments quand vous êtes prêt. Vos documents ne sont jamais partagés avec vos élèves.</p>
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
          {verified ? 'Retour à mon espace' : 'Reliez Stripe pour continuer'}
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

function ProfileScreen({ photo, onPhoto, gallery, setGallery, videoUrl, setVideoUrl, location, setLocation, languages, setLanguages, longBio, setLongBio, bio, setBio, specs, toggleSpec, format, setFormat, price, setPrice, published, canPublish, dirty, onPublish, programs, theme, onTheme, unreadCount, onMessages, verified, contentSummary, onOpenVerification, onOpenContents, onOpenBusiness, onOpenInvite, onExit }: {
  photo: string
  onPhoto: (src: string) => void
  gallery: string
  setGallery: (v: string) => void
  videoUrl: string
  setVideoUrl: (v: string) => void
  location: string
  setLocation: (v: string) => void
  languages: string
  setLanguages: (v: string) => void
  longBio: string
  setLongBio: (v: string) => void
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
  dirty: boolean
  onPublish: () => void
  programs: Content[]
  theme: 'light' | 'dark'
  onTheme: (theme: 'light' | 'dark') => void
  unreadCount: number
  onMessages: () => void
  verified: boolean
  contentSummary: string
  onOpenVerification: () => void
  onOpenContents: () => void
  onOpenBusiness: () => void
  onOpenInvite: () => void
  onExit: () => void
}) {
  const photoInput = useRef<HTMLInputElement>(null)
  const galleryInput = useRef<HTMLInputElement>(null)
  const [preview, setPreview] = useState(false)

  if (preview) {
    return (
      <div className="c2-screen c2-preview">
        <div className="c2-preview-bar">
          <button type="button" className="c2-icon" onClick={() => setPreview(false)} aria-label="Quitter l’aperçu">
            <Icon name="chevron-left" size={19} />
          </button>
          <span>Aperçu élève</span>
          <span className="c2-pill">Lecture seule</span>
        </div>
        <main className="c2-scroll c2-preview-scroll">
          <div className="c2-preview-hero">
            <img src={photo} alt={`Portrait de Camille Renard`} />
            <span className="c2-preview-veil" aria-hidden />
            {verified && <span className="c2-preview-verified"><Icon name="shield" size={11} /> Vérifié</span>}
            <div className="c2-preview-id">
              <h1>Camille</h1>
              <p>Coach course à pied · {location || 'Lyon'}</p>
            </div>
          </div>
          <div className="c2-preview-body">
            <p className="c2-preview-bio">{bio}</p>
            <div className="c2-preview-meta">
              <span>{price} € <em>/ séance</em></span>
              <span>{languages}</span>
              <span>{format}</span>
            </div>
            {videoUrl && (
              <video className="c2-preview-video" src={videoUrl} controls preload="metadata" />
            )}
            <div className="c2-preview-tags">
              {specs.map(s => <span key={s}>{s}</span>)}
            </div>
            {programs.length > 0 && (
              <div className="c2-preview-programs">
                <span className="c2-field-label">Programmes</span>
                {programs.slice(0, 4).map(p => (
                  <div key={p.id}>
                    <span>{p.title}<em>{p.meta}</em></span>
                    <strong>{p.free ? 'Offert' : `${p.price} €`}</strong>
                  </div>
                ))}
              </div>
            )}
            {longBio && <p className="c2-preview-long">{longBio}</p>}
            <div className="c2-preview-gallery">
              {[photo, gallery].filter(Boolean).map((src, index) => (
                <img key={index} src={src} alt="" />
              ))}
            </div>
            <p className="c2-preview-note"><Icon name="lock" size={12} /> Voilà exactement ce que voit un élève. Le retour vous ramène à votre profil.</p>
          </div>
        </main>
        <div className="c2-actionbar">
          <button type="button" className="c2-btn" onClick={() => setPreview(false)}>
            Revenir à mon profil <Icon name="arrow-right" size={17} />
          </button>
        </div>
      </div>
    )
  }

  const pickPhoto = (file?: File) => {
    if (!file || !file.type.startsWith('image/')) return
    const reader = new FileReader()
    reader.onload = () => { if (typeof reader.result === 'string') onPhoto(reader.result) }
    reader.readAsDataURL(file)
  }

  return (
    <div className="c2-screen">
      <main className="c2-scroll c2-page c2-profile">
        <header className="c2-profile-head">
          <div>
            <span className="c2-eyebrow">PROFIL COACH</span>
            <h1>Votre vitrine.</h1>
          </div>
          <div className="c2-profile-head-actions">
            <C2MessagesButton count={unreadCount} onClick={onMessages} />
            {published
              ? <span className="c2-pill is-live">Publié</span>
              : <span className="c2-step">Brouillon</span>}
          </div>
        </header>

        <button type="button" className="c2-preview-open" onClick={() => setPreview(true)}>
          <Icon name="eye" size={16} /> Voir mon profil comme un élève
        </button>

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
            <span className="c2-field-label">Bio publique <em>{bio.length} / 800</em></span>
            <textarea
              value={bio}
              maxLength={800}
              rows={6}
              onChange={e => setBio(e.target.value)}
              placeholder="Votre approche, votre expérience, votre cadre. 600 à 800 caractères."
            />
          </label>

          <div className="c2-fiche-grid">
            <label className="c2-bio c2-fiche-field">
              <span className="c2-field-label">Description longue <em>{longBio.length} / 800</em></span>
              <textarea value={longBio} maxLength={800} rows={5} onChange={e => setLongBio(e.target.value)} placeholder="Déroulez votre méthode, vos séances et votre cadre." />
            </label>
            <label className="c2-bio c2-fiche-field">
              <span className="c2-field-label">Vidéo de présentation · 30 s</span>
              <input type="url" value={videoUrl} onChange={e => setVideoUrl(e.target.value)} placeholder="https://… (fichier MP4 ou lien vidéo)" />
            </label>
            <label className="c2-bio c2-fiche-field">
              <span className="c2-field-label">Lieu exact</span>
              <input value={location} onChange={e => setLocation(e.target.value)} placeholder="Studio, adresse, ville" />
            </label>
            <label className="c2-bio c2-fiche-field">
              <span className="c2-field-label">Langues parlées</span>
              <input value={languages} onChange={e => setLanguages(e.target.value)} placeholder="Français, anglais" />
            </label>
          </div>

          <button type="button" className="c2-gallery-add" onClick={() => galleryInput.current?.click()}>
            <span className="c2-gallery-thumb">
              {gallery ? <img src={gallery} alt="" /> : <Icon name="camera" size={17} />}
            </span>
            <span>
              <strong>{gallery ? 'Changer la photo d’ambiance' : 'Ajouter une photo de lieu ou de séance'}</strong>
              <em>{gallery ? 'Elle apparaît dans votre fiche élève.' : 'JPG ou PNG · une image suffit.'}</em>
            </span>
          </button>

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
          <input
            ref={galleryInput}
            type="file"
            accept="image/*"
            hidden
            onChange={e => {
              const input = e.currentTarget
              const file = input.files?.[0]
              if (file?.type.startsWith('image/')) {
                const reader = new FileReader()
                reader.onload = () => { if (typeof reader.result === 'string') setGallery(reader.result) }
                reader.readAsDataURL(file)
              }
              input.value = ''
            }}
          />
        </section>

        <section className="c2-card c2-offer">
          <div className="c2-field">
            <span className="c2-field-label">Spécialités <em>{specs.length} / 3</em></span>
            <p className="c2-field-note">Trois maximum : une fiche lisible se choisit, elle ne liste pas tout.</p>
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
            <Segmented
              label="Format des séances"
              value={format}
              options={FORMATS.map(f => ({ value: f, label: f }))}
              onChange={setFormat}
            />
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
              <span>€ <em>/ séance</em></span>
            </div>
          </div>
        </section>

        <section className="c2-verify-card" aria-label="Vérification du compte">
          <span className={'c2-verify-ico' + (verified ? ' is-ok' : '')}>
            <Icon name={verified ? 'shield' : 'clock'} size={17} strokeWidth={2} />
          </span>
          <span className="c2-verify-copy">
            <strong>{verified ? 'Compte vérifié' : 'Vérification du compte'}</strong>
            <em>{verified ? 'Badge Vérifié, paiements en ligne et versements sous 2 jours.' : 'Débloque le badge Vérifié, les paiements en ligne et les versements automatiques.'}</em>
          </span>
          <button type="button" onClick={onOpenVerification}>{verified ? 'Voir' : 'Compléter'}</button>
        </section>

        <section className="c2-card c2-theme-card" aria-label="Apparence">
          <span className="c2-field-label">Apparence</span>
          <div className="c2-seg" role="group" aria-label="Thème de l’espace coach">
            {(['light', 'dark'] as const).map(value => (
              <button key={value} type="button" className={theme === value ? 'is-on' : ''} onClick={() => onTheme(value)} aria-pressed={theme === value}>
                {value === 'light' ? 'Clair' : 'Sombre'}
              </button>
            ))}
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

      <div className="c2-actionbar c2-savebar">
        <button type="button" className="c2-btn" disabled={!canPublish || (published && !dirty)} onClick={onPublish}>
          {published ? (dirty ? 'Enregistrer les modifications' : 'Tout est enregistré') : 'Publier mon profil'}
          {!published && <Icon name="arrow-right" size={17} />}
        </button>
        <p className={'c2-cta-hint' + (dirty ? ' is-dirty' : '')}>
          <Icon name={dirty ? 'alert' : 'eye'} size={12} />
          {dirty
            ? 'Modifications non enregistrées.'
            : published
              ? 'Votre fiche est à jour et visible.'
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

function C2MessagesButton({ count, onClick }: { count: number; onClick: () => void }) {
  return (
    <button type="button" className="c2-head-msg" onClick={onClick} aria-label={`Messages${count > 0 ? `, ${count} non lus` : ''}`}>
      <Icon name="chat" size={19} />
      {count > 0 && <span className="c2-head-count">{count}</span>}
    </button>
  )
}

function nextSessionWhen() {
  const d = new Date()
  const offset = (8 - d.getDay()) % 7
  d.setDate(d.getDate() + offset)
  if (offset === 0) return 'Aujourd’hui'
  const label = d.toLocaleDateString('fr-FR', { weekday: 'long' })
  return label.charAt(0).toUpperCase() + label.slice(1)
}

function HomeScreen({ dateLabel, booking, photo, unreadCount, onMessages, validated, callPhase, adminDone, unavailable, synthPending, onToggleAvailability, onOpenCall, onOpenEva, onOpenAgenda, onOpenInvite, onProfile }: {
  dateLabel: string
  booking: CoacheeBooking | null
  photo: string
  unreadCount: number
  onMessages: () => void
  validated: boolean
  callPhase: CallPhase
  adminDone: boolean
  unavailable: boolean
  synthPending: number
  onToggleAvailability: () => void
  onOpenCall: () => void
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
            <h1><span className="c2-hello">Bonjour</span> <span className="c2-grad-text">Camille.</span></h1>
          </div>
          <div className="c2-home-actions">
            <button type="button" className="c2-head-msg" onClick={onMessages} aria-label={`Messages${unreadCount > 0 ? `, ${unreadCount} non lus` : ''}`}>
              <Icon name="chat" size={19} />
              {unreadCount > 0 && <span className="c2-head-count">{unreadCount}</span>}
            </button>
            <button type="button" className="c2-avatar-btn" onClick={onProfile} aria-label="Voir mon profil">
              <img src={photo} alt="" />
            </button>
          </div>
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
              <p>{nextSessionWhen()} · 09:00 · Visio · 45 min</p>
            </div>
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

        <button type="button" className="c2-loyalty c2-synth-card" onClick={onOpenEva}>
          <span className="c2-loyalty-ico"><Icon name="sparkle" size={16} /></span>
          <span>
            <strong>{synthPending > 0 ? 'Synthèses à relire' : 'Synthèses à jour'}</strong>
            <em>
              {synthPending > 0
                ? `${synthPending} séance${synthPending > 1 ? 's' : ''} à relire. ${adminDone ? 'Le back-office est à jour.' : '1 facture attend votre accord.'}`
                : adminDone ? 'Aucune décision en attente.' : '1 facture attend votre accord.'}
            </em>
          </span>
          <Icon name="chevron-right" size={15} />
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
              {tandem && (
                <div className="c2-tandem-people">
                  {tandem.coachNames.map((coachName, index) => (
                    <span key={coachName}>
                      <img src={index === 0 ? COACH.photo : (COACHES.find(c => c.id === 'nora')?.photo ?? COACH.photo)} alt="" />
                      <span><strong>{coachName}</strong><em>{index === 0 ? 'Mouvement' : 'Nutrition'}</em></span>
                    </span>
                  ))}
                </div>
              )}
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

        <section className="c2-card c2-history" aria-label="Historique des séances">
          <div className="c2-sec-head">
            <h2>Historique</h2>
            <span>Aucune archive</span>
          </div>
          <div className="c2-empty-state is-compact">
            <Icon name="calendar" size={18} />
            <strong>Aucune séance archivée.</strong>
            <p>L’historique se remplit après chaque séance validée. Rien n’est inventé avant.</p>
          </div>
        </section>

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

function MessagesScreen({ threads, unread, onOpenThread, onOpenGroup, onBack }: {
  threads: Record<StudentId, Message[]>
  unread: StudentId[]
  onOpenThread: (id: StudentId) => void
  onOpenGroup: () => void
  onBack: () => void
}) {
  const ids: StudentId[] = ['alex', 'sofia', 'leila']
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()
  const visibleIds = ids.filter(id => {
    const s = STUDENTS[id]
    const last = threads[id][threads[id].length - 1]
    return !q || `${s.name} ${last?.text ?? ''}`.toLowerCase().includes(q)
  })
  const showGroup = !q || GROUP.name.toLowerCase().includes(q)

  return (
    <div className="c2-screen">
      <C2Bar title="Messages" onBack={onBack} right={unread.length > 0 ? <span className="c2-pill is-live">{unread.length} non lu{unread.length > 1 ? 's' : ''}</span> : undefined} />
      <main className="c2-scroll c2-page c2-messages">
        <div className="c2-page-head">
          <span className="c2-eyebrow c2-eyebrow-orb"><C2OrbMark size={12} /> MESSAGERIE</span>
          <h1>Messages</h1>
          <p>En privé ou avec le groupe, sans quitter le suivi.</p>
        </div>

        <label className="c2-search c2-msg-search">
          <Icon name="search" size={15} />
          <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Rechercher une conversation" aria-label="Rechercher une conversation" type="search" />
          {query && <button type="button" onClick={() => setQuery('')} aria-label="Effacer la recherche"><Icon name="close" size={11} /></button>}
        </label>

        <div className="c2-convos">
          {showGroup && (
            <button type="button" className="c2-convo c2-convo-group" onClick={onOpenGroup}>
              <span className="c2-convo-avatar c2-group-avatar">
                <Icon name="users" size={21} />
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
          )}
          {visibleIds.map(id => {
            const s = STUDENTS[id]
            const list = threads[id]
            const last = list[list.length - 1]
            const isUnread = unread.includes(id)
            return (
              <button key={id} type="button" className="c2-convo" onClick={() => onOpenThread(id)}>
                <span className="c2-convo-avatar">
                  <img src={s.photo} alt="" />
                </span>
                <span className="c2-convo-copy">
                  <span className="c2-convo-top">
                    <strong>{s.name}</strong>
                    <em>{last.time}</em>
                  </span>
                  <span className={'c2-convo-preview' + (isUnread ? ' is-unread' : '')}>{last.text}</span>
                </span>
                {isUnread && <span className="c2-unread-count" aria-label="Non lu">1</span>}
                <Icon name="chevron-right" size={15} />
              </button>
            )
          })}
          {visibleIds.length === 0 && !showGroup && (
            <div className="c2-empty-state">
              <Icon name="search" size={19} />
              <strong>Aucune conversation.</strong>
              <p>Essayez un autre nom ou un autre mot.</p>
            </div>
          )}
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

function ClientsScreen({ scope, setScope, filter, setFilter, share, callPhase, unreadCount, onMessages, onOpenStudent, onOpenCall, onGroupMessage }: {
  scope: ClientScope
  setScope: (s: ClientScope) => void
  filter: ClientFilter
  setFilter: (f: ClientFilter) => void
  share: CoacheeShare | null
  callPhase: CallPhase
  unreadCount: number
  onMessages: () => void
  onOpenStudent: (id: StudentId) => void
  onOpenCall: (id: CallTarget, time?: string) => void
  onGroupMessage: () => void
}) {
  const [query, setQuery] = useState('')
  const allIds = GROUP.members
  const ids = allIds.filter(id => {
    const s = STUDENTS[id]
    if (query.trim() && !`${s.name} ${s.program}`.toLowerCase().includes(query.trim().toLowerCase())) return false
    if (filter === 'risk') return DAYS_SINCE_SESSION[id] > 21
    if (filter === 'quiet') return !(id === 'alex' && share)
    if (filter === 'new') return NEW_CLIENTS.has(id)
    return true
  })

  return (
    <div className="c2-screen">
      <main className="c2-scroll c2-page c2-clients">
        <div className="c2-page-head c2-page-head-msg">
          <C2MessagesButton count={unreadCount} onClick={onMessages} />
          <span className="c2-eyebrow c2-eyebrow-orb"><C2OrbMark size={12} /> SUIVI</span>
          <h1>Clients</h1>
          <p>Individuels et groupes au même endroit, sans perdre le fil.</p>
        </div>

        <Segmented
          label="Vue des clients"
          value={scope}
          options={[{ value: 'solo', label: 'Individuels' }, { value: 'group', label: 'Groupes' }]}
          onChange={setScope}
          className="c2-scope"
        />

        {scope === 'solo' && (
          <div className="c2-client-tools">
            <label className="c2-search">
              <Icon name="search" size={15} />
              <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Rechercher un client" aria-label="Rechercher un client" type="search" />
              {query && <button type="button" onClick={() => setQuery('')} aria-label="Effacer la recherche"><Icon name="close" size={11} /></button>}
            </label>
            <Segmented
              label="Filtrer les clients"
              value={filter}
              options={[{ value: 'all', label: 'Tous' }, { value: 'new', label: 'Nouveaux' }, { value: 'risk', label: 'À risque' }, { value: 'quiet', label: 'Sans partage' }]}
              onChange={setFilter}
              className="c2-client-filter"
            />
          </div>
        )}

        {scope === 'solo' ? (
          <div className="c2-client-list">
            {ids.length === 0 && (
            <div className="c2-empty-state">
              <Icon name="users" size={19} />
              <strong>Aucun client dans ce filtre.</strong>
              <p>{filter === 'new' ? 'Les nouveaux clients apparaîtront après leur première réservation.' : 'Changez le filtre ou effacez la recherche.'}</p>
            </div>
          )}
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
                    <span className="c2-client-alert">
                      <i className={'c2-tone is-' + signal.tone} />
                      <strong>{signal.label}</strong> · {signal.value}
                    </span>
                    <span className="c2-client-foot">
                      <span className="c2-client-status">Actif · {s.lastActivity}</span>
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
  const days = Array.from({ length: 30 }, (_, i) => Math.round((data.revenue / 30) * (0.62 + 0.55 * Math.abs(Math.sin((i + 2) * 0.72)))))
  const prevDays = days.map(v => Math.round(v * 0.92))
  const all = [...days, ...prevDays]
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
  const area = `${line(days)} L294 98 L6 98 Z`

  return (
    <div className="c2-curve">
      <svg viewBox="0 0 300 104" role="img" aria-label={`Revenus ${data.label}, comparés à la période précédente`}>
        <path d={area} className="c2-curve-area" />
        <path d={line(prevDays)} className="c2-curve-prev" fill="none" strokeWidth="1.4" strokeDasharray="4 5" strokeLinecap="round" />
        <path d={line(days)} className="c2-curve-now" fill="none" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
        {days.map((v, i) => {
          const [x, y] = xy(v, i, days)
          return i === days.length - 1 ? <circle key={i} cx={x} cy={y} r={3.4} className="c2-curve-dot" /> : null
        })}
      </svg>
      <div className="c2-curve-labels">
        {['J-30', 'J-20', 'J-10', 'Aujourd’hui'].map(label => <span key={label}>{label}</span>)}
      </div>
      <div className="c2-curve-legend">
        <span><i /> Cette période</span>
        <span><i className="is-prev" /> Période précédente</span>
      </div>
    </div>
  )
}

const COMMISSION_RATE = 0.2

function netOf(value: number) { return Math.round(value * (1 - COMMISSION_RATE)) }

function payoutLabel() {
  const d = new Date()
  const next = new Date(d.getFullYear(), d.getMonth() + 1, 5)
  return next.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })
}

function BusinessBars({ period }: { period: BusinessPeriod }) {
  const data = BUSINESS_PERIODS[period]
  const days = Array.from({ length: 30 }, (_, i) => Math.round((data.revenue / 30) * (0.62 + 0.55 * Math.abs(Math.sin((i + 2) * 0.72)))))
  const max = Math.max(...days, 1)
  const prev = Math.round(data.previous / 30)
  const prevY = 86 - (prev / max) * 66
  return (
    <div className="c2-biz-bars">
      <svg viewBox="0 0 300 104" role="img" aria-label="Revenus des 30 derniers jours">
        {[0.25, 0.5, 0.75].map(v => (
          <line key={v} x1="0" x2="300" y1={86 - v * 66} y2={86 - v * 66} className="c2-axis-line" />
        ))}
        {days.map((v, i) => {
          const h = Math.max(2, (v / max) * 66)
          return <rect key={i} x={4 + i * 9.8} y={86 - h} width="5.4" height={h} rx="1.6" className="c2-bar" />
        })}
        <line x1="0" x2="300" y1={prevY} y2={prevY} className="c2-prev-line" />
      </svg>
      <div className="c2-biz-bars-labels"><span>30 jours</span><span>Aujourd’hui</span></div>
      <div className="c2-curve-legend">
        <span><i /> Cette période</span>
        <span><i className="is-prev" /> Période précédente</span>
      </div>
    </div>
  )
}

function BusinessScreen({ contents, price, unreadCount, onMessages, onOpenClients, onWithdraw, onRemind }: {
  contents: Content[]
  price: number
  unreadCount: number
  onMessages: () => void
  onOpenClients: (filter: ClientFilter) => void
  onWithdraw: () => void
  onRemind: () => void
}) {
  const [period, setPeriod] = useState<BusinessPeriod>('month')
  const [reminded, setReminded] = useState(false)
  const data = BUSINESS_PERIODS[period]
  const net = netOf(data.revenue)
  const commission = Math.round(price * COMMISSION_RATE)
  const sessionNet = price - commission
  const previousNet = netOf(data.previous)
  const periodLabel = period === 'month' ? 'Ce mois' : period === 'quarter' ? '3 mois' : 'Année'
  const dataLabel = period === 'month'
    ? new Date().toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
    : period === 'year' ? String(new Date().getFullYear()) : '3 derniers mois'
  const monthNet = netOf(BUSINESS_PERIODS.month.revenue)
  const goal = 3000
  const goalPct = Math.round((monthNet / goal) * 100)
  const sessionsLeft = Math.max(0, Math.ceil((goal - monthNet) / BUSINESS_PERIODS.month.basket))
  const hasHistory = data.sessions > 0 && data.revenue > 0
  const programs = contents.filter(c => c.price > 0).slice(0, 3)
  const cancelled = Math.max(1, Math.round(data.sessions * 0.06))
  const noShows = Math.max(1, Math.round(data.sessions * 0.03))
  const exportCsv = () => {
    const rows = [
      ['Période', 'Revenu brut', 'Commission EVOL', 'Net coach'],
      [data.label, data.revenue, Math.round(data.revenue * COMMISSION_RATE), net],
      ['Séances réalisées', data.sessions, '', ''],
      ['Panier moyen', data.basket, '', ''],
      ['Remplissage', `${data.fill} %`, '', ''],
    ]
    const csv = rows.map(row => row.join(';')).join('\n')
    const url = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'evol-business.csv'
    link.click()
    URL.revokeObjectURL(url)
    haptic('success')
  }

  return (
    <div className="c2-screen">
      <main className="c2-scroll c2-page c2-business">
        <header className="c2-page-head c2-business-head c2-page-head-msg">
          <C2MessagesButton count={unreadCount} onClick={onMessages} />
          <span className="c2-eyebrow">BUSINESS</span>
          <h1>Votre activité.</h1>
          <p>Ce que vous encaissez, ce qui arrive, ce qui reste à faire.</p>
        </header>

        <Segmented
          label="Période business"
          value={period}
          options={[{ value: 'month', label: 'Ce mois' }, { value: 'quarter', label: '3 mois' }, { value: 'year', label: 'Année' }]}
          onChange={value => { haptic('select'); setPeriod(value) }}
          className="c2-biz-period"
        />

        {!hasHistory ? (
          <div className="c2-empty-state c2-biz-empty">
            <Icon name="chart" size={20} />
            <strong>Pas encore d’historique.</strong>
            <p>Vos revenus apparaîtront après votre première séance payée. Rien n’est estimé à votre place.</p>
          </div>
        ) : (
          <>
            <section className="c2-biz-hero" aria-label={`Revenu net · ${periodLabel}`}>
              <div className="c2-biz-hero-top">
                <span className="c2-eyebrow">REVENU NET · {dataLabel.toUpperCase()}</span>
                <span className="c2-biz-compare">{data.comparison}</span>
              </div>
              <strong className="c2-money-value">{net.toLocaleString('fr-FR')} <em>€</em></strong>
              <p className="c2-biz-compare-note">Brut {data.revenue.toLocaleString('fr-FR')} € · commission EVOL {Math.round(data.revenue * COMMISSION_RATE).toLocaleString('fr-FR')} € · net {net.toLocaleString('fr-FR')} €</p>
              <BusinessCurve period={period} />
              <p className="c2-biz-net-note">Période précédente · {previousNet.toLocaleString('fr-FR')} € nets</p>
            </section>

            <section className="c2-biz-secondary" aria-label="Chiffres secondaires">
              <div><span>À venir</span><strong>{BUSINESS.pending} €</strong><em>en attente</em></div>
              <div><span>Prochain versement</span><strong>{BUSINESS.nextPayout.toLocaleString('fr-FR')} €</strong><em>{payoutLabel()}</em></div>
              <div><span>Remplissage</span><strong>{data.fill} %</strong><em>du planning</em></div>
              <div><span>Panier moyen</span><strong>{data.basket} €</strong><em>par séance</em></div>
            </section>

            <section className="c2-biz-card" aria-label="Revenus 30 jours">
              <div className="c2-biz-card-head"><h2>Revenus sur 30 jours</h2><span>{periodLabel}</span></div>
              <BusinessBars period={period} />
            </section>

            <section className="c2-biz-card" aria-label="Séances">
              <div className="c2-biz-card-head"><h2>Séances</h2><span>{data.sessions} réalisées</span></div>
              <div className="c2-biz-split">
                <div><strong>{data.sessions}</strong><span>réalisées</span></div>
                <div><strong>{cancelled}</strong><span>annulées</span></div>
                <div><strong>{noShows}</strong><span>absences</span></div>
              </div>
              <div className="c2-biz-programs">
                <span className="c2-biz-subtitle">Top 3 des programmes</span>
                {programs.length === 0 ? (
                  <p className="c2-biz-empty-line">Aucun programme publié pour l’instant.</p>
                ) : programs.map((p, i) => (
                  <div key={p.id}><strong>{i + 1}. {p.title}</strong><span>{p.price * 3} €</span></div>
                ))}
              </div>
            </section>

            <section className="c2-biz-card" aria-label="Clients">
              <div className="c2-biz-card-head"><h2>Clients</h2><span>Ce mois</span></div>
              <div className="c2-biz-clients">
                <button type="button" onClick={() => onOpenClients('new')}><strong>{NEW_CLIENTS.size}</strong><span>nouveau</span></button>
                <button type="button" onClick={() => onOpenClients('all')}><strong>{GROUP.members.length}</strong><span>actifs</span></button>
                <button type="button" onClick={() => onOpenClients('risk')}><strong>{Object.values(DAYS_SINCE_SESSION).filter(days => days > 21).length}</strong><span>à risque</span></button>
                <button type="button" onClick={() => onOpenClients('all')}><strong>86 %</strong><span>rétention</span></button>
              </div>
              <p className="c2-biz-footnote">À risque : plus de 21 jours sans séance.</p>
            </section>

            <section className="c2-biz-card c2-biz-eva" aria-label="EVA et comptes rendus">
              <span className="c2-biz-eva-ico"><Icon name="sparkle" size={17} /></span>
              <div>
                <strong>3 comptes rendus prêts, 2 h économisées ce mois.</strong>
                <p>2 à valider · délai moyen d’envoi : 18 min.</p>
              </div>
              <Icon name="chevron-right" size={15} />
            </section>

            <section className="c2-biz-card" aria-label="Objectif du mois">
              <div className="c2-biz-card-head"><h2>Objectif du mois</h2><span>{goalPct} %</span></div>
              <strong className="c2-goal-amount">{monthNet.toLocaleString('fr-FR')} € / {goal.toLocaleString('fr-FR')} €</strong>
              <div className="c2-goal-track" aria-hidden="true"><i style={{ width: `${Math.min(100, goalPct)}%` }} /></div>
              <p>{sessionsLeft} séance{sessionsLeft > 1 ? 's' : ''} pour atteindre l’objectif.</p>
            </section>

            <section className="c2-biz-card" aria-label="Détail financier">
              <div className="c2-biz-card-head"><h2>Détail financier</h2><button type="button" className="c2-link-btn" onClick={exportCsv}>Export CSV</button></div>
              <div className="c2-fin-group">
                <span className="c2-biz-subtitle">Paiements</span>
                <div><span>Payé</span><strong>{net.toLocaleString('fr-FR')} €</strong></div>
                <div><span>En attente</span><strong>{BUSINESS.pending} €</strong></div>
                <div><span>Remboursé</span><strong>0 €</strong></div>
              </div>
              <div className="c2-fin-group">
                <span className="c2-biz-subtitle">Factures</span>
                <div><span>À valider</span><strong>1</strong></div>
                <div><span>Envoyées</span><strong>12</strong></div>
                <div><span>En retard</span><strong>0</strong></div>
              </div>
              <div className="c2-fin-group">
                <span className="c2-biz-subtitle">Versements</span>
                <div><span>Prochain</span><strong>{BUSINESS.nextPayout.toLocaleString('fr-FR')} € · {payoutLabel()}</strong></div>
                <div><span>Dernier</span><strong>1 820 € · le 5</strong></div>
              </div>
            </section>

            <section className="c2-biz-card c2-transparency" aria-label="Transparence des prix">
              <div className="c2-biz-card-head"><h2>Transparence</h2><span>Par séance</span></div>
              <div><span>Prix élève</span><strong>{price} €</strong></div>
              <div><span>Commission EVOL · 20 %</span><strong>{commission} €</strong></div>
              <div><span>Net coach</span><strong>{sessionNet} €</strong></div>
            </section>

            <section className="c2-biz-actions" aria-label="Paiements en attente">
              <div className="c2-pending-top">
                <span className="c2-pending-ico"><Icon name="clock" size={16} /></span>
                <div><strong>Leïla B. · paiement en attente</strong><em>EVA a préparé la relance.</em></div>
                <span className="c2-tag is-pending">{BUSINESS.pending} €</span>
              </div>
              <button type="button" className="c2-link-btn" disabled={reminded} onClick={() => { setReminded(true); onRemind() }}>
                {reminded ? 'Relance envoyée' : 'Relancer'}
              </button>
            </section>
          </>
        )}
      </main>

      <div className="c2-actionbar">
        <button type="button" className="c2-btn" onClick={onWithdraw}>Demander un versement</button>
        <p className="c2-cta-hint">EVA prépare le virement · commission et net affichés avant chaque versement.</p>
      </div>
    </div>
  )
}

/* ============================================================
   10 · Contenus & programmes
   ============================================================ */

const CONTENT_KINDS: ContentKind[] = ['Programme', 'Séance type', 'Plan']

function ContentsScreen({ contents, filter, setFilter, freeUsed, onToggle, onNew, onEdit, onBack }: {
  contents: Content[]
  filter: 'all' | 'published' | 'draft'
  setFilter: (f: 'all' | 'published' | 'draft') => void
  freeUsed: number
  onToggle: (id: string) => void
  onNew: () => void
  onEdit: (content: Content) => void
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
              <div className="c2-content-actions">
                <button type="button" className="c2-content-edit" onClick={() => onEdit(c)} aria-label={`Modifier ${c.title}`}>
                  <Icon name="edit" size={14} />
                </button>
                <button
                  type="button"
                  className={'c2-pubstate' + (c.published ? ' is-on' : '')}
                  onClick={() => onToggle(c.id)}
                  aria-pressed={c.published}
                >
                  {c.published ? 'Publié' : 'Brouillon'}
                </button>
              </div>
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
          <EvaOrb size={82} breathe={false} />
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
          <span className="c2-eva-orb"><EvaOrb size={38} breathe={false} /></span>
          <span className="c2-eyebrow">EVA · BACK-OFFICE</span>
        </div>
        <h2>{done ? 'Tout est à jour.' : 'Une décision, pas dix.'}</h2>
        <p>{done ? 'EVA veille. Vous n’avez rien à traiter.' : 'EVA a préparé le reste. Vous ne voyez que ce qui bloque.'}</p>

        {!done && (
          <div className="c2-admin-task">
            <span className="c2-pending-ico"><Icon name="card" size={17} /></span>
            <div><strong>Facture Stripe · abonnement pro</strong><em>24 € · forfait mensuel, sans frais sur vos séances.</em></div>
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

function ContentSheet({ freeLeft, initial, onClose, onSave }: {
  freeLeft: number
  initial?: Content
  onClose: () => void
  onSave: (content: Omit<Content, 'id'>, id?: string) => void
}) {
  const [kind, setKind] = useState<ContentKind>(initial?.kind ?? 'Programme')
  const [title, setTitle] = useState(initial?.title ?? '')
  const [meta, setMeta] = useState(initial?.meta ?? '')
  const [price, setPrice] = useState(initial ? String(initial.price) : '')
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
    }, initial?.id)
  }

  return (
    <div className="c2-sheet-backdrop" onClick={onClose}>
      <div className="c2-sheet c2-content-sheet" role="dialog" aria-modal="true" aria-label={initial ? 'Modifier le contenu' : 'Nouveau contenu'} onClick={e => e.stopPropagation()}>
        <span className="c2-sheet-grip" />
        <div className="c2-sheet-head">
          <div>
            <span className="c2-eyebrow">{initial ? 'MODIFIER' : 'NOUVEAU CONTENU'}</span>
            <h2>{initial ? 'À ajuster.' : 'À transmettre.'}</h2>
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

function EvaSheet({ price, done, synthDone, onValidate, onOpenAdmin, onClose }: {
  price: number
  done: boolean
  synthDone: Record<string, boolean>
  onValidate: (id: string) => void
  onOpenAdmin: () => void
  onClose: () => void
}) {
  const [adjusting, setAdjusting] = useState(false)
  const summary = AI_SUMMARIES.find(item => !synthDone[item.id]) ?? null
  const bodies: Record<string, string> = {
    alex: 'La mobilité progresse. La charge de la prochaine séance reste à contenir.',
    sofia: 'Le dos se libère. La régularité est le point à consolider.',
    groupe: 'Le groupe tient le rythme. Deux élèves demandent une charge allégée.',
  }

  return (
    <div className="c2-sheet-backdrop" onPointerDown={onClose}>
      <div className="c2-sheet c2-eva-sheet" role="dialog" aria-modal="true" aria-label="Synthèse EVA" onClick={e => e.stopPropagation()} onPointerDown={e => e.stopPropagation()}>
        <span className="c2-sheet-grip" />
        <div className="c2-eva-sheet-head">
          <span className="c2-eva-orb"><EvaOrb size={40} /></span>
          <div>
            <span className="c2-eyebrow">EVA · APRÈS LES SÉANCES</span>
            <h2>{summary ? 'Synthèse prête.' : 'Tout est à jour.'}</h2>
          </div>
          <button type="button" className="c2-icon" onClick={onClose} aria-label="Fermer">
            <Icon name="close" size={17} />
          </button>
        </div>
        <p className="c2-sheet-sub">Une synthèse, une décision. EVA prépare, le coach tranche.</p>

        {summary ? (
          <article className="c2-eva-one">
            <div className="c2-eva-one-top">
              <span><strong>{summary.name}</strong><em> · {summary.id === 'groupe' ? 'séance du groupe' : 'séance du'} {fullDate(isoDate(new Date())).toLowerCase()} · {summary.id === 'groupe' ? '60' : '45'} min</em></span>
              <span className="c2-synth-state">À valider</span>
            </div>
            <h3>{summary.title}</h3>
            <p>{bodies[summary.id]}</p>
            <div className="c2-eva-one-actions">
              <button type="button" className="c2-btn" onClick={() => onValidate(summary.id)}>
                <Icon name="check" size={15} /> Valider
              </button>
              <button type="button" className="c2-btn c2-btn-quiet c2-synth-adjust-btn" onClick={() => setAdjusting(value => !value)}>
                Ajuster
              </button>
            </div>
            {adjusting && (
              <div className="c2-eva-adjust">
                <p>Deux ajustements rapides. Le reste ne bouge pas.</p>
                <div className="c2-eva-adjust-actions">
                  <button type="button" onClick={() => { onValidate(summary.id); setAdjusting(false) }}>Alléger la charge</button>
                  <button type="button" onClick={() => { onValidate(summary.id); setAdjusting(false) }}>Garder le plan</button>
                </div>
              </div>
            )}
            <p className="c2-eva-control">Vous touchez {price - Math.round(price * 0.2)} € nets sur une séance à {price} €. EVOL prélève {Math.round(price * 0.2)} € de commission, déjà incluse dans le prix élève.</p>
          </article>
        ) : (
          <div className="c2-eva-one">
            <p>Les synthèses sont validées. Rien d’autre ne requiert votre accord.</p>
            <p className="c2-eva-control">Le coach garde la main.</p>
          </div>
        )}

        <button type="button" className="c2-eva-admin" onClick={onOpenAdmin}>
          <span className="c2-pending-ico"><Icon name="card" size={16} /></span>
          <span><strong>{done ? 'Back-office à jour' : 'Facture Stripe · 1 décision'}</strong><em>{done ? 'EVA ne vous demande rien.' : '24 € · abonnement pro mensuel.'}</em></span>
          <Icon name="chevron-right" size={15} />
        </button>

        <p className="c2-sheet-hint">
          <Icon name="sparkle" size={11} /> EVA prépare, le coach décide. Aucune synthèse ne part sans validation.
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
  return <span className="c2-orb-mark" aria-hidden="true"><EvaOrb size={size} breathe={false} /></span>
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
