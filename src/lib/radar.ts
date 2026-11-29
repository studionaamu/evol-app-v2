import type {
  DomainDefinition,
  DomainGoal,
  DomainId,
  DomainState,
  EntryRecord,
} from '../types/evol'
import { metricsForDomain } from '../config/metrics'

const DAY_MS = 86_400_000
const REGULARITY_WINDOW_DAYS = 28
const REGULARITY_FLOOR = 20

export function localDayKey(date = new Date()): string {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

export type RadarDatum = {
  domain: DomainDefinition
  state: DomainState
  goalProgress: number
  regularity: number
  score: number
  acquired: number
  momentum: number
}

export type RadarPrevious = Partial<Record<DomainId, Pick<RadarDatum, 'acquired' | 'momentum'>>>

function utcDay(dateKey: string): number {
  return Date.parse(`${dateKey}T00:00:00Z`)
}

export function daysBetween(older: string, newer: string): number {
  return Math.round((utcDay(newer) - utcDay(older)) / DAY_MS)
}

export function entriesForDomain(entries: EntryRecord[], domainId: DomainId): EntryRecord[] {
  const metricIds = new Set(metricsForDomain(domainId).map(metric => metric.id))
  return entries.filter(entry => metricIds.has(entry.metricId))
}

export function lastEntryDate(entries: EntryRecord[], domainId: DomainId): string | null {
  const dates = entriesForDomain(entries, domainId).map(entry => entry.date).sort()
  return dates.length > 0 ? dates[dates.length - 1] : null
}

export function stateForDomain(
  lastDate: string | null,
  today: string,
  paused = false,
): DomainState {
  if (paused) return 'paused'
  if (!lastDate) return 'calm'
  const days = daysBetween(lastDate, today)
  if (days <= 7) return 'active'
  if (days <= 14) return 'calm'
  return 'resume'
}

export function regularityScore(
  entries: EntryRecord[],
  domainId: DomainId,
  today: string,
): number {
  const threshold = daysBetween('2000-01-01', today) - REGULARITY_WINDOW_DAYS
  const dates = new Set(
    entriesForDomain(entries, domainId)
      .filter(entry => daysBetween('2000-01-01', entry.date) > threshold)
      .map(entry => entry.date),
  )
  const ratio = (dates.size / REGULARITY_WINDOW_DAYS) * 100
  return Math.round(Math.max(REGULARITY_FLOOR, Math.min(100, ratio)))
}

export function scoreForDomain(goalProgress: number, regularity: number): number {
  return Math.round(goalProgress * 0.6 + regularity * 0.4)
}

export function smoothScore(previous: number, next: number): number {
  return Math.round(previous + 0.3 * (next - previous))
}

export function buildRadarScores({
  domains,
  goals,
  entries,
  today,
  pausedDomainIds = [],
  previous,
}: {
  domains: DomainDefinition[]
  goals: DomainGoal[]
  entries: EntryRecord[]
  today: string
  pausedDomainIds?: DomainId[]
  previous?: RadarPrevious
}): RadarDatum[] {
  return domains.map(domain => {
    const goal = goals.find(item => item.domainId === domain.id)
    const goalProgress = goal?.progress ?? 20
    const lastDate = lastEntryDate(entries, domain.id)
    const state = stateForDomain(lastDate, today, pausedDomainIds.includes(domain.id))
    const regularity = regularityScore(entries, domain.id, today)
    const score = scoreForDomain(goalProgress, regularity)
    const prior = previous?.[domain.id]

    const acquired = prior?.acquired ?? Math.max(goalProgress, score)
    const targetMomentum = state === 'paused' ? Math.max(REGULARITY_FLOOR, score - 20) : score
    const momentum = prior ? smoothScore(prior.momentum, targetMomentum) : targetMomentum

    return {
      domain,
      state,
      goalProgress,
      regularity,
      score,
      acquired,
      momentum,
    }
  })
}
