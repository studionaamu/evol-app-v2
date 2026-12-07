import type {
  CoachReport,
  DomainGoal,
  DomainId,
  EntryRecord,
  EvolCoach,
  MetricValue,
  TodayAction,
} from '../types/evol'

/* Données de démonstration EVOL.
   Quatre domaines ont quatorze jours de saisies. Coaching de vie est
   volontairement en pause : sa dernière saisie date de J-16. */

export const MOCK_COACHES_BY_DOMAIN: Record<DomainId, EvolCoach> = {
  sport: {
    id: 'marc',
    domainId: 'sport',
    name: 'Marc Lefèvre',
    specialty: 'Sport & réathlétisation',
    photo: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=500&q=80&auto=format&fit=crop',
    initials: 'ML',
    hue: '208',
    nextSession: 'Mardi · 07:30',
  },
  nutrition: {
    id: 'nora',
    domainId: 'nutrition',
    name: 'Nora Benali',
    specialty: 'Nutrition & équilibre alimentaire',
    photo: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=500&q=80&auto=format&fit=crop',
    initials: 'NB',
    hue: '36',
    nextSession: 'Jeudi · 18:00',
  },
  mental: {
    id: 'elodie',
    domainId: 'mental',
    name: 'Élodie Martin',
    specialty: 'Psychologue & équilibre mental',
    photo: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=500&q=80&auto=format&fit=crop',
    initials: 'EM',
    hue: '268',
    nextSession: 'Mercredi · 12:00',
  },
  sommeil: {
    id: 'camille',
    domainId: 'sommeil',
    name: 'Camille Durand',
    specialty: 'Sommeil & récupération',
    photo: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=500&q=80&auto=format&fit=crop',
    initials: 'CD',
    hue: '152',
    nextSession: 'Lundi · 09:30',
  },
  coaching: {
    id: 'karim',
    domainId: 'coaching',
    name: 'Karim Bensaïd',
    specialty: 'Coach de vie & transitions',
    photo: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=500&q=80&auto=format&fit=crop',
    initials: 'KB',
    hue: '24',
    nextSession: 'Mardi · 14:00',
  },
}

export const MOCK_COACHES: EvolCoach[] = Object.values(MOCK_COACHES_BY_DOMAIN)

export const MOCK_GOALS_BY_DOMAIN: Record<DomainId, DomainGoal> = {
  sport: {
    id: 'goal-sport',
    domainId: 'sport',
    coachId: 'marc',
    title: 'Bouger trois fois par semaine sans douleur',
    progress: 64,
    milestones: [
      { id: 'sport-m1', label: 'Deux séances douces par semaine', done: true },
      { id: 'sport-m2', label: 'Quatre semaines consécutives à trois séances', done: false },
      { id: 'sport-m3', label: 'Reprise en club', done: false },
    ],
  },
  nutrition: {
    id: 'goal-nutrition',
    domainId: 'nutrition',
    coachId: 'nora',
    title: 'Trois repas structurés, sans culpabilité',
    progress: 72,
    milestones: [
      { id: 'nutrition-m1', label: 'Repas du matin posé cinq jours sur sept', done: true },
      { id: 'nutrition-m2', label: 'Déjeuner sans écran trois fois par semaine', done: false },
      { id: 'nutrition-m3', label: 'Dîner terminé avant 20 h 30', done: false },
    ],
  },
  mental: {
    id: 'goal-mental',
    domainId: 'mental',
    coachId: 'elodie',
    title: 'Retrouver un calme disponible au quotidien',
    progress: 69,
    milestones: [
      { id: 'mental-m1', label: 'Respiration de cinq minutes, quatre jours sur sept', done: true },
      { id: 'mental-m2', label: 'Nommer une émotion chaque soir', done: false },
      { id: 'mental-m3', label: 'Une semaine avec un temps de pause quotidien', done: false },
    ],
  },
  sommeil: {
    id: 'goal-sommeil',
    domainId: 'sommeil',
    coachId: 'camille',
    title: 'Sept heures de sommeil, la plupart des nuits',
    progress: 76,
    milestones: [
      { id: 'sommeil-m1', label: 'Rituel du soir avant 22 h', done: true },
      { id: 'sommeil-m2', label: 'Quatre nuits à sept heures trente sur sept', done: false },
      { id: 'sommeil-m3', label: 'Réveil sans écran', done: false },
    ],
  },
  coaching: {
    id: 'goal-coaching',
    domainId: 'coaching',
    coachId: 'karim',
    title: 'Retrouver une direction claire et tenable',
    progress: 42,
    milestones: [
      { id: 'coaching-m1', label: 'Trois priorités posées', done: true },
      { id: 'coaching-m2', label: 'Une action alignée chaque jour', done: false },
      { id: 'coaching-m3', label: 'Trois revues de semaine tenues', done: false },
    ],
  },
}

export const MOCK_GOALS: DomainGoal[] = Object.values(MOCK_GOALS_BY_DOMAIN)

export const MOCK_INACTIVE_DOMAIN: DomainId = 'coaching'

export const MOCK_TODAY_ACTIONS: TodayAction[] = [
  {
    id: 'today-sport',
    domainId: 'sport',
    coachId: 'marc',
    label: 'Séance mobilité & force douce',
    durationMin: 30,
    kind: 'session',
    metricId: 'sport_duration',
  },
  {
    id: 'today-mental',
    domainId: 'mental',
    coachId: 'elodie',
    label: 'Cohérence cardiaque',
    durationMin: 5,
    kind: 'routine',
    metricId: 'mental_breathing',
  },
  {
    id: 'today-nutrition',
    domainId: 'nutrition',
    coachId: 'nora',
    label: 'Check-in nutrition',
    durationMin: 2,
    kind: 'entry',
    metricId: 'nutrition_hydration',
  },
]

