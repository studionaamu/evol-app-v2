import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { THREADS, DEFAULT_CONSENT, COACHES, CHAT_SEED, type Consent, type QuizMode, type Thread } from './data'
import { MOCK_ENTRIES } from './data/mock'
import { localDayKey } from './lib/radar'
import type { EntryRecord } from './types/evol'
import {
  CARNET_KEY, CARNET_SEED, SPEC_COACHES, SPEC_EVOLIA_REFERENT, SPEC_EXTRA_COACHES, SPEC_GOALS,
  SPEC_NEXT_SESSION, SPEC_NOTIFICATIONS, dom, readCarnetNotes, type CarnetNote, type DeviceMetric,
  type SpecDomainId, type SpecNotification, type SpecSession,
} from './spec/data'

type Role = 'coache' | 'coach'
type Tab = 'hub' | 'ecosystem' | 'explorer' | 'carnet' | 'program' | 'synergy' | 'profile'
export type Theme = 'dark' | 'light'
export type SourceChoice = 'connect' | 'manual'
export type CoachSync = { agenda: boolean; signaux: boolean }
export type EvaFeedbackStatus = 'saved' | 'done' | 'skipped'
export type EvaFeedback = { status: EvaFeedbackStatus; reason?: string; at: number }
export type Personalization = {
  time: 5 | 10 | 20
  avoid: string[]
  quizMode: QuizMode | null
  feedback: Record<string, EvaFeedback>
}

export type SharedMetric = { key: string; label: string; value: string }
export type CoacheeShare = { coachId: string; goal: string; domains: string[]; metrics: SharedMetric[] }
export type CoacheeTandem = {
  id: string
  studentId: string
  studentName: string
  coachIds: string[]
  coachNames: string[]
  active: boolean
  studentConsent: boolean
  since: string
}
export type CoacheeBooking = {
  id: string
  coachId: string
  coachName: string
  date: string
  time: string
  duration: number
  modality: 'visio' | 'presentiel' | 'appel'
  format: 'prive' | 'groupe'
  price: number
  address?: string
}

export type CoacheeBookingRecord = {
  id: string
  coachId: string
  coachName: string
  photo: string
  date: string
  time: string
  durationMin: number
  modality: 'visio' | 'presentiel'
  price: number
  status: string
  createdAt: string
}

export type SpecQuickTask = { id: string; label: string; done: boolean }

export type SpecQuickState = {
  session: string | null
  duration: number
  feeling: number
  hydration: number
  caloriesEnabled: boolean
  calories: number
  meal: { title: string; kcal: number } | null
  mood: number | null
  energy: number | null
  sleepHours: number
  sleepQuality: number
  tasks: SpecQuickTask[]
  lastSavedAt: number | null
}

export type SpecDevice = {
  id: string
  name: string
  detail: string
  domainId: SpecDomainId
  icon: 'watch' | 'scale'
  connected: boolean
  metric?: DeviceMetric
}

export type RadarMilestone = {
  id: string
  label: string
  target: number
  unit: string
  validation: 'auto' | 'eleve' | 'coach' | 'ensemble'
}

export type RadarPlan = {
  objective: string
  milestones: RadarMilestone[]
  clientName?: string
  coachId?: string
  coachName?: string
  publishedAt: string
}

