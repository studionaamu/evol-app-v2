/* Modèle partagé EVOL — source de vérité des types métier. */

export type DomainId = 'sport' | 'nutrition' | 'mental' | 'sommeil' | 'coaching'

export type DomainDefinition = {
  id: DomainId
  label: string
  shortLabel: string
}

export type MetricValue = number | boolean | string[]

export type MetricInputType =
  | 'stepper'
  | 'slider'
  | 'scale5'
  | 'toggle'
  | 'duration'
  | 'number'
  | 'checklist'

export type MetricFrequency = 'daily' | 'weekly' | 'perSession'

export type MetricAggregate = 'sum' | 'avg' | 'count' | 'last'

export type MetricHelp = {
  what: string
  how: string
  when: string
  why: string
  example: string
}

export type MetricDef = {
  id: string
  domainId: DomainId
  label: string
  unit: string
  inputType: MetricInputType
  frequency: MetricFrequency
  min?: number
  max?: number
  step?: number
  /** Libellés d'une checklist : extension nécessaire du MetricDef du prompt. */
  options?: string[]
  defaultValue: MetricValue
  aggregate: MetricAggregate
  target?: number
  help: MetricHelp
  isPrimary: boolean
  optionalByCoach: boolean
  sensitive: boolean
}

/** Date locale AAAA-MM-JJ ; le jour logique court de 3 h à 3 h. */
export type DateKey = string

export type EntrySource = 'manual' | 'import'

export type EntryRecord = {
  id: string
  metricId: string
  coachId: string
  value: MetricValue
  date: DateKey
  createdAt: string
  source: EntrySource
}

export type EvolCoach = {
  id: string
  domainId: DomainId
  name: string
  specialty: string
  photo: string
  initials: string
  hue: string
  nextSession: string
}

export type GoalMilestone = {
  id: string
  label: string
  done: boolean
}

export type DomainGoal = {
  id: string
  domainId: DomainId
  coachId: string
  title: string
  /** Progression de 0 à 100. */
  progress: number
  milestones: GoalMilestone[]
}

export type DomainState = 'active' | 'calm' | 'paused' | 'resume'

export type OnboardingQuestion = {
  id: string
  label: string
  kind: 'choice' | 'number' | 'date'
  options?: string[]
  optional?: boolean
}

export type PlannedAction = {
  id: string
  label: string
  metricId?: string
  dayRule: string
  durationMin?: number
  target?: number
  /** Deux lignes maximum. */
  instructions: string
  autoCompleteWhen?: string
}

export type ProgramPhase = {
  id: string
  label: string
  weeks: number
}

export type ProgramMilestone = {
  id: string
  label: string
  targetWeek: number
}

export type Program = {
  id: string
  label: string
  durationWeeks: number
  phases: ProgramPhase[]
  weeklyTemplate: PlannedAction[]
  milestones: ProgramMilestone[]
}

export type SubTrack = {
  id: string
  label: string
  description: string
  onboardingQuestions: OnboardingQuestion[]
  defaultMetricIds: string[]
  optionalMetricIds: string[]
  starterProgram: Program
  integrations: IntegrationId[]
}

export type DomainPack = {
  domainId: DomainId
  subTracks: SubTrack[]
}

export type IntegrationId =
  | 'strava'
  | 'polar'
  | 'suunto'
  | 'garmin'
  | 'apple_health'
  | 'health_connect'

export type IntegrationDef = {
  id: IntegrationId
  label: string
  provider: string
  importedMetricIds: string[]
  mode: 'mock' | 'live'
  sensitive: true
}

export type CoachReport = {
  id: string
  domainId: DomainId
  coachId: string
  date: string
  title: string
  body: string
}

export type TodayAction = {
  id: string
  domainId: DomainId
  coachId: string
  label: string
  durationMin: number
  kind: 'session' | 'routine' | 'entry'
  metricId?: string
}