export const MOCK_REPORTS: CoachReport[] = [
  {
    id: 'report-sport',
    domainId: 'sport',
    coachId: 'marc',
    date: 'Hier',
    title: 'Mobilité : amplitude en progression',
    body: 'La mobilité des hanches est plus fluide. On garde deux séances douces cette semaine et on ajoute la marche active du vendredi.',
  },
  {
    id: 'report-sleep',
    domainId: 'sommeil',
    coachId: 'camille',
    date: 'Lundi',
    title: 'Nuits plus régulières',
    body: 'Le rituel du soir porte ses fruits. La prochaine étape est de stabiliser l’heure de réveil, même le week-end.',
  },
]

/* Dates de démonstration relatives au jour courant. */

function localDay(daysAgo: number, hour: number, minute = 0): Date {
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysAgo, hour, minute, 0, 0)
}

function dateKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

export const MOCK_TODAY = dateKey(localDay(0, 12))

type MockDay = {
  daysAgo: number
  hour: number
  minute?: number
  values: Record<string, MetricValue | null>
}

type MockMetricSeries = Record<string, (MetricValue | null)[]>

const ACTIVE_DAYS = 14

function dailySeries(valuesByMetric: MockMetricSeries, hour: number): MockDay[] {
  return Array.from({ length: ACTIVE_DAYS }, (_, index) => {
    const values: Record<string, MetricValue | null> = {}
    for (const [metricId, series] of Object.entries(valuesByMetric)) {
      values[metricId] = series[index] ?? null
    }
    return { daysAgo: ACTIVE_DAYS - 1 - index, hour, values }
  })
}

function entriesFor(domainId: DomainId, days: MockDay[]): EntryRecord[] {
  const coach = MOCK_COACHES_BY_DOMAIN[domainId]

  return days.flatMap(day => {
    const createdAt = localDay(day.daysAgo, day.hour, day.minute)
    const date = dateKey(createdAt)

    return Object.entries(day.values).flatMap(([metricId, value]) => {
      if (value === null) return []

      return [{
        id: `mock-${domainId}-${metricId}-${date}`,
        metricId,
        coachId: coach.id,
        value,
        date,
        createdAt: createdAt.toISOString(),
        source: 'manual' as const,
      }]
    })
  })
}

const SPORT_DAYS = dailySeries({
  sport_sessions: [1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1],
  sport_duration: [40, null, 35, 45, null, 50, null, 30, 45, null, 40, 55, null, 35],
  sport_rpe: [6, null, 7, 7, null, 8, null, 6, 7, null, 7, 8, null, 6],
}, 18)

const NUTRITION_DAYS = dailySeries({
  nutrition_meals: [
    ['Petit-déjeuner', 'Déjeuner'],
    ['Petit-déjeuner', 'Déjeuner', 'Dîner'],
    ['Petit-déjeuner', 'Dîner'],
    ['Petit-déjeuner', 'Déjeuner', 'Dîner'],
    ['Déjeuner', 'Dîner'],
    ['Petit-déjeuner', 'Déjeuner', 'Dîner'],
    ['Petit-déjeuner', 'Déjeuner', 'Dîner'],
    ['Petit-déjeuner', 'Déjeuner'],
    ['Petit-déjeuner', 'Déjeuner', 'Dîner'],
    ['Déjeuner', 'Dîner'],
    ['Petit-déjeuner', 'Déjeuner', 'Dîner'],
    ['Petit-déjeuner', 'Déjeuner', 'Dîner'],
    ['Petit-déjeuner', 'Déjeuner'],
    ['Petit-déjeuner', 'Déjeuner', 'Dîner'],
  ],
  nutrition_hydration: [6, 5, 7, 8, 6, 7, 8, 7, 6, 8, 7, 8, 7, 8],
}, 8)

const MENTAL_DAYS = dailySeries({
  mental_mood: [4, 3, 4, 4, 3, 4, 5, 4, 3, 4, 4, 5, 4, 4],
  mental_stress: [2, 3, 2, 3, 2, 2, 1, 2, 3, 2, 2, 1, 2, 2],
  mental_breathing: [5, 5, 0, 10, 5, 5, 10, 5, 0, 5, 10, 10, 5, 5],
}, 20)

const SLEEP_DAYS = dailySeries({
  sleep_hours: [7.5, 6.8, 7.2, 7.8, 6.5, 7.4, 7.9, 7.1, 6.9, 7.6, 7.3, 8, 7.4, 7.7],
  sleep_quality: [4, 3, 4, 5, 3, 4, 5, 4, 3, 5, 4, 5, 4, 5],
  sleep_energy: [4, 3, 4, 4, 3, 4, 5, 4, 3, 4, 4, 5, 4, 4],
}, 7)

/* Coaching de vie est le domaine en pause : dernière saisie à J-16. */
const COACHING_DAYS: MockDay[] = [
  {
    daysAgo: 23,
    hour: 17,
    values: { coaching_clarity: 3, coaching_actions: 2, coaching_review: true },
  },
  {
    daysAgo: 19,
    hour: 17,
    values: { coaching_clarity: 4, coaching_actions: 3, coaching_review: false },
  },
  {
    daysAgo: 16,
    hour: 17,
    values: { coaching_clarity: 4, coaching_actions: 2, coaching_review: false },
  },
]

export const MOCK_ENTRIES: EntryRecord[] = [
  ...entriesFor('sport', SPORT_DAYS),
  ...entriesFor('nutrition', NUTRITION_DAYS),
  ...entriesFor('mental', MENTAL_DAYS),
  ...entriesFor('sommeil', SLEEP_DAYS),
  ...entriesFor('coaching', COACHING_DAYS),
].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