type Store = {
  role: Role
  setRole: (r: Role) => void
  name: string
  setName: (n: string) => void
  avatar: string | null
  setAvatar: (a: string | null) => void
  guest: boolean
  setGuest: (g: boolean) => void
  hideExplorer: boolean
  setHideExplorer: (h: boolean) => void
  program: boolean
  setProgram: (p: boolean) => void
  nextSession: SpecSession
  bookSession: (session: SpecSession) => void
  radarPlans: Record<string, RadarPlan>
  publishRadarPlan: (domainId: SpecDomainId, plan: RadarPlan) => void
  coachOverrides: Record<string, string>
  emptyPreview: boolean
  setEmptyPreview: (value: boolean) => void
  coachSync: CoachSync
  setCoachSync: React.Dispatch<React.SetStateAction<CoachSync>>
  personalization: Personalization
  setPersonalization: React.Dispatch<React.SetStateAction<Personalization>>
  goals: string[]
  setGoals: (goals: string[]) => void
  objectives: Record<string, string>
  setObjectives: React.Dispatch<React.SetStateAction<Record<string, string>>>
  sourceChoices: Record<string, SourceChoice>
  setSourceChoices: React.Dispatch<React.SetStateAction<Record<string, SourceChoice>>>
  theme: Theme
  setTheme: (theme: Theme) => void
  toggleTheme: () => void
  tab: Tab
  setTab: (t: Tab) => void
  notifications: SpecNotification[]
  dismissNotification: (id: string) => void
  threads: Thread[]
  setThreads: React.Dispatch<React.SetStateAction<Thread[]>>
  followedCoachIds: string[]
  setFollowedCoachIds: React.Dispatch<React.SetStateAction<string[]>>
  toggleFollowCoach: (id: string) => void
  selectedRadarAxis: string | null
  setSelectedRadarAxis: (axis: string | null) => void
  entries: EntryRecord[]
  setEntries: React.Dispatch<React.SetStateAction<EntryRecord[]>>
  addEntries: (records: EntryRecord[]) => void
  extraCoachIds: string[]
  setExtraCoachIds: React.Dispatch<React.SetStateAction<string[]>>
  goalProgress: Record<string, number>
  advanceGoal: (coachId: string, amount?: number) => void
  carnetNotes: CarnetNote[]
  addCarnetNote: (note: Omit<CarnetNote, 'id'> & { id?: string }) => void
  removeCarnetNote: (id: string) => void
  quick: SpecQuickState
  updateQuick: (patch: Partial<SpecQuickState>) => void
  addWater: () => void
  toggleTask: (id: string) => void
  devices: SpecDevice[]
  connectDevice: (device: Omit<SpecDevice, 'connected'>) => void
  disconnectDevice: (id: string) => void
  checkinDate: string | null
  setCheckinDate: (date: string | null) => void
  consent: Consent
  setConsent: React.Dispatch<React.SetStateAction<Consent>>
  quizDomains: string[]
  setQuizDomains: (d: string[]) => void
  coachClient: string
  setCoachClient: (id: string) => void
  coacheeShares: CoacheeShare[]
  setCoacheeShares: React.Dispatch<React.SetStateAction<CoacheeShare[]>>
  coacheeBooking: CoacheeBooking | null
  setCoacheeBooking: React.Dispatch<React.SetStateAction<CoacheeBooking | null>>
  coacheeBookings: CoacheeBookingRecord[]
  addCoacheeBooking: (booking: CoacheeBookingRecord) => void
  cancelCoacheeBooking: (booking: Pick<CoacheeBookingRecord, 'coachId' | 'date' | 'time'>) => void
  coacheeTandems: CoacheeTandem[]
  setCoacheeTandems: React.Dispatch<React.SetStateAction<CoacheeTandem[]>>
  coachOpen: boolean
  setCoachOpen: (open: boolean) => void
  reset: () => void
}

const Ctx = createContext<Store | null>(null)

const DEFAULT_PERSONALIZATION: Personalization = { time: 10, avoid: [], quizMode: null, feedback: {} }

function initialPersonalization(): Personalization {
  if (typeof window === 'undefined') return DEFAULT_PERSONALIZATION
  try {
    const raw = window.localStorage.getItem('evol-personalization')
    if (!raw) return DEFAULT_PERSONALIZATION
    const saved = JSON.parse(raw) as Partial<Personalization>
    return {
      time: saved.time === 5 || saved.time === 10 || saved.time === 20 ? saved.time : 10,
      avoid: Array.isArray(saved.avoid) ? saved.avoid.filter((x): x is string => typeof x === 'string') : [],
      quizMode: saved.quizMode === 'visio' || saved.quizMode === 'presentiel' || saved.quizMode === 'both' ? saved.quizMode : null,
      feedback: saved.feedback && typeof saved.feedback === 'object' ? saved.feedback as Record<string, EvaFeedback> : {},
    }
  } catch {
    return DEFAULT_PERSONALIZATION
  }
}

const THEME_KEY = 'evol-theme-v2'

function initialTheme(): Theme {
  if (typeof window === 'undefined') return 'dark'
  try {
    const saved = window.localStorage.getItem(THEME_KEY) || window.localStorage.getItem('evol-theme')
    if (saved === 'light' || saved === 'dark') return saved
  } catch { /* stockage indisponible */ }
  /* Sans choix explicite, l'app suit le réglage d'apparence du téléphone. */
  return window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'light' : 'dark'
}

