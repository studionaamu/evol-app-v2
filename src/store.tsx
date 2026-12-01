import React, { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { THREADS, DEFAULT_CONSENT, COACHES, CHAT_SEED, type Consent, type QuizMode, type Thread } from './data'
import { MOCK_ENTRIES } from './data/mock'
import { localDayKey } from './lib/radar'
import type { EntryRecord } from './types/evol'

type Role = 'coache' | 'coach'
type Tab = 'hub' | 'ecosystem' | 'explorer' | 'carnet' | 'synergy' | 'profile'
export type Theme = 'dark' | 'light'
export type CoachSync = { agenda: boolean; signaux: boolean }
export type EvaFeedbackStatus = 'saved' | 'done' | 'skipped'
export type EvaFeedback = { status: EvaFeedbackStatus; reason?: string; at: number }
export type Personalization = {
  time: 5 | 10 | 20
  avoid: string[]
  quizMode: QuizMode | null
  feedback: Record<string, EvaFeedback>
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
  coachSync: CoachSync
  setCoachSync: React.Dispatch<React.SetStateAction<CoachSync>>
  personalization: Personalization
  setPersonalization: React.Dispatch<React.SetStateAction<Personalization>>
  goals: string[]
  setGoals: (goals: string[]) => void
  simplified: boolean
  setSimplified: (simplified: boolean) => void
  theme: Theme
  setTheme: (theme: Theme) => void
  toggleTheme: () => void
  tab: Tab
  setTab: (t: Tab) => void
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
  checkinDate: string | null
  setCheckinDate: (date: string | null) => void
  consent: Consent
  setConsent: React.Dispatch<React.SetStateAction<Consent>>
  quizDomains: string[]
  setQuizDomains: (d: string[]) => void
  coachClient: string
  setCoachClient: (id: string) => void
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

function initialTheme(): Theme {
  if (typeof window === 'undefined') return 'dark'
  try {
    const saved = window.localStorage.getItem('evol-theme')
    return saved === 'light' || saved === 'dark' ? saved : 'dark'
  } catch {
    return 'dark'
  }
}

const ENTRIES_KEY = 'evol-v1-entries'
const CHECKIN_KEY = 'evol-v1-checkin-date'
const GOALS_KEY = 'evol-v1-goals'
const SIMPLIFIED_KEY = 'evol-v1-simplified'

function initialGoals(): string[] {
  if (typeof window === 'undefined') return ['sport', 'mental']
  try {
    const raw = window.localStorage.getItem(GOALS_KEY)
    const parsed = raw ? JSON.parse(raw) : null
    return Array.isArray(parsed) && parsed.every(item => typeof item === 'string') ? parsed : ['sport', 'mental']
  } catch {
    return ['sport', 'mental']
  }
}

function initialSimplified(): boolean {
  if (typeof window === 'undefined') return false
  try { return window.localStorage.getItem(SIMPLIFIED_KEY) === '1' } catch { return false }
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

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [role, setRole] = useState<Role>('coache')
  const [name, setName] = useState('Alex')
  const [avatar, setAvatar] = useState<string | null>(null)
  const [guest, setGuest] = useState(false)
  const [hideExplorer, setHideExplorer] = useState(false)
  const [program, setProgram] = useState(false)
  const [coachSync, setCoachSync] = useState<CoachSync>({ agenda: true, signaux: true })
  const [personalization, setPersonalization] = useState<Personalization>(initialPersonalization)
  const [goals, setGoals] = useState<string[]>(initialGoals)
  const [simplified, setSimplified] = useState(initialSimplified)
  const [theme, setTheme] = useState<Theme>(initialTheme)
  const [tab, setTab] = useState<Tab>('ecosystem')
  const [threads, setThreads] = useState<Thread[]>(THREADS)
  const [followedCoachIds, setFollowedCoachIds] = useState<string[]>(['camille', 'nora'])
  const [selectedRadarAxis, setSelectedRadarAxis] = useState<string | null>('Sommeil')
  const [entries, setEntries] = useState<EntryRecord[]>(initialEntries)
  const [checkinDate, setCheckinDate] = useState<string | null>(initialCheckinDate)
  const [consent, setConsent] = useState<Consent>(DEFAULT_CONSENT)
  const [quizDomains, setQuizDomains] = useState<string[]>([])
  const [coachClient, setCoachClient] = useState('camille')

  useEffect(() => {
    try { window.localStorage.setItem('evol-personalization', JSON.stringify(personalization)) } catch { /* stockage indisponible */ }
  }, [personalization])

  useEffect(() => {
    try { window.localStorage.setItem(GOALS_KEY, JSON.stringify(goals)) } catch { /* stockage indisponible */ }
  }, [goals])

  useEffect(() => {
    try { window.localStorage.setItem(SIMPLIFIED_KEY, simplified ? '1' : '0') } catch { /* stockage indisponible */ }
  }, [simplified])

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', theme === 'dark')
    root.dataset.theme = theme
    root.style.colorScheme = theme
    const meta = document.querySelector('meta[name=theme-color]')
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#101013' : '#F1EFF7')
    try { window.localStorage.setItem('evol-theme', theme) } catch { /* stockage indisponible */ }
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
    hideExplorer, setHideExplorer, coachSync, setCoachSync, program, setProgram,
    personalization, setPersonalization,
    goals, setGoals, simplified, setSimplified,
    theme, setTheme, toggleTheme: () => setTheme(t => (t === 'dark' ? 'light' : 'dark')),
    threads, setThreads, followedCoachIds, setFollowedCoachIds, toggleFollowCoach,
    selectedRadarAxis, setSelectedRadarAxis,
    entries, setEntries, addEntries, checkinDate, setCheckinDate,
    consent, setConsent, quizDomains, setQuizDomains,
    coachClient, setCoachClient,
    reset: () => {
      setRole('coache'); setTab('ecosystem'); setGuest(false); setName('Alex'); setAvatar(null)
      setHideExplorer(false); setProgram(false); setCoachSync({ agenda: true, signaux: true })
      setPersonalization(DEFAULT_PERSONALIZATION)
      setGoals([]); setSimplified(false)
      setThreads(THREADS); setFollowedCoachIds(['camille', 'nora'])
      setEntries(MOCK_ENTRIES); setCheckinDate(null)
      setConsent(DEFAULT_CONSENT); setQuizDomains([])
    },
  }), [role, name, avatar, guest, tab, hideExplorer, coachSync, personalization, goals, simplified, theme, threads, followedCoachIds, selectedRadarAxis, entries, checkinDate, consent, quizDomains, coachClient, program])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useStore outside provider')
  return v
}