const ENTRIES_KEY = 'evol-v1-entries'
const CHECKIN_KEY = 'evol-v1-checkin-date'
const GOALS_KEY = 'evol-v1-goals'
const OBJECTIVES_KEY = 'evol-v1-objectives'
const SOURCE_CHOICES_KEY = 'evol-v1-source-choices'
const EXTRA_COACH_KEY = 'evol-v1-extra-coaches'
const GOAL_PROGRESS_KEY = 'evol-v1-goal-progress'
const QUICK_KEY = 'evol-v1-quick'
const DEVICES_KEY = 'evol-v1-devices'
const NEXT_SESSION_KEY = 'evol-v1-next-session'
const BOOKINGS_KEY = 'evol-v1-bookings'
const EMPTY_PREVIEW_KEY = 'evol-v1-empty-preview'
const RADAR_PLANS_KEY = 'evol-v1-radar-plans'
const COACH_OVERRIDES_KEY = 'evol-v1-coach-overrides'

const DEFAULT_QUICK: SpecQuickState = {
  session: null,
  duration: 20,
  feeling: 7,
  hydration: 5,
  caloriesEnabled: true,
  calories: 1860,
  meal: null,
  mood: 4,
  energy: 3,
  sleepHours: 7.3,
  sleepQuality: 4,
  tasks: [
    { id: 't1', label: 'Une priorité, pas dix', done: true },
    { id: 't2', label: '20 min sans notification', done: true },
    { id: 't3', label: 'Poser la journée le soir', done: false },
  ],
  lastSavedAt: null,
}

const DEFAULT_DEVICES: SpecDevice[] = [
  { id: 'watch', name: 'Apple Watch Series 9', detail: 'Montre connectée · Sport', domainId: 'sport', icon: 'watch', connected: true, metric: 'sessions' },
  { id: 'scale', name: 'Balance Withings Body+', detail: 'Balance connectée · Nutrition', domainId: 'nutrition', icon: 'scale', connected: false },
  { id: 'ring', name: 'Bague Oura', detail: 'Bague connectée · Mental', domainId: 'mental', icon: 'watch', connected: false },
]

function initialNextSession(): SpecSession {
  if (typeof window === 'undefined') return SPEC_NEXT_SESSION
  try {
    const raw = window.localStorage.getItem(NEXT_SESSION_KEY)
    if (!raw) return SPEC_NEXT_SESSION
    const saved = JSON.parse(raw) as Partial<SpecSession>
    return saved && typeof saved.title === 'string' && typeof saved.date === 'string' && typeof saved.time === 'string'
      ? { ...SPEC_NEXT_SESSION, ...saved } as SpecSession
      : SPEC_NEXT_SESSION
  } catch {
    return SPEC_NEXT_SESSION
  }
}

function initialCoacheeBookings(): CoacheeBookingRecord[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(BOOKINGS_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter((item): item is CoacheeBookingRecord => {
      if (!item || typeof item !== 'object') return false
      const booking = item as Record<string, unknown>
      return typeof booking.id === 'string'
        && typeof booking.coachId === 'string'
        && typeof booking.coachName === 'string'
        && typeof booking.photo === 'string'
        && typeof booking.date === 'string'
        && typeof booking.time === 'string'
        && typeof booking.durationMin === 'number'
        && (booking.modality === 'visio' || booking.modality === 'presentiel')
        && typeof booking.price === 'number'
        && typeof booking.status === 'string'
        && typeof booking.createdAt === 'string'
    })
  } catch {
    return []
  }
}

/* La liste des réservations est la seule source des séances.
   Une séance passée ou annulée ne doit apparaître nulle part. */
export function getUpcomingBookings(bookings: CoacheeBookingRecord[]): CoacheeBookingRecord[] {
  const now = Date.now()
  return bookings
    .filter(booking => {
      const status = booking.status.toLowerCase()
      return !status.startsWith('cancel') && !status.startsWith('annul')
    })
    .map(booking => ({ booking, startsAt: new Date(`${booking.date}T${booking.time}:00`).getTime() }))
    .filter(({ startsAt }) => Number.isFinite(startsAt) && startsAt > now)
    .sort((a, b) => a.startsAt - b.startsAt)
    .map(({ booking }) => booking)
}

function initialEmptyPreview(): boolean {
  if (typeof window === 'undefined') return false
  try { return window.localStorage.getItem(EMPTY_PREVIEW_KEY) === '1' } catch { return false }
}

function initialRadarPlans(): Record<string, RadarPlan> {
  if (typeof window === 'undefined') return {}
  try {
    const raw = window.localStorage.getItem(RADAR_PLANS_KEY)
    const parsed = raw ? JSON.parse(raw) as unknown : null
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {}
    return Object.fromEntries(
      Object.entries(parsed).filter((entry): entry is [string, RadarPlan] => {
        const plan = entry[1] as Partial<RadarPlan> | null
        return Boolean(plan && typeof plan.objective === 'string' && Array.isArray(plan.milestones))
      }),
    )
  } catch {
    return {}
  }
}

function initialCoachOverrides(): Record<string, string> {
  if (typeof window === 'undefined') return {}
  try {
    const raw = window.localStorage.getItem(COACH_OVERRIDES_KEY)
    const parsed = raw ? JSON.parse(raw) as unknown : null
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {}
    return Object.fromEntries(
      Object.entries(parsed).filter((entry): entry is [string, string] => typeof entry[1] === 'string'),
    )
  } catch {
    return {}
  }
}

function initialExtraCoachIds(): string[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(EXTRA_COACH_KEY)
    const parsed = raw ? JSON.parse(raw) : null
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : []
  } catch {
    return []
  }
}

function defaultGoalProgress(): Record<string, number> {
  return Object.fromEntries(Object.entries(SPEC_GOALS).map(([id, goal]) => [id, goal.done]))
}

function initialGoalProgress(): Record<string, number> {
  const base = defaultGoalProgress()
  if (typeof window === 'undefined') return base
  try {
    const raw = window.localStorage.getItem(GOAL_PROGRESS_KEY)
    const saved = raw ? JSON.parse(raw) : null
    if (!saved || typeof saved !== 'object') return base
    for (const [id, value] of Object.entries(saved)) {
      if (id in base && typeof value === 'number' && Number.isFinite(value)) {
        base[id] = Math.max(0, Math.min(SPEC_GOALS[id].total, Math.round(value)))
      }
    }
    return base
  } catch {
    return base
  }
}

function initialQuick(): SpecQuickState {
  if (typeof window === 'undefined') return DEFAULT_QUICK
  try {
    const raw = window.localStorage.getItem(QUICK_KEY)
    if (!raw) return DEFAULT_QUICK
    const saved = JSON.parse(raw) as Partial<SpecQuickState>
    return {
      ...DEFAULT_QUICK,
      ...saved,
      tasks: Array.isArray(saved.tasks) && saved.tasks.every(task => task && typeof task.id === 'string')
        ? saved.tasks
        : DEFAULT_QUICK.tasks,
    }
  } catch {
    return DEFAULT_QUICK
  }
}

function initialDevices(): SpecDevice[] {
  if (typeof window === 'undefined') return DEFAULT_DEVICES
  try {
    const raw = window.localStorage.getItem(DEVICES_KEY)
    if (!raw) return DEFAULT_DEVICES
    const saved = JSON.parse(raw) as unknown
    if (!Array.isArray(saved) || !saved.every(item => item && typeof item.id === 'string')) return DEFAULT_DEVICES
    return saved as SpecDevice[]
  } catch {
    return DEFAULT_DEVICES
  }
}

function specCoachDomain(coachId: string): SpecDomainId {
  const all = [
    ...Object.values(SPEC_COACHES),
    ...SPEC_EXTRA_COACHES,
    SPEC_EVOLIA_REFERENT,
  ]
  return all.find(coach => coach.id === coachId)?.domainId ?? 'sport'
}

function initialGoals(): string[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(GOALS_KEY)
    const parsed = raw ? JSON.parse(raw) : null
    if (Array.isArray(parsed) && parsed.every(item => typeof item === 'string')) return parsed
    /* Le raccourci de démonstration garde un écosystème rempli. */
    return new URLSearchParams(window.location.search).get('app') === '1' ? ['sport', 'mental'] : []
  } catch {
    return []
  }
}

function initialObjectives(): Record<string, string> {
  if (typeof window === 'undefined') return {}
  try {
    const raw = window.localStorage.getItem(OBJECTIVES_KEY)
    const parsed = raw ? JSON.parse(raw) as unknown : null
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {}
    return Object.fromEntries(
      Object.entries(parsed).filter((entry): entry is [string, string] => typeof entry[1] === 'string'),
    )
  } catch {
    return {}
  }
}

function initialSourceChoices(): Record<string, SourceChoice> {
  if (typeof window === 'undefined') return {}
  try {
    const raw = window.localStorage.getItem(SOURCE_CHOICES_KEY)
    const parsed = raw ? JSON.parse(raw) as unknown : null
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {}
    return Object.fromEntries(
      Object.entries(parsed).filter((entry): entry is [string, SourceChoice] => entry[1] === 'connect' || entry[1] === 'manual'),
    )
  } catch {
    return {}
  }
}

function initialEntries(): EntryRecord[] {
  if (typeof window === 'undefined') return MOCK_ENTRIES
  try {
    const raw = window.localStorage.getItem(ENTRIES_KEY)
    if (!raw) return MOCK_ENTRIES
    const saved = JSON.parse(raw) as unknown
    return Array.isArray(saved) && saved.every(item => item && typeof item === 'object' && 'metricId' in item)
      ? saved as EntryRecord[]
      : MOCK_ENTRIES
  } catch {
    return MOCK_ENTRIES
  }
}

function initialCheckinDate(): string | null {
  if (typeof window === 'undefined') return null
  try {
    const saved = window.localStorage.getItem(CHECKIN_KEY)
    return saved === localDayKey() ? saved : null
  } catch {
    return null
  }
}

const INITIAL_TANDEMS: CoacheeTandem[] = [
  {
    id: 'tandem-alex',
    studentId: 'alex',
    studentName: 'Alex Martin',
    coachIds: ['camille', 'nora'],
    coachNames: ['Camille Renard', 'Nora Benali'],
    active: true,
    studentConsent: true,
    since: 'Depuis le 12 mai',
  },
  {
    id: 'tandem-sofia',
    studentId: 'sofia',
    studentName: 'Sofia M.',
    coachIds: ['camille', 'nora'],
    coachNames: ['Camille Renard', 'Nora Benali'],
    active: false,
    studentConsent: false,
    since: 'Demande envoyée hier',
  },
]

const INITIAL_SHARES: CoacheeShare[] = [
  {
    coachId: 'camille',
    goal: 'Retrouver de l’énergie',
    domains: ['Sport', 'Nutrition', 'Bien-être'],
    metrics: [
      { key: 'sleep', label: 'Sommeil', value: '7 h 12' },
      { key: 'nutrition', label: 'Nutrition', value: '1 840 kcal' },
      { key: 'activity', label: 'Activité', value: '42 min' },
      { key: 'stress', label: 'Stress', value: 'Modéré' },
    ],
  },
  {
    coachId: 'nora',
    goal: 'Mieux dormir',
    domains: ['Bien-être'],
    metrics: [
      { key: 'sleep', label: 'Sommeil', value: '7 h 12' },
      { key: 'stress', label: 'Stress', value: 'Modéré' },
    ],
  },
]

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [role, setRole] = useState<Role>('coache')
  const [name, setName] = useState('Alex')
  const [avatar, setAvatar] = useState<string | null>(null)
  const [guest, setGuest] = useState(false)
  const [hideExplorer, setHideExplorer] = useState(false)
  const [program, setProgram] = useState(false)
  const [nextSession, setNextSession] = useState<SpecSession>(initialNextSession)
  const [radarPlans, setRadarPlans] = useState<Record<string, RadarPlan>>(initialRadarPlans)
  const [coachOverrides, setCoachOverrides] = useState<Record<string, string>>(initialCoachOverrides)
  const [emptyPreview, setEmptyPreview] = useState(initialEmptyPreview)
  const [coachSync, setCoachSync] = useState<CoachSync>({ agenda: true, signaux: true })
  const [personalization, setPersonalization] = useState<Personalization>(initialPersonalization)
  const [goals, setGoals] = useState<string[]>(initialGoals)
  const [objectives, setObjectives] = useState<Record<string, string>>(initialObjectives)
  const [sourceChoices, setSourceChoices] = useState<Record<string, SourceChoice>>(initialSourceChoices)
  const [theme, setTheme] = useState<Theme>(initialTheme)
  const [tab, setTab] = useState<Tab>('hub')
  const [notifications, setNotifications] = useState<SpecNotification[]>(SPEC_NOTIFICATIONS)
  const [threads, setThreads] = useState<Thread[]>(THREADS)
  const [followedCoachIds, setFollowedCoachIds] = useState<string[]>([])
  const [selectedRadarAxis, setSelectedRadarAxis] = useState<string | null>('Sommeil')
  const [entries, setEntries] = useState<EntryRecord[]>(initialEntries)
  const [extraCoachIds, setExtraCoachIds] = useState<string[]>(initialExtraCoachIds)
  const [goalProgress, setGoalProgress] = useState<Record<string, number>>(initialGoalProgress)
  const [carnetNotes, setCarnetNotes] = useState<CarnetNote[]>(() => readCarnetNotes())
  const [quick, setQuick] = useState<SpecQuickState>(initialQuick)
  const [devices, setDevices] = useState<SpecDevice[]>(initialDevices)
  const [checkinDate, setCheckinDate] = useState<string | null>(initialCheckinDate)
  const [consent, setConsent] = useState<Consent>(DEFAULT_CONSENT)
  const [quizDomains, setQuizDomains] = useState<string[]>([])
  const [coachClient, setCoachClient] = useState('camille')
  const [coacheeShares, setCoacheeShares] = useState<CoacheeShare[]>(INITIAL_SHARES)
  const [coacheeBooking, setCoacheeBooking] = useState<CoacheeBooking | null>(null)
  const [coacheeBookings, setCoacheeBookings] = useState<CoacheeBookingRecord[]>(initialCoacheeBookings)
  const [coacheeTandems, setCoacheeTandems] = useState<CoacheeTandem[]>(INITIAL_TANDEMS)
  const [coachOpen, setCoachOpen] = useState(true)

  const addCoacheeBooking = useCallback((booking: CoacheeBookingRecord) => {
    setCoacheeBookings(current => current.some(item => item.id === booking.id) ? current : [...current, booking])
  }, [])

  const cancelCoacheeBooking = useCallback((booking: Pick<CoacheeBookingRecord, 'coachId' | 'date' | 'time'>) => {
    setCoacheeBookings(current => current.map(item =>
      item.coachId === booking.coachId && item.date === booking.date && item.time === booking.time
        ? { ...item, status: 'cancelled' }
        : item
    ))
  }, [])

  const goalProgressRef = useRef(goalProgress)
  goalProgressRef.current = goalProgress

  const addCarnetNote = useCallback((note: Omit<CarnetNote, 'id'> & { id?: string }) => {
    const record: CarnetNote = {
      ...note,
      id: note.id ?? `n${Date.now()}${Math.round(Math.random() * 999)}`,
    }
    setCarnetNotes(current => current.some(item => item.id === record.id) ? current : [record, ...current])
  }, [])

  const removeCarnetNote = useCallback((id: string) => {
    setCarnetNotes(current => current.filter(note => note.id !== id))
  }, [])

  const dismissNotification = useCallback((id: string) => {
    setNotifications(current => current.filter(item => item.id !== id))
  }, [])

  const advanceGoal = useCallback((coachId: string, amount = 1) => {
    const goal = SPEC_GOALS[coachId]
    if (!goal) return
    /* Un plan publié après séance fait foi : le nombre de paliers validés
       suit les objectifs fixés ensemble, pas la progression de démonstration. */
    const plan = radarPlans[specCoachDomain(coachId)]
    const total = plan?.milestones.length ? plan.milestones.length : goal.total
    const current = goalProgressRef.current[coachId] ?? (plan ? 0 : goal.done)
    const next = Math.min(total, current + Math.max(0, Math.round(amount)))
    if (next <= current) return
    goalProgressRef.current = { ...goalProgressRef.current, [coachId]: next }
    setGoalProgress(goalProgressRef.current)
    const domainId = specCoachDomain(coachId)
    addCarnetNote({
      id: `avancee-${coachId}-${next}-${Date.now()}`,
      date: localDayKey(),
      domain: domainId,
      text: next >= total
        ? `Palier atteint · ${dom(domainId).label} : ${plan?.objective ?? goal.milestone}.`
        : `Avancée · ${dom(domainId).label} : ${next}/${total} paliers validés ensemble.`,
    })
  }, [addCarnetNote, radarPlans])

  const bookSession = useCallback((session: SpecSession) => {
    setNextSession(session)
    setEmptyPreview(false)
    const domainId = session.domainId
    const newDomain = Boolean(domainId && !goals.includes(domainId))
    if (domainId) {
      setGoals(current => current.includes(domainId) ? current : [...current, domainId])
      if (newDomain) setCoachOverrides(current => ({ ...current, [domainId]: session.coachId }))
    }
    setExtraCoachIds(current => current.includes(session.coachId) ? current : [...current, session.coachId])
    setThreads(current => {
      const confirmation = {
        from: 'coach' as const,
        text: `Votre séance « ${session.title} » est confirmée ${session.date} à ${session.time}. À très vite !`,
        time: 'maintenant',
      }
      const existing = current.find(thread => !thread.group && thread.coachId === session.coachId)
      if (existing) {
        return current.map(thread => thread.id === existing.id
          ? { ...thread, unread: 1, messages: [...thread.messages, confirmation] }
          : thread)
      }
      return [{ id: 't-' + session.coachId, coachId: session.coachId, unread: 1, messages: [confirmation] }, ...current]
    })
  }, [goals])

  const updateQuick = useCallback((patch: Partial<SpecQuickState>) => {
    setQuick(current => ({ ...current, ...patch }))
  }, [])

  const addWater = useCallback(() => {
    setQuick(current => ({ ...current, hydration: Math.min(12, current.hydration + 1) }))
  }, [])

  const toggleTask = useCallback((id: string) => {
    setQuick(current => ({
      ...current,
      tasks: current.tasks.map(task => task.id === id ? { ...task, done: !task.done } : task),
    }))
  }, [])

  const connectDevice = useCallback((device: Omit<SpecDevice, 'connected'>) => {
    setDevices(current => {
      const exists = current.some(item => item.id === device.id)
      if (!exists) return [...current, { ...device, connected: true }]
      return current.map(item => item.id === device.id ? { ...item, ...device, connected: true } : item)
    })
  }, [])

  const disconnectDevice = useCallback((id: string) => {
    setDevices(current => current.map(item => item.id === id ? { ...item, connected: false } : item))
  }, [])

  const publishRadarPlan = useCallback((domainId: SpecDomainId, plan: RadarPlan) => {
    setRadarPlans(current => ({ ...current, [domainId]: plan }))
    setGoals(current => current.includes(domainId) ? current : [...current, domainId])
    if (plan.coachId) setCoachOverrides(current => ({ ...current, [domainId]: plan.coachId as string }))
  }, [])

  useEffect(() => {
    try { window.localStorage.setItem('evol-personalization', JSON.stringify(personalization)) } catch { /* stockage indisponible */ }
  }, [personalization])

  useEffect(() => {
    try { window.localStorage.setItem(GOALS_KEY, JSON.stringify(goals)) } catch { /* stockage indisponible */ }
  }, [goals])

  useEffect(() => {
    try { window.localStorage.setItem(OBJECTIVES_KEY, JSON.stringify(objectives)) } catch { /* stockage indisponible */ }
  }, [objectives])

  useEffect(() => {
    try { window.localStorage.setItem(SOURCE_CHOICES_KEY, JSON.stringify(sourceChoices)) } catch { /* stockage indisponible */ }
  }, [sourceChoices])

  useEffect(() => {
    try { window.localStorage.setItem(EXTRA_COACH_KEY, JSON.stringify(extraCoachIds)) } catch { /* stockage indisponible */ }
  }, [extraCoachIds])

  useEffect(() => {
    try { window.localStorage.setItem(GOAL_PROGRESS_KEY, JSON.stringify(goalProgress)) } catch { /* stockage indisponible */ }
  }, [goalProgress])

  useEffect(() => {
    try { window.localStorage.setItem(CARNET_KEY, JSON.stringify(carnetNotes)) } catch { /* stockage indisponible */ }
  }, [carnetNotes])

  useEffect(() => {
    try { window.localStorage.setItem(QUICK_KEY, JSON.stringify(quick)) } catch { /* stockage indisponible */ }
  }, [quick])

  useEffect(() => {
    try { window.localStorage.setItem(DEVICES_KEY, JSON.stringify(devices)) } catch { /* stockage indisponible */ }
  }, [devices])

  useEffect(() => {
    try { window.localStorage.setItem(NEXT_SESSION_KEY, JSON.stringify(nextSession)) } catch { /* stockage indisponible */ }
  }, [nextSession])

  useEffect(() => {
    try { window.localStorage.setItem(BOOKINGS_KEY, JSON.stringify(coacheeBookings)) } catch { /* stockage indisponible */ }
  }, [coacheeBookings])

  useEffect(() => {
    try { window.localStorage.setItem(RADAR_PLANS_KEY, JSON.stringify(radarPlans)) } catch { /* stockage indisponible */ }
  }, [radarPlans])

  useEffect(() => {
    try { window.localStorage.setItem(COACH_OVERRIDES_KEY, JSON.stringify(coachOverrides)) } catch { /* stockage indisponible */ }
  }, [coachOverrides])

  useEffect(() => {
    try { window.localStorage.setItem(EMPTY_PREVIEW_KEY, emptyPreview ? '1' : '0') } catch { /* stockage indisponible */ }
  }, [emptyPreview])

  useEffect(() => {
    try { window.localStorage.setItem(THEME_KEY, theme) } catch { /* stockage indisponible */ }
  }, [theme])

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', theme === 'dark')
    root.dataset.theme = theme
    root.style.colorScheme = theme
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', theme === 'dark' ? '#0A0A0C' : '#F5F6F8')
  }, [theme])

  useEffect(() => {
    try { window.localStorage.setItem(ENTRIES_KEY, JSON.stringify(entries)) } catch { /* stockage indisponible */ }
  }, [entries])

  useEffect(() => {
    try {
      if (checkinDate) window.localStorage.setItem(CHECKIN_KEY, checkinDate)
      else window.localStorage.removeItem(CHECKIN_KEY)
    } catch { /* stockage indisponible */ }
  }, [checkinDate])

  const addEntries = (records: EntryRecord[]) => setEntries(current => [...records, ...current])

  const toggleFollowCoach = (id: string) => {
    setFollowedCoachIds(prev => {
      const exists = prev.includes(id)
      const next = exists ? (prev.length > 1 ? prev.filter(x => x !== id) : prev) : [...prev, id]
      if (!exists) {
        setThreads(ts => {
          if (ts.some(t => !t.group && t.coachId === id)) return ts
          const c = COACHES.find(x => x.id === id)
          return [
            {
              id: 't-' + id,
              coachId: id,
              unread: 1,
              messages: CHAT_SEED[id] ?? [{ from: 'coach', text: `Bonjour Alex ! Ravi·e de rejoindre votre équipe (${c?.role ?? 'Expert'}).`, time: 'maintenant' }],
            },
            ...ts,
          ]
        })
      }
      return next
    })
  }

  const value = useMemo<Store>(() => ({
    role, setRole, name, setName, avatar, setAvatar, guest, setGuest, tab, setTab,
    notifications, dismissNotification,
    hideExplorer, setHideExplorer, coachSync, setCoachSync, program, setProgram,
    nextSession, bookSession, radarPlans, publishRadarPlan, coachOverrides,
    emptyPreview, setEmptyPreview,
    personalization, setPersonalization,
    goals, setGoals, objectives, setObjectives, sourceChoices, setSourceChoices,
    theme, setTheme, toggleTheme: () => setTheme(t => (t === 'dark' ? 'light' : 'dark')),
    threads, setThreads, followedCoachIds, setFollowedCoachIds, toggleFollowCoach,
    selectedRadarAxis, setSelectedRadarAxis,
    entries, setEntries, addEntries, checkinDate, setCheckinDate,
    extraCoachIds, setExtraCoachIds, goalProgress, advanceGoal,
    carnetNotes, addCarnetNote, removeCarnetNote, quick, updateQuick, addWater, toggleTask,
    devices, connectDevice, disconnectDevice,
    consent, setConsent, quizDomains, setQuizDomains,
    coachClient, setCoachClient,
    coacheeShares, setCoacheeShares, coacheeBooking, setCoacheeBooking,
    coacheeBookings, addCoacheeBooking, cancelCoacheeBooking,
    coacheeTandems, setCoacheeTandems, coachOpen, setCoachOpen,
    reset: () => {
      setRole('coache'); setTab('hub'); setGuest(false); setName('Alex'); setAvatar(null)
      setNotifications(SPEC_NOTIFICATIONS)
      setHideExplorer(false); setProgram(false); setCoachSync({ agenda: true, signaux: true })
      setNextSession(SPEC_NEXT_SESSION); setRadarPlans({}); setCoachOverrides({}); setEmptyPreview(false)
      setPersonalization(DEFAULT_PERSONALIZATION)
      setGoals([]); setObjectives({}); setSourceChoices({})
      setThreads(THREADS); setFollowedCoachIds(['camille', 'nora'])
      setEntries(MOCK_ENTRIES); setCheckinDate(null)
      setExtraCoachIds([]); setGoalProgress(defaultGoalProgress()); setCarnetNotes(CARNET_SEED)
      setQuick(DEFAULT_QUICK); setDevices(DEFAULT_DEVICES)
      setConsent(DEFAULT_CONSENT); setQuizDomains([])
      setCoacheeShares(INITIAL_SHARES); setCoacheeBooking(null); setCoacheeBookings([]); setCoacheeTandems(INITIAL_TANDEMS)
    },
  }), [role, name, avatar, guest, tab, notifications, dismissNotification, hideExplorer, coachSync, personalization, goals, objectives, sourceChoices, theme, threads, followedCoachIds, selectedRadarAxis, entries, checkinDate, consent, quizDomains, coachClient, coacheeShares, coacheeBooking, coacheeBookings, addCoacheeBooking, cancelCoacheeBooking, coacheeTandems, coachOpen, program, nextSession, bookSession, radarPlans, publishRadarPlan, coachOverrides, emptyPreview, extraCoachIds, goalProgress, advanceGoal, carnetNotes, addCarnetNote, removeCarnetNote, quick, updateQuick, addWater, toggleTask, devices, connectDevice, disconnectDevice])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useStore outside provider')
  return v
}
