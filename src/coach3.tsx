import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode, type UIEvent } from 'react'
import { Icon } from './Icon'
import { useStore, type CoacheeBooking, type CoacheeShare } from './store'
import { haptic } from './haptics'
import { COACHES, type Coach } from './data'
import { U3Arrow, U3Check, U3Radar, type RadarAxis } from './design3'
import { EvaCard, EvaOrb, EvaPresence } from './Eva'
import { Avatar } from './bits'
import { XP_SEEDS, XP_USER, kmBetween, type XPCategory } from './xpCoaches'
import { XP_PARIS_SEEDS } from './xpParisCoaches'
import { coachFreebie, coachPrograms, coachReviews } from './xpProfile'
import { CoachMap } from './CoachMap'
import { readCoacheeProfile, saveCoacheeProfile } from './session'

/* ============================================================
   PARCOURS COACHÉ — v3
   Onboarding, métriques, radar, coachs, partage, réservation.
   ============================================================ */


const TAB_SCROLL = new Map<string, number>()

function useTabScroll(key: string) {
  const ref = useRef<HTMLElement | null>(null)
  useEffect(() => {
    const el = ref.current
    if (el) el.scrollTop = TAB_SCROLL.get(key) ?? 0
  }, [key])
  const onScroll = (e: UIEvent<HTMLElement>) => {
    TAB_SCROLL.set(key, e.currentTarget.scrollTop)
  }
  return { ref, onScroll }
}

type V3Domain = 'sport' | 'nutrition' | 'bien-etre' | 'developpement'
type Modality = 'visio' | 'presentiel' | 'appel'
type SlotFormat = 'prive' | 'groupe'
type Step = 'onboarding' | 'home' | 'carnet' | 'explorer' | 'messages' | 'profile' | 'coach' | 'share' | 'booking' | 'confirmation'
type Tone = 'up' | 'down' | 'flat'
type GoalKind = 'running' | 'nutrition' | 'sleep' | 'calm' | 'strength'
type HomeDomainKey = 'running' | 'strength' | 'nutrition' | 'sleep' | 'calm' | 'development' | 'weight'

type GoalHero = {
  kind: GoalKind
  eyebrow: string
  label: string
  value: string
  unit: string
  trend: string
  tone: Tone
  meta: string
  sentence: string
  action: string
  actionKind: 'meal' | 'metric'
  metric: Metric
  gauge?: number
  parts?: { label: string; value: number }[]
}

type BalancePillar = {
  id: string
  label: string
  value: number
  delta: number
  tint: string
  factors: string[]
  action: string
}

type JournalEntry = {
  id: string
  date: string
  time: string
  kind: 'Humeur' | 'Repas' | 'Séance' | 'Habitude' | 'Transformation' | 'Note'
  title: string
  note?: string
  photo?: string
  domain?: string
  value?: string
  source?: 'eva-voice'
}

type Metric = {
  key: string
  domain: V3Domain | 'overview'
  label: string
  value: string
  unit?: string
  trend: string
  tone: Tone
  icon: string
  source: string
  insight: string
  action: string
  spark: number[]
}

type U3Slot = {
  id: string
  coachId: string
  date: string
  day: string
  time: string
  modality: Modality
  format: SlotFormat
  price: number
}

type U3Coach = Coach & {
  u3Domain: V3Domain
  u3Formats: Modality[]
  u3Slots: U3Slot[]
  xpCategory: XPCategory
  xpAge: number
  xpDistance: number
  xpLat: number
  xpLng: number
}

const DOMAINS: { id: V3Domain; label: string; icon: string; desc: string }[] = [
  { id: 'sport', label: 'Sport', icon: 'dumbbell', desc: 'Force, mobilité, récupération' },
  { id: 'nutrition', label: 'Nutrition', icon: 'utensils', desc: 'Repas, équilibre, énergie' },
  { id: 'bien-etre', label: 'Bien-être', icon: 'leaf', desc: 'Sommeil, stress, respiration' },
  { id: 'developpement', label: 'Développement', icon: 'target', desc: 'Habitudes, régularité, humeur' },
]

const GOALS = [
  { title: 'Perdre du poids', icon: 'scale', desc: 'Une progression douce, sans régime brutal.' },
  { title: 'Me remettre au sport', icon: 'activity', desc: 'Reprendre le mouvement à votre rythme.' },
  { title: 'Mieux dormir', icon: 'moon', desc: 'Un sommeil plus régulier, des réveils plus légers.' },
  { title: 'Gérer mon stress', icon: 'leaf', desc: 'Des outils simples pour retrouver du calme.' },
  { title: 'Prendre du muscle', icon: 'dumbbell', desc: 'De la force utile, sans pression.' },
]

const GOAL_HERO_FOLLOW: Record<GoalKind, string> = {
  running: 'la course',
  nutrition: 'la nutrition',
  sleep: 'le sommeil',
  calm: 'le calme',
  strength: 'la force',
}

const DOMAIN_LABEL: Record<V3Domain, string> = {
  sport: 'Sport',
  nutrition: 'Nutrition',
  'bien-etre': 'Bien-être',
  developpement: 'Développement',
}

const FORMAT_LABEL: Record<SlotFormat, string> = { prive: 'Privé', groupe: 'Groupe' }
const MODALITY_LABEL: Record<Modality, string> = { visio: 'Visio', presentiel: 'Présentiel', appel: 'Appel' }
const LOCAL_RADIUS_KM = 3.5

const RADAR_LABELS = ['Sommeil', 'Nutrition', 'Mouvement', 'Calme', 'Énergie']


const BALANCE_PILLARS: BalancePillar[] = [
  { id: 'calm', label: 'Calme', value: 62, delta: -8, tint: '#8E9BE8', factors: ['Stress modéré le soir', 'Respiration pratiquée 3 soirs'], action: 'Faire un check-in' },
  { id: 'nutrition', label: 'Nutrition', value: 80, delta: 6, tint: '#D8A46A', factors: ['4 repas consignés sur 5', 'Protéines au niveau de l’objectif'], action: 'Ajouter un repas' },
  { id: 'sleep', label: 'Sommeil', value: 72, delta: 4, tint: '#8FA3D8', factors: ['7 h 12 en moyenne', 'Réveil nocturne à 3 h'], action: 'Voir ma routine du soir' },
  { id: 'energy', label: 'Énergie', value: 70, delta: 3, tint: '#E0B36A', factors: ['Bonne énergie le matin', 'Baisse après 15 h'], action: 'Noter mon énergie' },
  { id: 'movement', label: 'Mouvement', value: 74, delta: -2, tint: '#7FB49A', factors: ['42 min d’activité', '3 séances cette semaine'], action: 'Voir ma séance' },
].sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))

const CALM_PARTS = ['calm', 'sleep', 'energy']
  .map(id => BALANCE_PILLARS.find(pillar => pillar.id === id))
  .filter((pillar): pillar is BalancePillar => Boolean(pillar))

const BALANCE_COACHES = [
  { id: 'camille', name: 'Camille', pillars: ['movement', 'energy'], tandem: 'Camille & Élodie' },
  { id: 'sofiane', name: 'Sofiane', pillars: ['movement'] },
  { id: 'elodie-marchand', name: 'Élodie', pillars: ['nutrition'], tandem: 'Camille & Élodie' },
  { id: 'thomas-lefevre', name: 'Thomas', pillars: ['sleep', 'energy'] },
]

const INITIAL_JOURNAL: JournalEntry[] = [
  { id: 'j1', date: 'Aujourd’hui', time: '07:40', kind: 'Humeur', domain: 'Réveil', value: 'Énergie 4/5', title: 'Réveil · énergie 4/5', note: 'Nuit correcte, envie de bouger.' },
  { id: 'j2', date: 'Aujourd’hui', time: '12:30', kind: 'Repas', domain: 'Nutrition', value: 'Déjeuner équilibré', title: 'Déjeuner · assiette équilibrée', note: 'Poulet, riz, légumes verts.' },
  { id: 'j3', date: 'Hier', time: '18:10', kind: 'Séance', domain: 'Mouvement', value: 'Marche · 32 min', title: 'Marche active · 32 min', note: 'Allure souple, souffle régulier.' },
]

type HomeSignal = {
  id: string
  label: string
  value: string
  unit?: string
  trend: string
  icon: string
  domain: HomeDomainKey
}

function homeSignalCards(metrics: Metric[], mealAdded: boolean): HomeSignal[] {
  const byKey = (key: string) => metrics.find(metric => metric.key === key)
  const weight = domainCardFor('weight', mealAdded)
  return [
    { id: 'sleep', label: 'Sommeil', value: byKey('sleep')?.value ?? '7 h 12', trend: byKey('sleep')?.trend ?? '+18 min', icon: 'moon', domain: 'sleep' },
    { id: 'activity', label: 'Activité', value: byKey('activity')?.value ?? '42', unit: 'min', trend: byKey('activity')?.trend ?? '+12 min', icon: 'dumbbell', domain: 'running' },
    { id: 'weight', label: 'Poids', value: weight.value, unit: weight.unit, trend: weight.trend, icon: 'scale', domain: 'weight' },
    { id: 'nutrition', label: 'Nutrition', value: byKey('nutrition')?.value ?? (mealAdded ? '1 660' : '1 040'), unit: 'kcal', trend: byKey('nutrition')?.trend ?? (mealAdded ? '4 repas' : '3 repas'), icon: 'utensils', domain: 'nutrition' },
    { id: 'stress', label: 'Stress', value: byKey('stress')?.value ?? 'Modéré', trend: byKey('stress')?.trend ?? '−8 %', icon: 'leaf', domain: 'calm' },
  ]
}

function overviewMetrics(mealAdded: boolean): Metric[] {
  return [
    {
      key: 'running', domain: 'sport', label: 'Course', value: '5,2', unit: 'km', trend: '+ 17 % cette semaine', tone: 'up',
      icon: 'activity', source: 'Apple Watch', insight: 'Votre distance progresse sans que l’allure ne se dégrade. C’est exactement le bon rythme.',
      action: 'Voir ma course', spark: [3.1, 3.4, 3.8, 4.0, 4.4, 4.8, 5.2],
    },
    {
      key: 'sleep', domain: 'bien-etre', label: 'Sommeil', value: '7 h 12', trend: '+18 min', tone: 'up',
      icon: 'moon', source: 'Apple Watch', insight: 'Votre nuit est plus longue que la semaine dernière, mais encore fragmentée.',
      action: 'Voir ma routine du soir', spark: [58, 62, 55, 68, 64, 72, 78],
    },
    {
      key: 'nutrition', domain: 'nutrition', label: 'Nutrition', value: mealAdded ? '1 660' : '1 040', unit: 'kcal',
      trend: mealAdded ? '4 repas' : '3 repas', tone: 'flat', icon: 'utensils', source: 'Analyse de la photo',
      insight: mealAdded ? 'Le déjeuner ajouté équilibre bien la journée. Les protéines sont au niveau.' : 'Le déjeuner n’est pas encore analysé. Une photo suffit à compléter la journée.',
      action: mealAdded ? 'Voir mon évolution' : 'Ajouter le repas de midi', spark: [52, 58, 61, 60, 66, 70, mealAdded ? 84 : 76],
    },
    {
      key: 'activity', domain: 'sport', label: 'Activité', value: '42', unit: 'min', trend: '+12 min', tone: 'up',
      icon: 'dumbbell', source: 'Apple Watch', insight: 'Objectif quotidien atteint. Une marche de 10 min ce soir consolide la récupération.',
      action: 'Voir ma séance', spark: [24, 38, 31, 44, 40, 48, 42],
    },
    {
      key: 'stress', domain: 'bien-etre', label: 'Stress', value: 'Modéré', trend: '−8 %', tone: 'down',
      icon: 'activity', source: 'Votre check-in', insight: 'La charge est redescendue depuis lundi. La respiration du soir fait effet.',
      action: 'Voir mon rituel du soir', spark: [72, 66, 70, 60, 64, 58, 54],
    },
    {
      key: 'composition', domain: 'sport', label: 'Composition', value: '18,4', unit: '%', trend: '−0,6 pt', tone: 'down',
      icon: 'scale', source: 'Withings · dernière mesure', insight: 'La masse grasse baisse sans perdre de force. La régularité paie.',
      action: 'Voir ma progression', spark: [20.2, 20.0, 19.6, 19.4, 19.1, 18.8, 18.4],
    },
    {
      key: 'strength', domain: 'sport', label: 'Charge', value: '42,5', unit: 'kg', trend: '+ 2,5 kg cette semaine', tone: 'up',
      icon: 'dumbbell', source: 'Vos séances EVOL', insight: 'La charge progresse sur les trois mouvements principaux, sans douleur signalée.',
      action: 'Voir ma progression', spark: [35, 36.5, 37.5, 38, 39.5, 41, 42.5],
    },
    {
      key: 'calm', domain: 'bien-etre', label: 'Calme', value: '68', unit: '/100', trend: '+ 6 pts cette semaine', tone: 'up',
      icon: 'leaf', source: 'Votre check-in', insight: 'Le calme remonte. Trois soirs de respiration et un sommeil plus régulier font la différence.',
      action: 'Ouvrir mon rituel', spark: [54, 58, 57, 61, 63, 66, 68],
    },
  ]
}

const NUTRITION_METRICS = (mealAdded: boolean): Metric[] => [
  {
    key: 'meals', domain: 'nutrition', label: 'Repas analysés', value: mealAdded ? '4' : '3', unit: '/ 4', trend: 'Aujourd’hui', tone: 'flat',
    icon: 'utensils', source: 'Analyse de la photo', insight: mealAdded ? 'Le déjeuner est ajouté. La journée est équilibrée.' : 'Il manque le déjeuner pour compléter votre journal.',
    action: mealAdded ? 'Voir mon évolution' : 'Ajouter le repas de midi', spark: [2, 3, 3, 2, 3, 3, mealAdded ? 4 : 3],
  },
  {
    key: 'calories', domain: 'nutrition', label: 'Calories', value: mealAdded ? '1 660' : '1 040', unit: 'kcal', trend: 'Équilibré', tone: 'flat',
    icon: 'activity', source: 'Votre journal du jour', insight: 'Votre apport est proche de votre besoin estimé. Aucun ajustement nécessaire.',
    action: 'Voir le détail', spark: [68, 70, 64, 72, 74, 71, mealAdded ? 82 : 74],
  },
  {
    key: 'balance', domain: 'nutrition', label: 'Équilibre', value: '82', unit: '/ 100', trend: '+6 pts', tone: 'up',
    icon: 'leaf', source: 'Analyse de l’assiette', insight: 'Les légumes et les protéines sont bien représentés. Le dîner peut rester léger.',
    action: 'Voir ma journée', spark: [62, 66, 64, 70, 72, 70, 82],
  },
  {
    key: 'protein', domain: 'nutrition', label: 'Protéines', value: '112', unit: 'g', trend: 'Objectif tenu', tone: 'up',
    icon: 'target', source: 'Votre journal du jour', insight: 'Apport adapté à votre activité et à votre objectif.',
    action: 'Voir mes repas', spark: [70, 78, 76, 82, 88, 84, 92],
  },
]

const WELLNESS_METRICS: Metric[] = [
  {
    key: 'sleep', domain: 'bien-etre', label: 'Sommeil', value: '7 h 12', trend: '+18 min', tone: 'up',
    icon: 'moon', source: 'Apple Watch', insight: 'La durée progresse. Le réveil de 3 h reste le point à travailler.',
    action: 'Voir ma routine du soir', spark: [58, 62, 55, 68, 64, 72, 78],
  },
  {
    key: 'stress', domain: 'bien-etre', label: 'Stress', value: 'Modéré', trend: '−8 %', tone: 'down',
    icon: 'activity', source: 'Votre check-in', insight: 'Le rituel de respiration du soir apaise la fin de journée.',
    action: 'Voir mon rituel', spark: [72, 66, 70, 60, 64, 58, 54],
  },
  {
    key: 'energy', domain: 'bien-etre', label: 'Énergie', value: '66', unit: '/ 100', trend: '+4 pts', tone: 'up',
    icon: 'sun', source: 'Vos signaux du jour', insight: 'Stable en matinée, plus basse après 15 h. Une pause courte aiderait.',
    action: 'Voir mon énergie', spark: [55, 62, 58, 66, 64, 70, 66],
  },
]

function radarAxes(mealAdded: boolean): RadarAxis[] {
  return [
    { label: RADAR_LABELS[0], value: 64 },
    { label: RADAR_LABELS[1], value: mealAdded ? 84 : 76 },
    { label: RADAR_LABELS[2], value: 72 },
    { label: RADAR_LABELS[3], value: 58 },
    { label: RADAR_LABELS[4], value: mealAdded ? 72 : 66 },
  ]
}

function goalKind(goal: string): GoalKind {
  const value = goal.toLowerCase()
  if (value.includes('poids')) return 'nutrition'
  if (value.includes('cou') || value.includes('sport')) return 'running'
  if (value.includes('dorm') || value.includes('sommeil')) return 'sleep'
  if (value.includes('stress') || value.includes('calme')) return 'calm'
  if (value.includes('muscle') || value.includes('masse') || value.includes('force')) return 'strength'
  return 'sleep'
}

function heroForGoal(goal: string, metrics: Metric[], mealAdded: boolean): GoalHero {
  const kind = goalKind(goal)
  const find = (key: string, fallback: Metric) => metrics.find(metric => metric.key === key) ?? fallback
  const sleep = find('sleep', WELLNESS_METRICS[0])
  const nutrition = find('nutrition', NUTRITION_METRICS(mealAdded)[0])
  const running = find('running', overviewMetrics(mealAdded)[0])
  const strength = find('strength', overviewMetrics(mealAdded)[6])
  const calm = find('calm', { ...WELLNESS_METRICS[0], key: 'calm', label: 'Calme', value: '68', unit: '/100', trend: '+ 6 pts cette semaine' })

  if (kind === 'nutrition') {
    return {
      kind,
      eyebrow: 'OBJECTIF · PERTE DE POIDS',
      label: 'Énergie restante',
      value: mealAdded ? '540' : '1 160',
      unit: 'kcal',
      trend: mealAdded ? '+ 12 g de protéines' : '3 repas sur 4',
      tone: mealAdded ? 'up' : 'flat',
      meta: `Objectif 2 200 kcal · ${mealAdded ? '1 660' : '1 040'} consommées`,
      sentence: mealAdded
        ? 'Il vous reste de la place pour un dîner léger, avec des protéines et des légumes.'
        : 'Le déjeuner n’est pas encore noté. Une photo suffit pour connaître votre marge ce soir.',
      action: mealAdded ? 'Voir ma nutrition' : 'Ajouter mon déjeuner',
      actionKind: 'meal',
      metric: nutrition,
      gauge: mealAdded ? 25 : 53,
    }
  }

  if (kind === 'running') {
    return {
      kind,
      eyebrow: 'OBJECTIF · COURSE',
      label: 'Allure moyenne',
      value: '5′42″',
      unit: '/km',
      trend: '− 8 s/km',
      tone: 'up',
      meta: '5,2 km · 29 min · objectif 5′30″ /km',
      sentence: 'Vous courez plus régulièrement que la semaine dernière, sans forcer l’allure.',
      action: 'Voir ma course',
      actionKind: 'metric',
      metric: running,
    }
  }

  if (kind === 'calm') {
    return {
      kind,
      eyebrow: 'OBJECTIF · STRESS',
      label: 'Calme',
      value: '68',
      unit: '/100',
      trend: '+ 6 pts cette semaine',
      tone: 'up',
      meta: 'Objectif 75 · sommeil 72 · énergie 70',
      sentence: 'Votre calme remonte, porté par trois soirs de respiration et des nuits plus régulières.',
      action: 'Ouvrir mon rituel',
      actionKind: 'metric',
      metric: calm,
      gauge: 68,
      parts: CALM_PARTS.map(({ label, value }) => ({ label, value })),
    }
  }

  if (kind === 'strength') {
    return {
      kind,
      eyebrow: 'OBJECTIF · PRISE DE MASSE',
      label: 'Volume cette semaine',
      value: '6 480',
      unit: 'kg',
      trend: '+ 8 % cette semaine',
      tone: 'up',
      meta: '3 séances · 42 séries · objectif 7 000 kg',
      sentence: 'Vos charges progressent sur les trois mouvements principaux, sans douleur signalée.',
      action: 'Voir ma progression',
      actionKind: 'metric',
      metric: strength,
    }
  }

  return {
    kind: 'sleep',
    eyebrow: 'OBJECTIF · SOMMEIL',
    label: 'Sommeil cette nuit',
    value: '7 h 12',
    unit: 'de sommeil',
    trend: '+ 18 min cette semaine',
    tone: 'up',
    meta: 'Objectif 7 h 30 · préparation 74',
    sentence: 'Votre sommeil profond progresse de 18 minutes, même s’il reste sous 2 h.',
    action: 'Voir ma routine du soir',
    actionKind: 'metric',
    metric: sleep,
  }
}

type DomainCardData = {
  key: HomeDomainKey
  label: string
  value: string
  unit?: string
  trend: string
  tone: Tone
  meta: string
  icon: string
  accent: string
  viz: HomeDomainKey
  gap: number
}

function domainCardFor(key: HomeDomainKey, mealAdded: boolean): DomainCardData {
  if (key === 'nutrition') {
    return {
      key, label: 'Nutrition', value: mealAdded ? '540' : '1 160', unit: 'kcal',
      trend: mealAdded ? '+ 12 g de protéines' : '3 repas sur 4', tone: mealAdded ? 'up' : 'flat',
      meta: `Restantes sur 2 200 kcal · ${mealAdded ? '4' : '3'} repas`, icon: 'utensils',
      accent: '#D8A46A', viz: key, gap: mealAdded ? 25 : 53,
    }
  }
  if (key === 'running') {
    return {
      key, label: 'Course', value: '5′42″', unit: '/km', trend: '− 8 s/km', tone: 'up',
      meta: '5,2 km · 29 min · GAP 5′35″', icon: 'activity', accent: '#7FB49A', viz: key,
      gap: 65,
    }
  }
  if (key === 'strength') {
    return {
      key, label: 'Musculation', value: '6 480', unit: 'kg', trend: '+ 8 %', tone: 'up',
      meta: '3 séances · 42 séries · objectif 7 000 kg', icon: 'dumbbell', accent: '#E0B36A', viz: key,
      gap: 8,
    }
  }
  if (key === 'sleep') {
    return {
      key, label: 'Sommeil', value: '7 h 12', trend: '+ 18 min', tone: 'up',
      meta: 'Objectif 7 h 30 · préparation 74', icon: 'moon', accent: '#8FA3D8', viz: key,
      gap: 60,
    }
  }
  if (key === 'calm') {
    return {
      key, label: 'Calme', value: '68', unit: '/100', trend: '+ 6 pts', tone: 'up',
      meta: 'Objectif 75 · 3 soirs de respiration', icon: 'leaf', accent: '#8E9BE8', viz: key,
      gap: 7,
    }
  }
  if (key === 'development') {
    return {
      key, label: 'Habitudes', value: '4 / 5', trend: 'Série 6 jours', tone: 'up',
      meta: 'Cette semaine · objectif 5 sur 7', icon: 'grid', accent: '#7FB49A', viz: key,
      gap: 20,
    }
  }
  return {
    key: 'weight', label: 'Poids', value: '72,4', unit: 'kg', trend: '− 0,6 kg / 7 j', tone: 'up',
    meta: 'Tendance lissée · objectif 68 kg', icon: 'scale', accent: '#B49CFF', viz: 'weight',
    gap: 65,
  }
}

function uniqueFormats(slots: U3Slot[]): Modality[] {
  return [...new Set(slots.map(s => s.modality))]
}

const U3_COACHES: U3Coach[] = [...XP_SEEDS, ...XP_PARIS_SEEDS].map(seed => {
  const formats = seed.formats as Modality[]
  const u3Slots: U3Slot[] = seed.slots.map((s, i) => ({
    id: `${seed.id}-${i}`,
    coachId: seed.id,
    date: s.date,
    day: dateLabel(s.date),
    time: s.time,
    modality: formats[i % formats.length],
    format: 'prive',
    price: seed.price,
  }))
  const city = seed.district ? `${seed.city} ${seed.district}` : seed.city
  const slotLabels = seed.slots.map(s => `${shortDate(s.date)} · ${s.time}`)

  return {
    id: seed.id,
    name: `${seed.firstName} ${seed.lastName}`,
    role: seed.role,
    rating: seed.rating,
    reviews: seed.reviews,
    city,
    mode: seed.formats.includes('presentiel') ? 'Présentiel' : 'À distance',
    tags: seed.tags,
    domains: ['Mouvement'],
    price: seed.price,
    available: seed.available,
    initials: `${seed.firstName[0]}${seed.lastName[0]}`.toUpperCase(),
    hue: seed.hue,
    photo: seed.photo,
    bio: seed.bio,
    experience: [],
    students: 0,
    successRate: 0,
    freeContent: [],
    testimonial: seed.reviewList,
    slots: slotLabels,
    u3Domain: 'sport',
    u3Formats: formats,
    u3Slots,
    xpCategory: seed.category,
    xpAge: seed.age,
    xpDistance: kmBetween(XP_USER.lat, XP_USER.lng, seed.lat, seed.lng),
    xpLat: seed.lat,
    xpLng: seed.lng,
  }
})

const COACH_BY_ID = new Map<string, Coach>([
  ...COACHES,
  ...U3_COACHES,
].map(c => [c.id, c]))

function dateLabel(iso: string) {
  const d = new Date(`${iso}T12:00:00`)
  const s = d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
  return s.charAt(0).toUpperCase() + s.slice(1)
}

function shortDate(iso: string) {
  const d = new Date(`${iso}T12:00:00`)
  const s = d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })
  return s.replace('.', '').replace(/^./, c => c.toUpperCase())
}

function firstName(name: string) {
  return name.split(' ')[0]
}

function metricReadPercent(values: number[]): number {
  if (values.length < 2) return 50
  const min = Math.min(...values)
  const max = Math.max(...values)
  const last = values[values.length - 1]
  if (max === min) return 50
  return Math.max(10, Math.min(94, Math.round(((last - min) / (max - min)) * 84 + 10)))
}

function shareMetricList(keys: string[], mealAdded: boolean, goal: string): CoacheeShare['metrics'] {
  const all = { sleep: '7 h 12', nutrition: mealAdded ? '2 460 kcal' : '1 840 kcal', activity: '42 min', stress: 'Modéré' }
  const labels: Record<string, string> = { sleep: 'Sommeil', nutrition: 'Nutrition', activity: 'Activité', stress: 'Stress' }
  return keys
    .filter(k => k in all)
    .map(k => ({ key: k, label: labels[k], value: all[k as keyof typeof all] }))
    .concat(keys.includes('goal') ? [{ key: 'goal', label: 'Objectif', value: goal }] : [])
}

/* ============================================================
   ROOT
   ============================================================ */

export function CoacheeApp({ onExit, onOpenCoach, startAt = 'onboarding' }: { onExit: () => void; onOpenCoach: () => void; startAt?: 'onboarding' | 'home' }) {
  const {
    name, setName, theme, setTheme,
    coacheeShares, setCoacheeShares, coacheeBooking, setCoacheeBooking,
    coacheeTandems, setCoacheeTandems,
  } = useStore()

  const [step, setStep] = useState<Step>(startAt)
  const savedProfile = readCoacheeProfile()
  const [userName, setUserName] = useState(savedProfile?.name || (name && name !== 'Alex' ? name : ''))
  const [goal, setGoal] = useState('')
  const [domains, setDomains] = useState<V3Domain[]>([])
  const [healthConnected, setHealthConnected] = useState(false)
  const [explorerCategory, setExplorerCategory] = useState<'all' | XPCategory>('all')
  const [explorerFormat, setExplorerFormat] = useState<'all' | Modality>('all')
  const [maxPrice, setMaxPrice] = useState(999)
  const [availableOnly, setAvailableOnly] = useState(false)
  const [explorerView, setExplorerView] = useState<'map' | 'list'>('map')
  const [explorerSort, setExplorerSort] = useState<'distance' | 'price' | 'availability'>('distance')
  const [explorerPick, setExplorerPick] = useState<string | null>(null)
  const [explorerQuery, setExplorerQuery] = useState('')
  const [pickedSlot, setPickedSlot] = useState<U3Slot | null>(null)
  const [coach, setCoach] = useState<U3Coach | null>(null)
  const [shareOn, setShareOn] = useState(false)
  const [shareKeys, setShareKeys] = useState<string[]>([])
  const [slot, setSlot] = useState<U3Slot | null>(null)
  const [bookingFormat, setBookingFormat] = useState<'all' | Modality>('all')
  const [mealAdded, setMealAdded] = useState(false)
  const [mealOpen, setMealOpen] = useState(false)
  const [metricOpen, setMetricOpen] = useState<Metric | null>(null)
  const [radarOpen, setRadarOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [paymentOpen, setPaymentOpen] = useState(false)
  const [paying, setPaying] = useState(false)
  const [confirmedBooking, setConfirmedBooking] = useState<CoacheeBooking | null>(null)
  const [sentMessages, setSentMessages] = useState<{ id: string; text: string; time: string }[]>([])
  const [sessionOpen, setSessionOpen] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [domainOpen, setDomainOpen] = useState<HomeDomainKey | null>(null)
  const [balanceCoach, setBalanceCoach] = useState<string | null>(null)
  const [balanceOpen, setBalanceOpen] = useState<BalancePillar | null>(null)
  const [journal, setJournal] = useState<JournalEntry[]>(INITIAL_JOURNAL)
  const [cameraOpen, setCameraOpen] = useState(false)
  const [capturePhoto, setCapturePhoto] = useState<string | null>(null)
  const photoInputRef = useRef<HTMLInputElement>(null)

  const displayName = userName || name || 'Alex'
  const currentBooking = coacheeBooking

  useEffect(() => {
    if (!notice) return
    const t = setTimeout(() => setNotice(null), 2800)
    return () => clearTimeout(t)
  }, [notice])

  useEffect(() => {
    if (!paying || !coach || !slot) return
    const t = setTimeout(() => {
      const booking: CoacheeBooking = {
        id: slot.id,
        coachId: coach.id,
        coachName: coach.name,
        date: slot.date,
        time: slot.time,
        duration: slot.format === 'groupe' ? 60 : 45,
        modality: slot.modality,
        format: slot.format,
        price: slot.price,
        address: slot.modality === 'presentiel' ? `${coach.city} · Studio EVOL` : undefined,
      }
      setCoacheeBooking(booking)
      setConfirmedBooking(booking)
      if (shareOn && shareKeys.length > 0) {
        setCoacheeShares(prev => [
          ...prev.filter(s => s.coachId !== coach.id),
          {
            coachId: coach.id,
            goal,
            domains: domains.map(d => DOMAIN_LABEL[d]),
            metrics: shareMetricList(shareKeys, mealAdded, goal),
          },
        ])
      } else {
        setCoacheeShares(prev => prev.filter(s => s.coachId !== coach.id))
      }
      setPaymentOpen(false)
      setPaying(false)
      setStep('confirmation')
      haptic('success')
    }, 1150)
    return () => clearTimeout(t)
  }, [paying, coach, slot, shareOn, shareKeys, mealAdded, goal, domains, setCoacheeBooking, setCoacheeShares])

  const finishOnboarding = (destination: 'home' | 'explorer', health: boolean) => {
    haptic('success')
    const finalName = userName.trim() || 'Alex'
    setName(finalName)
    setHealthConnected(health)
    saveCoacheeProfile({ name: finalName, onboarded: true, step: 3, wantsCoach: destination === 'explorer' })
    setStep(destination)
  }

  const toggleDomain = (id: V3Domain) => {
    haptic('select')
    setDomains(prev => {
      if (prev.includes(id)) {
        if (prev.length === 1) { setNotice('Gardez au moins un domaine.'); return prev }
        return prev.filter(d => d !== id)
      }
      return [...prev, id]
    })
  }

  const openCoach = (c: U3Coach) => {
    setCoach(c)
    setPickedSlot(null)
    setStep('coach')
  }

  const openShare = (c: U3Coach) => {
    setCoach(c)
    const existing = coacheeShares.find(s => s.coachId === c.id) ?? null
    setShareOn(Boolean(existing))
    setShareKeys(existing ? existing.metrics.map(m => m.key) : [])
    setStep('share')
  }

  const openBooking = () => {
    if (!coach) return
    haptic('light')
    setBookingFormat('all')
    setSlot(prev => (prev && prev.coachId === coach.id ? prev : coach.u3Slots[0] ?? null))
    setStep('booking')
  }

  const chooseBookingFormat = (f: 'all' | Modality) => {
    if (!coach) return
    haptic('select')
    setBookingFormat(f)
    const next = coach.u3Slots.find(s => f === 'all' || s.modality === f) ?? null
    setSlot(next)
  }

  const addMeal = () => {
    haptic('light')
    setMealAdded(true)
    setMealOpen(false)
    setMetricOpen(null)
    setJournal(prev => [
      { id: `j-meal-${Date.now()}`, date: 'Aujourd’hui', time: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }), kind: 'Repas', title: 'Déjeuner ajouté · photo analysée', note: 'Estimation modifiable dans votre évolution.' },
      ...prev,
    ])
    setNotice('Repas ajouté. Votre équilibre est à jour.')
    setCoacheeShares(prev => prev.map(share => ({
      ...share,
      metrics: shareMetricList(share.metrics.map(m => m.key), true, share.goal),
    })))
  }

  const pushJournal = (kind: JournalEntry['kind'], title: string, note?: string) => {
    const time = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
    setJournal(prev => [
      { id: `j-${Date.now()}`, date: 'Aujourd’hui', time, kind, title, note, photo: kind === 'Transformation' ? capturePhoto ?? undefined : undefined },
      ...prev,
    ])
  }

  const finishCapture = (kind: JournalEntry['kind'], title?: string, note?: string) => {
    haptic(kind === 'Repas' ? 'light' : 'success')
    if (kind === 'Repas') {
      setMealAdded(true)
      pushJournal('Repas', title ?? 'Repas ajouté · photo analysée', note ?? 'Estimation modifiable dans votre évolution.')
    } else if (kind === 'Séance') {
      pushJournal('Séance', title ?? 'Séance · renforcement, 30 min', note ?? 'Ressenti : 4/5 · énergie stable.')
    } else if (kind === 'Humeur') {
      pushJournal('Humeur', title ?? 'Check-in · humeur 4/5, énergie 3/5', note)
    } else if (kind === 'Habitude') {
      pushJournal('Habitude', title ?? 'Habitude · 20 min de marche', note)
    } else {
      pushJournal('Transformation', title ?? 'Photo de transformation', note ?? 'Visible seulement par vous.')
    }
    setCameraOpen(false)
    setCapturePhoto(null)
    setNotice(kind === 'Transformation' ? 'Photo gardée dans votre évolution privée.' : 'Ajouté à votre journée.')
  }

  const onPhotoPicked = (file: File | undefined) => {
    if (!file) return
    const url = URL.createObjectURL(file)
    setCapturePhoto(url)
    setCameraOpen(true)
    haptic('light')
  }

  const revokeShare = (coachId: string) => {
    haptic('success')
    setCoacheeShares(prev => prev.filter(s => s.coachId !== coachId))
    setNotice('Partage révoqué. Votre coach ne voit plus vos métriques.')
  }

  const toggleTandem = (id: string, active: boolean) => {
    haptic(active ? 'success' : 'light')
    setCoacheeTandems(prev => prev.map(t => (t.id === id ? { ...t, active } : t)))
    setNotice(active ? 'Tandem réouvert. Les deux coachs sont prévenus.' : 'Tandem coupé. Il reste consultable dans vos archives.')
  }

  const localNearbyCoaches = U3_COACHES.filter(c => c.xpDistance <= LOCAL_RADIUS_KM)
  const localExplorerDomains = [...new Set(localNearbyCoaches.map(c => c.xpCategory))]
  const matchedCoaches = localNearbyCoaches
    .filter(c =>
      (explorerCategory === 'all' || c.xpCategory === explorerCategory) &&
      (explorerFormat === 'all' || c.u3Formats.includes(explorerFormat)) &&
      c.price <= maxPrice &&
      (!availableOnly || c.available),
    )
    .sort((a, b) => {
      if (explorerSort === 'price') return a.price - b.price || a.xpDistance - b.xpDistance
      if (explorerSort === 'availability') {
        if (a.available !== b.available) return a.available ? -1 : 1
        const aNextSlot = upcomingSlot(a.u3Slots)
        const bNextSlot = upcomingSlot(b.u3Slots)
        const aNext = aNextSlot ? `${aNextSlot.date}T${aNextSlot.time}` : '9999'
        const bNext = bNextSlot ? `${bNextSlot.date}T${bNextSlot.time}` : '9999'
        return aNext.localeCompare(bNext) || a.xpDistance - b.xpDistance
      }
      return a.xpDistance - b.xpDistance
    })

  const bookingSlots = coach ? coach.u3Slots.filter(s => bookingFormat === 'all' || s.modality === bookingFormat) : []
  const bookingFormats = coach ? uniqueFormats(coach.u3Slots) : []

  const overview = overviewMetrics(mealAdded)
  const axes = radarAxes(mealAdded)

  const showNav = step === 'home' || step === 'carnet' || step === 'explorer' || step === 'profile'

  const sessionBooking = confirmedBooking ?? currentBooking
  const sessionCoach = sessionBooking ? U3_COACHES.find(c => c.id === sessionBooking.coachId) ?? null : null

  return (
    <div className="phone u3">
      {step === 'onboarding' && (
        <Onboarding
          name={userName}
          onName={setUserName}
          initialStep={savedProfile?.name.trim() ? savedProfile.step : 0}
          initialWantsCoach={savedProfile?.wantsCoach ?? null}
          onStep={(next, wantsCoach) => saveCoacheeProfile({ name: userName.trim(), step: next, wantsCoach })}
          onFinish={finishOnboarding}
          onExit={onExit}
        />
      )}

      {step === 'home' && (
        <Home
          name={displayName}
          goal={goal}
          metrics={overview}
          mealAdded={mealAdded}
          coach={balanceCoach}
          onCoach={id => { haptic('select'); setBalanceCoach(id) }}
          onOpenMeal={() => { haptic('light'); setMealOpen(true) }}
          onOpenDomain={key => { haptic('light'); setDomainOpen(key) }}
          sessionBooking={sessionBooking}
          sessionCoach={sessionCoach}
          onExplore={() => { haptic('light'); setStep('explorer') }}
          entries={journal}
          onOpenEvolution={() => { haptic('light'); setStep('carnet') }}
        />
      )}

      {step === 'carnet' && (
        <Carnet
          entries={journal}
          metrics={overview}
          mealAdded={mealAdded}
          onAdd={e => setJournal(prev => [e, ...prev])}
          onOpenCapture={() => setCameraOpen(true)}
          onOpenMeal={() => setMealOpen(true)}
          onOpenDomain={key => setDomainOpen(key)}
          onOpenCoach={openCoach}
        />
      )}

      {step === 'messages' && (
        <MessagesScreen
          booking={sessionBooking}
          coach={sessionCoach}
          sent={sentMessages}
          onSend={text => setSentMessages(prev => [...prev, { id: `m-${Date.now()}`, text, time: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) }])}
          onExplore={() => setStep('explorer')}
        />
      )}

      {step === 'profile' && (
        <Profile
          name={displayName}
          goal={goal}
          domains={domains}
          health={healthConnected}
          onName={setUserName}
          onGoal={setGoal}
          onToggleDomain={toggleDomain}
          onToggleHealth={() => setHealthConnected(v => !v)}
          onExit={onExit}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      )}

      {step === 'explorer' && (
        <Explorer
          coaches={matchedCoaches}
          domains={localExplorerDomains}
          query={explorerQuery}
          category={explorerCategory}
          format={explorerFormat}
          maxPrice={maxPrice}
          availableOnly={availableOnly}
          view={explorerView}
          sort={explorerSort}
          pick={explorerPick}
          onQuery={setExplorerQuery}
          onCategory={setExplorerCategory}
          onFormat={setExplorerFormat}
          onPrice={setMaxPrice}
          onAvailable={setAvailableOnly}
          onView={setExplorerView}
          onSort={setExplorerSort}
          onPick={setExplorerPick}
          onOpenCoach={openCoach}
          onReset={() => { setExplorerCategory('all'); setExplorerFormat('all'); setMaxPrice(999); setAvailableOnly(false); setExplorerQuery('') }}
        />
      )}

      {step === 'coach' && coach && (
        <CoachProfile
          coach={coach}
          picked={pickedSlot}
          onPick={setPickedSlot}
          onBack={() => { setExplorerPick(null); setStep('explorer') }}
          onReserve={() => {
            if (pickedSlot) setSlot(pickedSlot)
            openShare(coach)
          }}
        />
      )}

      {step === 'share' && coach && (
        <ShareConsent
          coach={coach}
          goal={goal}
          shareOn={shareOn}
          shareKeys={shareKeys}
          mealAdded={mealAdded}
          onToggle={() => setShareOn(v => !v)}
          onToggleMetric={key => setShareKeys(prev => prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key])}
          onBack={() => setStep('coach')}
          onContinue={openBooking}
        />
      )}

      {step === 'booking' && coach && (
        <Booking
          coach={coach}
          slots={bookingSlots}
          selected={slot}
          format={bookingFormat}
          formats={bookingFormats}
          onFormat={chooseBookingFormat}
          onSelect={setSlot}
          onBack={() => setStep('share')}
          onContinue={() => setPaymentOpen(true)}
        />
      )}

      {step === 'confirmation' && sessionBooking && sessionCoach && (
        <Confirmation
          booking={sessionBooking}
          coach={sessionCoach}
          share={coacheeShares.find(s => s.coachId === sessionCoach.id) ?? null}
          onHome={() => setStep('home')}
          onOpenCoach={onOpenCoach}
        />
      )}

      {showNav && (
        <nav className="u3-nav u3-nav4" aria-label="Navigation principale">
          <button type="button" className={'u3-nav-btn' + (step === 'home' ? ' is-on' : '')} onClick={() => setStep('home')}>
            <Icon name="home" size={20} strokeWidth={step === 'home' ? 2 : 1.7} />
            <span>Accueil</span>
          </button>
          <button type="button" className={'u3-nav-btn' + (step === 'carnet' ? ' is-on' : '')} onClick={() => setStep('carnet')}>
            <Icon name="activity" size={20} strokeWidth={step === 'carnet' ? 2 : 1.7} />
            <span>Évolution</span>
          </button>
          <button
            type="button"
            className="u3-cam-btn"
            onClick={() => photoInputRef.current?.click()}
            onContextMenu={e => { e.preventDefault(); setCameraOpen(true) }}
            aria-label="Prendre une photo. Appui long pour choisir un autre ajout."
          >
            <span><Icon name="camera" size={22} strokeWidth={1.8} /></span>
          </button>
          <button type="button" className={'u3-nav-btn' + (step === 'explorer' ? ' is-on' : '')} onClick={() => setStep('explorer')}>
            <Icon name="compass" size={20} strokeWidth={step === 'explorer' ? 2 : 1.7} />
            <span>Explorer</span>
          </button>
          <button type="button" className={'u3-nav-btn' + (step === 'profile' ? ' is-on' : '')} onClick={() => setStep('profile')}>
            <Icon name="user" size={20} strokeWidth={step === 'profile' ? 2 : 1.7} />
            <span>Profil</span>
          </button>
        </nav>
      )}

      <input
        ref={photoInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="u3-file-input"
        onChange={e => { onPhotoPicked(e.target.files?.[0]); e.target.value = '' }}
        aria-hidden
        tabIndex={-1}
      />

      {mealOpen && (
        <MealSheet
          added={mealAdded}
          onClose={() => setMealOpen(false)}
          onAdd={addMeal}
          onSeeJournal={() => { setMealOpen(false); setStep('carnet') }}
        />
      )}

      {domainOpen && (
        <DomainSheet
          domain={domainOpen}
          mealAdded={mealAdded}
          onClose={() => setDomainOpen(null)}
          onAddMeal={() => { setDomainOpen(null); setMealOpen(true) }}
          onOpenCarnet={() => { setDomainOpen(null); setStep('carnet') }}
        />
      )}

      {metricOpen && (
        <MetricSheet
          metric={metricOpen}
          onClose={() => setMetricOpen(null)}
          onAction={m => {
            if (m.key === 'nutrition' || m.key === 'meals' || m.key === 'calories' || m.key === 'balance' || m.key === 'protein') {
              setMetricOpen(null)
              setMealOpen(true)
            } else {
              setMetricOpen(null)
              setRadarOpen(true)
            }
          }}
        />
      )}

      {balanceOpen && (
        <BalanceSheet
          pillar={balanceOpen}
          onClose={() => setBalanceOpen(null)}
          onAction={() => {
            const p = balanceOpen
            setBalanceOpen(null)
            if (p.id === 'nutrition') setMealOpen(true)
            else setCameraOpen(true)
          }}
        />
      )}

      {cameraOpen && (
        <CaptureSheet
          photo={capturePhoto}
          onClose={() => { setCameraOpen(false); setCapturePhoto(null) }}
          onChoosePhoto={() => { setCapturePhoto(null); photoInputRef.current?.click() }}
          onFinish={(kind, title, note) => finishCapture(kind, title, note)}
        />
      )}

      {radarOpen && (
        <RadarSheet
          axes={axes}
          onClose={() => setRadarOpen(false)}
          onRoutine={() => { setRadarOpen(false); setNotice('Routine du soir ajoutée · 10 min avant le coucher.') }}
        />
      )}

      {settingsOpen && (
        <SettingsSheet
          domains={domains}
          theme={theme}
          shares={coacheeShares}
          tandems={coacheeTandems.filter(t => t.studentId === 'alex')}
          onToggleDomain={toggleDomain}
          onTheme={setTheme}
          onRevoke={revokeShare}
          onToggleTandem={toggleTandem}
          onClose={() => setSettingsOpen(false)}
          onExit={onExit}
        />
      )}

      {sessionOpen && sessionBooking && sessionCoach && (
        <SessionSheet
          booking={sessionBooking}
          coach={sessionCoach}
          onClose={() => setSessionOpen(false)}
          onOpenCoach={() => { setSessionOpen(false); openCoach(sessionCoach) }}
          onCancel={() => {
            setCoacheeBooking(null)
            setConfirmedBooking(null)
            setSessionOpen(false)
            setNotice('Séance annulée. L’agenda de votre coach est à jour.')
          }}
        />
      )}

      {paymentOpen && coach && slot && (
        <PaymentSheet
          coach={coach}
          slot={slot}
          paying={paying}
          onPay={() => { haptic('light'); setPaying(true) }}
          onClose={() => { if (!paying) setPaymentOpen(false) }}
        />
      )}

      {notice && <div className="u3-toast" role="status">{notice}</div>}
    </div>
  )
}

/* ============================================================
   1 · ONBOARDING
   ============================================================ */

type HealthProvider = 'apple-health' | 'health-connect' | null

function healthProvider(): HealthProvider {
  if (typeof navigator === 'undefined') return null
  if (/iPhone|iPad|iPod/i.test(navigator.userAgent)) return 'apple-health'
  if (/Android/i.test(navigator.userAgent)) return 'health-connect'
  return null
}

const ONB_COACHES = COACHES.slice(0, 5)
const ONB_POINTS = [
  { left: '50%', top: '15%' },
  { left: '82%', top: '39%' },
  { left: '68%', top: '76%' },
  { left: '32%', top: '76%' },
  { left: '18%', top: '39%' },
] as const
const ONB_LINES = ONB_POINTS.map(p => [Number.parseFloat(p.left) * 3.2, Number.parseFloat(p.top) * 3.2] as const)
const ONB_POLYGON = ONB_LINES.map(([x, y]) => `${x},${y}`).join(' ')

function Onboarding({
  name, onName, initialStep = 0, initialWantsCoach = null, onStep, onFinish, onExit,
}: {
  name: string
  onName: (v: string) => void
  initialStep?: number
  initialWantsCoach?: boolean | null
  onStep?: (step: number, wantsCoach: boolean | null) => void
  onFinish: (destination: 'home' | 'explorer', health: boolean) => void
  onExit: () => void
}) {
  const [step, setStep] = useState(() => Math.min(3, Math.max(0, initialStep)))
  const [wantsCoach, setWantsCoach] = useState<boolean | null>(initialWantsCoach)
  const onStepRef = useRef(onStep)
  onStepRef.current = onStep

  useEffect(() => {
    onStepRef.current?.(step, wantsCoach)
  }, [step, wantsCoach])
  const [healthBusy, setHealthBusy] = useState(false)
  const [healthReady, setHealthReady] = useState(false)
  const [healthStatus, setHealthStatus] = useState('')
  const healthTimer = useRef<number | null>(null)
  const provider = healthProvider()
  const canContinue = name.trim().length > 0

  useEffect(() => () => {
    if (healthTimer.current) window.clearTimeout(healthTimer.current)
  }, [])

  /* Le dernier écran arrive sous le doigt : on laisse 320 ms avant d'accepter
     un tap, pour qu'un appui sur l'écran précédent ne termine pas l'onboarding. */
  useEffect(() => {
    if (step !== 3) { setHealthReady(false); return }
    const id = window.setTimeout(() => setHealthReady(true), 320)
    return () => window.clearTimeout(id)
  }, [step])

  const cancelHealth = () => {
    if (healthTimer.current) {
      window.clearTimeout(healthTimer.current)
      healthTimer.current = null
    }
    setHealthBusy(false)
    setHealthStatus('')
  }

  const goBack = () => {
    cancelHealth()
    setStep(value => Math.max(0, value - 1))
  }

  const close = () => {
    cancelHealth()
    onExit()
  }

  const pickCoach = (now: boolean) => {
    haptic('select')
    setWantsCoach(now)
    setStep(3)
  }

  const nextFromName = () => {
    if (!canContinue) return
    haptic('select')
    setStep(1)
  }

  const activateHealth = () => {
    if (healthBusy || !healthReady) return
    haptic('light')
    setHealthBusy(true)
    setHealthStatus(
      provider === 'apple-health'
        ? 'Connexion à Apple Santé…'
        : provider === 'health-connect'
          ? 'Connexion à Health Connect…'
          : 'Connexion sécurisée…'
    )
    // Maquette web : le pont natif appelle HealthKit (iOS) ou Health Connect (Android).
    // Aucun stockage santé maison ; un refus système termine sans bloquer l’entrée.
    healthTimer.current = window.setTimeout(() => {
      onFinish(wantsCoach === true ? 'explorer' : 'home', true)
    }, 750)
  }

  const nameWidth = `${Math.min(16, Math.max(7, name.length + 2))}ch`

  return (
    <div className="u3-screen onb4">
      <header className="onb4-top">
        {step > 0
          ? <button type="button" className="onb4-nav" onClick={goBack} aria-label="Retour"><Icon name="chevron-left" size={19} /></button>
          : <span className="onb4-mark">EVOL</span>}
        <div className="onb4-progress" role="group" aria-label={`Étape ${step + 1} sur 4`}>
          {[0, 1, 2, 3].map(i => <i key={i} className={i <= step ? 'is-on' : ''} />)}
        </div>
        <button type="button" className="onb4-nav is-close" onClick={close} aria-label="Fermer"><Icon name="close" size={17} /></button>
      </header>

      {step === 0 && (
        <>
          <main className="onb4-main onb4-main-name">
            <div className="onb4-name-block">
              <p className="onb4-question" id="onb4-name-q">Bienvenue,<br />comment vous appelez-vous ?</p>
              <input
                className="onb4-name-input"
                style={{ width: nameWidth }}
                value={name}
                onChange={e => onName(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); nextFromName() } }}
                placeholder="Prénom"
                aria-labelledby="onb4-name-q"
                autoComplete="given-name"
                autoFocus
                enterKeyHint="next"
                spellCheck={false}
              />
            </div>
          </main>
          <footer className="onb4-foot">
            <button type="button" className="onb4-btn is-primary" disabled={!canContinue} onClick={nextFromName}>Continuer</button>
          </footer>
        </>
      )}

      {step === 1 && (
        <>
          <main className="onb4-main onb4-main-story">
            <div className="onb4-story">
              <div className="onb4-visual" aria-hidden>
                <svg className="onb4-links" viewBox="0 0 320 320">
                  <polygon points={ONB_POLYGON} />
                  {ONB_LINES.map(([x, y], i) => <line key={i} x1="160" y1="160" x2={x} y2={y} />)}
                </svg>
                <span className="onb4-core" />
                {ONB_COACHES.map((coach, i) => (
                  <div className="onb4-avatar" key={coach.id} style={{ left: ONB_POINTS[i].left, top: ONB_POINTS[i].top }}>
                    <Avatar hue={coach.hue} initials={coach.initials} photo={coach.photo} size={44} />
                  </div>
                ))}
              </div>
              <p className="onb4-story-copy">Un coach, ou plusieurs, <span>autour de vous.</span></p>
            </div>
          </main>
          <footer className="onb4-foot">
            <button type="button" className="onb4-btn is-primary" onClick={() => { haptic('select'); setStep(2) }}>Continuer</button>
          </footer>
        </>
      )}

      {step === 2 && (
        <main className="onb4-main onb4-main-choice">
          <div className="onb4-choice-block">
            <h1 className="onb4-question-lg">Voulez-vous un coach maintenant ou plus tard ?</h1>
            <div className="onb4-choices">
              <button type="button" className="onb4-choice" onClick={() => pickCoach(true)}>
                <span className="onb4-choice-icon"><Icon name="compass" size={18} /></span>
                <span className="onb4-choice-label">Maintenant</span>
              </button>
              <button type="button" className="onb4-choice" onClick={() => pickCoach(false)}>
                <span className="onb4-choice-icon"><Icon name="clock" size={18} /></span>
                <span className="onb4-choice-label">Plus tard</span>
              </button>
            </div>
          </div>
        </main>
      )}

      {step === 3 && (
        <>
          <main className="onb4-main onb4-main-health">
            <div className="onb4-health">
              <span className="onb4-health-icon"><Icon name="heart" size={18} /></span>
              <h1 className="onb4-health-title">Vos données de santé</h1>
              <p className="onb4-health-copy">Autorisez EVOL à lire votre sommeil et votre activité</p>
              <p className="onb4-health-platforms">
                <span>Apple Santé</span><i aria-hidden="true" /><span>Health Connect</span>
              </p>
              <p className="onb4-health-next">La fenêtre d’autorisation d’iOS s’ouvrira ensuite.</p>
            </div>
          </main>
          <footer className="onb4-foot">
            <p className="onb4-health-status" role="status" aria-live="polite">{healthStatus}</p>
            <div className="onb4-health-actions">
              <button type="button" className="onb4-btn is-primary" onClick={activateHealth} disabled={healthBusy || !healthReady}>
                {healthBusy ? 'Connexion…' : "Autoriser l'app Santé"}
              </button>
              <button type="button" className="onb4-btn is-secondary" onClick={() => onFinish(wantsCoach === true ? 'explorer' : 'home', false)} disabled={healthBusy || !healthReady}>Plus tard</button>
            </div>
            <p className="onb4-health-note">Modifiable dans Profil.</p>
          </footer>
        </>
      )}
    </div>
  )
}

/* ============================================================
   2 · ACCUEIL
   ============================================================ */

const HM_QUOTES = [
  { text: 'Le corps se souvient de chaque petit pas.', author: 'Camille Renard' },
  { text: 'La régularité vaut mieux que l’intensité.', author: 'Sofiane Benali' },
  { text: 'Prendre soin de soi commence par un souffle.', author: 'Élodie Marchand' },
  { text: 'Une bonne nuit est la première des récupérations.', author: 'Thomas Lefèvre' },
  { text: 'On ne change pas tout. On change une habitude.', author: 'EVOL' },
  { text: 'Écoutez votre rythme, il connaît le chemin.', author: 'Camille Renard' },
  { text: 'Revenir n’est pas recommencer. C’est continuer.', author: 'Élodie Marchand' },
]

function dailyQuote() {
  const days = Math.floor(Date.now() / 86_400_000)
  return HM_QUOTES[((days % HM_QUOTES.length) + HM_QUOTES.length) % HM_QUOTES.length]
}

function localIsoDate() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

function Home({
  name, goal, metrics, mealAdded, coach, onCoach, onOpenMeal, onOpenDomain,
  sessionBooking, sessionCoach, onExplore, entries, onOpenEvolution,
}: {
  name: string
  goal: string
  metrics: Metric[]
  mealAdded: boolean
  coach: string | null
  onCoach: (id: string | null) => void
  onOpenMeal: () => void
  onOpenDomain: (key: HomeDomainKey) => void
  sessionBooking: CoacheeBooking | null
  sessionCoach: U3Coach | null
  onExplore: () => void
  entries: JournalEntry[]
  onOpenEvolution: () => void
}) {
  const scroll = useTabScroll('home')
  const hero = heroForGoal(goal, metrics, mealAdded)
  const quote = dailyQuote()
  const activeCoach = BALANCE_COACHES.find(item => item.id === coach) ?? null
  const coachMetrics = activeCoach
    ? new Set(activeCoach.pillars.flatMap(pillar =>
        pillar === 'movement' ? ['activity']
          : pillar === 'energy' ? ['sleep', 'stress']
            : pillar === 'nutrition' ? ['nutrition', 'weight']
              : pillar === 'sleep' ? ['sleep']
                : []))
    : null
  const signalCards = homeSignalCards(metrics, mealAdded)
  const visibleSignals = coachMetrics ? signalCards.filter(card => coachMetrics.has(card.id)) : signalCards
  const recentEntries = entries.slice(0, 3)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [unreadNotifications, setUnreadNotifications] = useState(true)
  const notifications = [
    { id: 'n1', title: 'Repas à valider', body: 'Le déjeuner n’est pas encore noté.', time: '08:12', icon: 'utensils' },
    { id: 'n2', title: 'Camille · message', body: 'Un mot sur votre séance de jeudi.', time: 'hier', icon: 'chat' },
    { id: 'n3', title: 'Séance confirmée', body: 'Jeudi 18:30 · Visio · 45 min', time: 'hier', icon: 'calendar' },
  ]
  const isToday = sessionBooking ? sessionBooking.date === localIsoDate() : false
  const openHero = () => {
    if (hero.kind === 'nutrition' && !mealAdded) {
      onOpenMeal()
      return
    }
    onOpenDomain(hero.kind === 'sleep' ? 'sleep' : hero.kind === 'calm' ? 'calm' : hero.kind === 'strength' ? 'strength' : hero.kind === 'nutrition' ? 'nutrition' : 'running')
  }
  const sessionAddress = sessionBooking?.address ?? (sessionCoach?.city ? `${sessionCoach.city} · Studio EVOL` : 'Studio EVOL')

  useEffect(() => {
    const el = scroll.ref.current
    if (!el) return
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    el.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' })
  }, [coach, scroll.ref])

  return (
    <div className="u3-screen u3-home hm-home">
      <span className="hm-halo" aria-hidden />
      <main ref={scroll.ref} onScroll={scroll.onScroll} className="u3-scroll u3-page hm-scroll">
        <header className="hm-head">
          <div className="hm-head-copy">
            <span className="hm-hello">Bonjour</span>
            <h1 className="hm-title">{name}</h1>
            <div className="hm-eva-line" aria-label={`EVA · ${mealAdded ? 'Sommeil à surveiller' : 'Repas à valider'}`}>
              <EvaOrb size={18} />
              <span>{mealAdded ? 'Sommeil à surveiller' : 'Repas à valider'}</span>
            </div>
          </div>
          <button
            type="button"
            className="hm-bell"
            onClick={() => { haptic('light'); setUnreadNotifications(false); setNotificationsOpen(true) }}
            aria-label={unreadNotifications ? 'Notifications, non lues' : 'Notifications'}
          >
            <Icon name="bell" size={17} />
            {unreadNotifications && <span className="hm-bell-dot" aria-hidden />}
          </button>
        </header>

        <section className="hm-quote-block" aria-label="Citation du jour">
          <span className="hm-eyebrow">CITATION DU JOUR</span>
          <figure className="hm-quote">
            <span className="hm-quote-mark" aria-hidden>“</span>
            <blockquote>{quote.text}</blockquote>
            <figcaption>— {quote.author}</figcaption>
          </figure>
        </section>

        <section
          className={'hm-priority is-' + hero.kind}
          aria-label={`Priorité du moment : ${hero.label}, ${hero.value} ${hero.unit}, ${hero.trend}`}
        >
          <span className="hm-eyebrow">PRIORITÉ DU MOMENT</span>
          <span className="hm-priority-label">{hero.label}</span>
          <div className="hm-priority-value">
            <strong>{hero.value}</strong>
            {hero.unit && <em>{hero.unit}</em>}
          </div>
          <div className="hm-priority-compare">
            <span className={'hm-trend is-' + hero.tone}>
              {hero.tone === 'up' ? '↗' : hero.tone === 'down' ? '↘' : '→'} {hero.trend}
            </span>
            <span className="hm-priority-period">{hero.tone === 'flat' ? 'aujourd’hui' : 'vs période précédente'}</span>
          </div>
          <button type="button" className="hm-primary" onClick={openHero}>
            {hero.action} <U3Arrow size={13} />
          </button>
        </section>

        <section className="hm-session-block" aria-label="Votre séance">
          <div className="hm-block-head">
            <span className="hm-eyebrow">{sessionBooking && !isToday ? 'PROCHAINE SÉANCE' : 'SÉANCE DU JOUR'}</span>
            {sessionBooking && <span className="hm-block-note">{isToday ? 'Aujourd’hui' : dateLabel(sessionBooking.date)}</span>}
          </div>
          {sessionBooking ? (
            <div className="hm-session">
              <div className="hm-session-row">
                <span className="hm-session-time">{sessionBooking.time}</span>
                <span className="hm-session-who">
                  {sessionCoach && <img src={sessionCoach.photo} alt="" />}
                  <span>
                    <strong>{sessionBooking.coachName}</strong>
                    <em>{MODALITY_LABEL[sessionBooking.modality]} · {sessionBooking.duration} min</em>
                  </span>
                </span>
              </div>
              {sessionBooking.modality === 'visio' ? (
                <a
                  className="hm-session-action"
                  href={`https://meet.jit.si/evol-${sessionBooking.id}`}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => haptic('light')}
                >
                  <Icon name="video" size={15} />
                  <span className="hm-session-action-label">Rejoindre la visio</span>
                  <U3Arrow size={12} />
                </a>
              ) : sessionBooking.modality === 'presentiel' ? (
                <a
                  className="hm-session-action"
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(sessionAddress)}`}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => haptic('light')}
                >
                  <Icon name="pin" size={15} />
                  <span className="hm-session-action-label">{sessionAddress}</span>
                  <U3Arrow size={12} />
                </a>
              ) : (
                <p className="hm-session-call">Votre coach vous appellera à l’heure prévue.</p>
              )}
            </div>
          ) : (
            <div className="hm-session is-empty">
              <div className="hm-session-row">
                <span className="hm-session-empty-icon"><Icon name="calendar" size={18} /></span>
                <span className="hm-session-who">
                  <span>
                    <strong>Aucune séance planifiée</strong>
                    <em>Choisissez un coach quand vous le souhaitez.</em>
                  </span>
                </span>
              </div>
              <button type="button" className="hm-session-action is-quiet" onClick={onExplore}>
                <Icon name="compass" size={15} />
                <span className="hm-session-action-label">Trouver un coach</span>
                <U3Arrow size={12} />
              </button>
            </div>
          )}
        </section>

        <section className="hm-metrics-block" aria-label="Vos signaux">
          <div className="hm-block-head">
            <span className="hm-eyebrow">VOS SIGNAUX</span>
            {activeCoach && <span className="hm-block-note">avec {activeCoach.name}</span>}
          </div>
          <div className="hm-metrics">
            {visibleSignals.map(card => (
              <button
                key={card.id}
                type="button"
                className="hm-metric"
                onClick={() => onOpenDomain(card.domain)}
                aria-label={`${card.label} : ${card.value}${card.unit ? ' ' + card.unit : ''}, ${card.trend}`}
              >
                <span className="hm-metric-top"><Icon name={card.icon} size={13} /><span>{card.label}</span></span>
                <span className="hm-metric-value">{card.value}{card.unit && <em>{card.unit}</em>}</span>
                <span className="hm-metric-trend">{card.trend}</span>
              </button>
            ))}
          </div>
        </section>

        <section className="hm-evolution-block" aria-label="Votre évolution récente">
          <div className="hm-block-head">
            <span className="hm-eyebrow">ÉVOLUTION</span>
            <button type="button" className="hm-evolution-link" onClick={onOpenEvolution}>
              Tout voir <U3Arrow size={10} />
            </button>
          </div>
          <div className="hm-evolution-list">
            {recentEntries.map(entry => (
              <button
                key={entry.id}
                type="button"
                className="hm-evolution-row"
                onClick={onOpenEvolution}
                aria-label={`${entry.domain ?? entry.kind} : ${entry.value ?? entry.title}`}
              >
                <span className="hm-evolution-date">{entry.date}<em>{entry.time}</em></span>
                <span className="hm-evolution-copy">
                  <strong>{entry.domain && entry.value ? `${entry.domain} · ${entry.value}` : entry.title}</strong>
                  <em>{entry.kind}{entry.source === 'eva-voice' ? ' · structuré par EVA' : ''}</em>
                </span>
                <U3Arrow size={11} />
              </button>
            ))}
            {recentEntries.length === 0 && (
              <p className="hm-evolution-empty">Votre première entrée apparaîtra ici.</p>
            )}
          </div>
        </section>

        <section className="hm-coaches-block" aria-label="Filtrer par coach">
          <div className="hm-block-head">
            <span className="hm-eyebrow">VOS COACHS</span>
            <span className="hm-block-note">Filtrer mes signaux</span>
          </div>
          <div className="hm-coaches">
            <button
              type="button"
              className={'hm-coach' + (coach === null ? ' is-on' : '')}
              onClick={() => onCoach(null)}
              aria-pressed={coach === null}
            >
              <span className="hm-coach-avatar is-all"><span><Icon name="grid" size={15} /></span></span>
              <em>Tout</em>
            </button>
            {BALANCE_COACHES.map(item => {
              const face = U3_COACHES.find(candidate => candidate.id === item.id)
              return (
                <button
                  key={item.id}
                  type="button"
                  className={'hm-coach' + (coach === item.id ? ' is-on' : '')}
                  onClick={() => onCoach(coach === item.id ? null : item.id)}
                  aria-label={`Filtrer avec ${item.name}`}
                  aria-pressed={coach === item.id}
                >
                  <span className="hm-coach-avatar">
                    {face?.photo ? <img src={face.photo} alt="" /> : <span>{item.name.slice(0, 1)}</span>}
                  </span>
                  <em>{item.name}</em>
                </button>
              )
            })}
          </div>
        </section>
      </main>

      {notificationsOpen && (
        <Sheet onClose={() => setNotificationsOpen(false)} label="Notifications">
          <SheetHead eyebrow="NOTIFICATIONS" title="Vos signaux." onClose={() => setNotificationsOpen(false)} />
          <p className="u3-sheet-sub">Ce qui a bougé depuis votre dernière visite.</p>
          <div className="hm-notif-list">
            {notifications.map((notification, index) => (
              <article key={notification.id} className={'hm-notif' + (index === 0 ? ' is-unread' : '')}>
                <span className="hm-notif-ico"><Icon name={notification.icon} size={14} /></span>
                <div className="hm-notif-copy">
                  <strong>{notification.title}</strong>
                  <p>{notification.body}</p>
                </div>
                <span className="hm-notif-time">{notification.time}</span>
              </article>
            ))}
          </div>
          <p className="u3-privacy"><Icon name="lock" size={11} /> Vos notifications restent privées.</p>
        </Sheet>
      )}
    </div>
  )
}

function TrendPill({ trend, tone }: { trend: string; tone: Tone }) {
  return (
    <span className={'v4-trend is-' + tone}>
      {tone === 'up' ? '↗ ' : tone === 'down' ? '↘ ' : ''}{trend}
    </span>
  )
}

function RingGauge({ value, unit = '/100', display }: { value: number; unit?: string; display?: string }) {
  const radius = 62
  const circumference = 2 * Math.PI * radius
  const progress = Math.max(0, Math.min(100, value))
  return (
    <div className="v4-ring" aria-label={`${display ?? value}${unit}`}>
      <svg viewBox="0 0 156 156" aria-hidden="true">
        <circle className="v4-ring-track" cx="78" cy="78" r={radius} />
        <circle
          className="v4-ring-value"
          cx="78"
          cy="78"
          r={radius}
          strokeDasharray={`${(progress / 100) * circumference} ${circumference}`}
        />
      </svg>
      <span><strong>{display ?? value}</strong><em>{unit}</em></span>
    </div>
  )
}

/* ============================================================
   2b · CARNET & PROFIL
   ============================================================ */

function Carnet({ entries, metrics, mealAdded, onAdd, onOpenCapture, onOpenMeal, onOpenDomain, onOpenCoach }: {
  entries: JournalEntry[]
  metrics: Metric[]
  mealAdded: boolean
  onAdd: (e: JournalEntry) => void
  onOpenCapture: () => void
  onOpenMeal: () => void
  onOpenDomain: (key: HomeDomainKey) => void
  onOpenCoach: (coach: U3Coach) => void
}) {
  const [view, setView] = useState<'jour' | 'semaine' | 'calendrier'>('jour')
  const [mood, setMood] = useState<number | null>(null)
  const [energy, setEnergy] = useState<number | null>(null)
  const [note, setNote] = useState('')
  const [reminder, setReminder] = useState(true)
  const [photosOpen, setPhotosOpen] = useState(false)
  const [voiceOpen, setVoiceOpen] = useState(false)
  const [photosUnlocked, setPhotosUnlocked] = useState(false)
  const [photosDeleted, setPhotosDeleted] = useState(false)
  const [day, setDay] = useState(9)
  const [evaDismissed, setEvaDismissed] = useState(false)
  const scroll = useTabScroll('carnet')
  const signals = homeSignalCards(metrics, mealAdded)
  const bySignal = (id: string) => signals.find(signal => signal.id === id)
  const domains = [
    { ...DOMAINS[0], key: 'running' as HomeDomainKey, summary: `${bySignal('activity')?.value ?? '42'} min d’activité` },
    { ...DOMAINS[1], key: 'nutrition' as HomeDomainKey, summary: `${bySignal('nutrition')?.value ?? '1 040'} kcal aujourd’hui` },
    { ...DOMAINS[2], key: 'sleep' as HomeDomainKey, summary: `${bySignal('sleep')?.value ?? '7 h 12'} de sommeil` },
    { ...DOMAINS[3], key: 'development' as HomeDomainKey, summary: '4 repères suivis' },
  ]
  const days = [
    { d: 'L', n: 8 }, { d: 'M', n: 9 }, { d: 'M', n: 10 }, { d: 'J', n: 11 },
    { d: 'V', n: 12 }, { d: 'S', n: 13 }, { d: 'D', n: 14 },
  ]
  const visible = day === 9 ? entries : []
  const canSave = mood !== null

  const save = () => {
    if (!canSave) return
    haptic('success')
    const time = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
    onAdd({
      id: `checkin-${Date.now()}`,
      date: 'Aujourd’hui',
      time,
      kind: 'Humeur',
      title: `Check-in · humeur ${mood}/5, énergie ${energy ?? 3}/5`,
      note: note.trim() || undefined,
    })
    setMood(null)
    setEnergy(null)
    setNote('')
  }

  return (
    <div className="u3-screen u3-carnet">
      <span className="u3-halo" aria-hidden />
      <main ref={scroll.ref} onScroll={scroll.onScroll} className="u3-scroll u3-page u3-carnet-scroll">
        <header className="u3-page-head">
          <div>
            <span className="u3-eyebrow">VOTRE HISTOIRE</span>
            <h1>Évolution.</h1>
          </div>
          <EvaPresence signal />
        </header>

        <div className="u3-privacy-line"><Icon name="lock" size={12} /> Privé par défaut · votre coach ne voit que ce que vous partagez</div>

        <section className="ev-overview" aria-label="Toutes vos métriques">
          <div className="u3-section-head u3-section-head-tight">
            <span className="u3-eyebrow">TOUTES VOS MÉTRIQUES</span>
            <span className="u3-journal-count">5 repères</span>
          </div>
          <div className="hm-metrics">
            {signals.map(signal => (
              <button
                key={signal.id}
                type="button"
                className="hm-metric"
                onClick={() => onOpenDomain(signal.domain)}
                aria-label={`${signal.label} : ${signal.value}${signal.unit ? ' ' + signal.unit : ''}, ${signal.trend}`}
              >
                <span className="hm-metric-top"><Icon name={signal.icon} size={13} /><span>{signal.label}</span></span>
                <span className="hm-metric-value">{signal.value}{signal.unit && <em>{signal.unit}</em>}</span>
                <span className="hm-metric-trend">{signal.trend}</span>
              </button>
            ))}
          </div>
        </section>

        {!evaDismissed && (
          <EvaCard
            className="ev-eva-card"
            title={mealAdded ? 'Sommeil à surveiller' : 'Repas à valider'}
            body={mealAdded ? 'La régularité du soir reste à consolider.' : 'Le déjeuner n’est pas encore noté.'}
            actions={[
              {
                label: mealAdded ? 'Voir mes repères' : 'Ajouter',
                primary: true,
                onClick: () => {
                  if (mealAdded) onOpenDomain('sleep')
                  else onOpenMeal()
                },
              },
              { label: 'Plus tard', onClick: () => setEvaDismissed(true) },
            ]}
            foot="Bien-être et habitudes uniquement. En cas de doute, un professionnel de santé."
          />
        )}

        <section className="ev-domains" aria-label="Le détail par domaine">
          <div className="u3-section-head u3-section-head-tight">
            <span className="u3-eyebrow">PAR DOMAINE</span>
            <span className="u3-journal-count">Votre lecture</span>
          </div>
          <div className="ev-domain-list">
            {domains.map(domain => (
              <button
                key={domain.id}
                type="button"
                className="ev-domain"
                onClick={() => onOpenDomain(domain.key)}
              >
                <span className="ev-domain-icon"><Icon name={domain.icon} size={15} /></span>
                <span className="ev-domain-copy">
                  <strong>{domain.label}</strong>
                  <em>{domain.desc}</em>
                </span>
                <span className="ev-domain-value">{domain.summary}</span>
                <Icon name="chevron-right" size={12} />
              </button>
            ))}
          </div>
        </section>

        <section className="ev-coaches" aria-label="Vos coachs">
          <div className="u3-section-head u3-section-head-tight">
            <span className="u3-eyebrow">VOS COACHS</span>
            <span className="u3-journal-count">Les personnes qui vous suivent</span>
          </div>
          <div className="ev-coach-row">
            {BALANCE_COACHES.map(item => {
              const face = U3_COACHES.find(candidate => candidate.id === item.id)
              if (!face) return null
              return (
                <button key={item.id} type="button" className="ev-coach" onClick={() => onOpenCoach(face)}>
                  <img src={face.photo} alt="" />
                  <strong>{item.name}</strong>
                  <em>{face.role}</em>
                </button>
              )
            })}
          </div>
        </section>

        <section className="ev-voice" aria-label="Note vocale structurée par EVA">
          <div className="ev-voice-head">
            <EvaOrb size={26} breathe={false} />
            <div>
              <span className="u3-eyebrow">NOTE VOCALE</span>
              <strong>Une phrase suffit.</strong>
            </div>
            <button type="button" className="u3-round-action" onClick={() => setVoiceOpen(true)} aria-label="Dicter une note vocale">
              <Icon name="mic" size={16} />
            </button>
          </div>
          <p>EVA structure la date, le domaine et la valeur. Vous validez ou corrigez d’un tap. Aucune retranscription brute ne s’affiche.</p>
          <span className="ev-voice-foot"><Icon name="lock" size={10} /> Entrée privée, ajoutée à votre évolution.</span>
        </section>

        <div className="u3-seg4 u3-seg4-small" role="tablist" aria-label="Vues de l’évolution">
          <button type="button" role="tab" aria-selected={view === 'jour'} className={view === 'jour' ? 'is-on' : ''} onClick={() => setView('jour')}>Jour</button>
          <button type="button" role="tab" aria-selected={view === 'semaine'} className={view === 'semaine' ? 'is-on' : ''} onClick={() => setView('semaine')}>Semaine</button>
          <button type="button" role="tab" aria-selected={view === 'calendrier'} className={view === 'calendrier' ? 'is-on' : ''} onClick={() => setView('calendrier')}>Calendrier</button>
        </div>

        {view === 'jour' && (
          <>
            <div className="u3-week-strip" aria-label="Cette semaine">
              {days.map(d => (
                <button key={d.n} type="button" className={'u3-week-day' + (day === d.n ? ' is-on' : '')} onClick={() => setDay(d.n)} aria-pressed={day === d.n}>
                  <em>{d.d}</em><strong>{d.n}</strong>
                  {d.n === 9 && <i />}
                </button>
              ))}
            </div>

            <section className="u3-checkin" aria-label="Check-in rapide">
              <span className="u3-eyebrow">CHECK-IN RAPIDE</span>
              <h2>Comment vous sentez-vous ?</h2>
              <div className="u3-feel-row" role="group" aria-label="Humeur de 1 à 5">
                {[1, 2, 3, 4, 5].map(v => (
                  <button key={v} type="button" className={'u3-feel' + (mood === v ? ' is-on' : '')} onClick={() => { setMood(v); haptic('select') }} aria-pressed={mood === v} aria-label={`Humeur ${v} sur 5`}>
                    <span>{['😞', '🙁', '😐', '🙂', '😄'][v - 1]}</span><em>{v}</em>
                  </button>
                ))}
              </div>
              <div className="u3-energy-row">
                <span>Énergie</span>
                <div>{[1, 2, 3, 4, 5].map(v => (
                  <button key={v} type="button" className={energy === v ? 'is-on' : ''} onClick={() => setEnergy(v)} aria-label={`Énergie ${v} sur 5`} aria-pressed={energy === v} />
                ))}</div>
              </div>
              <textarea value={note} onChange={e => setNote(e.target.value)} placeholder="Un mot sur votre journée (facultatif)" rows={2} />
              <button type="button" className="u3-btn u3-action-btn" onClick={save} disabled={!canSave}>Enregistrer mon ressenti</button>
            </section>

            <section className="u3-journal">
              <div className="u3-section-head u3-section-head-tight">
                <span className="u3-eyebrow">{day === 9 ? 'AUJOURD’HUI' : `LE ${day} JUIN`}</span>
                <span className="u3-journal-count">{visible.length} entrée{visible.length > 1 ? 's' : ''}</span>
              </div>
              {visible.length === 0 && (
                <div className="u3-empty">
                  <Icon name="leaf" size={18} />
                  <p>Rien de noté ce jour-là. Ce n’est pas un manque, juste une journée sans note.</p>
                </div>
              )}
              {visible.map(e => (
                <article className="u3-journal-entry" key={e.id}>
                  <span className="u3-journal-ico"><Icon name={e.kind === 'Repas' ? 'utensils' : e.kind === 'Séance' ? 'dumbbell' : e.kind === 'Transformation' ? 'camera' : e.kind === 'Habitude' ? 'check' : e.kind === 'Note' ? 'mic' : 'sun'} size={15} /></span>
                  <div>
                    <span className="u3-journal-meta">{e.time} · {e.kind}</span>
                    <strong>{e.domain && e.value ? `${e.domain} · ${e.value}` : e.title}</strong>
                    {e.note && <em>{e.note}</em>}
                    {e.source === 'eva-voice' && <span className="u3-journal-eva">Structuré par EVA</span>}
                  </div>
                  {e.photo && <img src={e.photo} alt="" />}
                </article>
              ))}
            </section>
          </>
        )}

        {view === 'semaine' && (
          <>
            <section className="u3-week-recap">
              <span className="u3-eyebrow">RÉCAP DE LA SEMAINE</span>
              <div className="u3-week-recap-grid">
                <div><strong>4</strong><em>check-ins</em></div>
                <div><strong>3,8</strong><em>humeur / 5</em></div>
                <div><strong>5 / 7</strong><em>jours notés</em></div>
              </div>
              <p>Une semaine régulière, sans pic. Le sommeil et le calme se répondent encore.</p>
            </section>

            <div className="u3-week-list">
              {days.map(d => (
                <button type="button" className="u3-week-row" key={d.n} onClick={() => { setDay(d.n); setView('jour') }}>
                  <span className="u3-week-row-day">{d.d} {d.n}</span>
                  <span className="u3-week-row-bar"><i style={{ width: `${d.n === 9 ? 82 : d.n < 11 ? 60 : 42}%` }} /></span>
                  <span className="u3-week-row-mood">{d.n === 9 ? '🙂' : d.n < 11 ? '😐' : '·'}</span>
                </button>
              ))}
            </div>

            <div className="u3-association">
              <span className="u3-association-ico"><Icon name="lock" size={15} /></span>
              <div>
                <strong>Associations dans 18 jours</strong>
                <p>Il faut environ 30 jours de notes pour relier un ressenti à son contexte. Les liens seront présentés comme des associations, pas des causes.</p>
              </div>
            </div>
          </>
        )}

        {view === 'calendrier' && (
          <>
            <div className="u3-calendar">
              <div className="u3-calendar-head"><strong>Juin 2026</strong><span>30 jours</span></div>
              <div className="u3-calendar-grid">
                {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((d, i) => <span className="u3-calendar-dow" key={`${d}${i}`}>{d}</span>)}
                {Array.from({ length: 30 }, (_, i) => i + 1).map(n => (
                  <button key={n} type="button" className={'u3-calendar-day' + (n === day ? ' is-on' : '')} onClick={() => setDay(n)}>
                    {n}{n === 9 && <i />}
                  </button>
                ))}
              </div>
            </div>
            <p className="u3-soft-note">Un jour sans note reste un jour normal. Aucun échec n’est affiché ici.</p>
          </>
        )}

        <section className="u3-transform" aria-label="Photos avant après">
          <div className="u3-section-head u3-section-head-tight">
            <span className="u3-eyebrow">MA TRANSFORMATION</span>
            <span className="u3-privacy-line"><Icon name="lock" size={11} /> Privé</span>
          </div>
          {photosDeleted ? (
            <div className="u3-transform-locked">
              <span><Icon name="trash" size={18} /></span>
              <div><strong>Photos supprimées.</strong><p>Elles ne sont plus affichées. Vous pouvez recommencer quand vous voulez.</p></div>
            </div>
          ) : photosUnlocked ? (
            <div className="u3-transform-pair">
              <figure><div className="u3-body-photo is-before" aria-label="Silhouette de votre photo avant" /><figcaption>9 juin</figcaption></figure>
              <figure><div className="u3-body-photo is-after" aria-label="Silhouette de votre photo après" /><figcaption>Aujourd’hui</figcaption></figure>
            </div>
          ) : (
            <div className="u3-transform-locked">
              <span><Icon name="lock" size={18} /></span>
              <div><strong>Vos photos restent privées.</strong><p>Elles n’apparaissent qu’après votre accord, et aucun coach ne les voit sans votre choix.</p></div>
            </div>
          )}
          {!photosDeleted && <p>Vos photos restent dans votre évolution. Aucun coach ne les voit sans votre choix explicite.</p>}
          <button type="button" className="u3-btn is-secondary" onClick={() => { if (photosDeleted) setPhotosDeleted(false); setPhotosOpen(true) }}>
            {photosDeleted ? 'Importer de nouvelles photos' : photosUnlocked ? 'Comparer mes photos' : 'Importer mes photos'} <U3Arrow />
          </button>
        </section>

        {voiceOpen && (
          <VoiceNoteSheet
            onClose={() => setVoiceOpen(false)}
            onAdd={entry => {
              const time = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
              onAdd({
                id: `voice-${Date.now()}`,
                date: 'Aujourd’hui',
                time,
                kind: 'Note',
                domain: entry.domain,
                value: entry.value,
                title: `${entry.domain} · ${entry.value}`,
                note: 'Entrée structurée depuis une note vocale.',
                source: 'eva-voice',
              })
              setVoiceOpen(false)
            }}
          />
        )}

        {photosOpen && (
          <TransformationSheet
            initialStage={photosUnlocked ? 'compare' : 'consent'}
            onUnlock={() => setPhotosUnlocked(true)}
            onDelete={() => { setPhotosDeleted(true); setPhotosUnlocked(false); setPhotosOpen(false); haptic('success') }}
            onClose={() => setPhotosOpen(false)}
          />
        )}

        <button type="button" className="u3-reminder-row" onClick={() => setReminder(v => !v)} aria-pressed={reminder}>
          <span className="u3-reminder-ico"><Icon name="bell" size={15} /></span>
          <span><strong>Rappel du soir</strong><em>20:30 · un mot, une photo, ou rien.</em></span>
          <span className={'u3-switch' + (reminder ? ' is-on' : '')}><i /></span>
        </button>

        <button type="button" className="u3-quiet-link" onClick={onOpenCapture}>
          <Icon name="camera" size={14} /> Ajouter une photo à mon évolution
        </button>
      </main>
    </div>
  )
}

function MessagesScreen({ booking, coach, sent, onSend, onExplore }: {
  booking: CoacheeBooking | null
  coach: U3Coach | null
  sent: { id: string; text: string; time: string }[]
  onSend: (text: string) => void
  onExplore: () => void
}) {
  const scroll = useTabScroll('messages')
  const [draft, setDraft] = useState('')
  const start = () => {
    const text = draft.trim()
    if (!text) return
    haptic('light')
    onSend(text)
    setDraft('')
  }

  return (
    <div className="u3-screen u3-messages">
      <span className="u3-halo" aria-hidden />
      <main ref={scroll.ref} onScroll={scroll.onScroll} className="u3-scroll u3-page u3-carnet-scroll">
        <header className="u3-page-head">
          <div>
            <span className="u3-eyebrow">VOS ÉCHANGES</span>
            <h1>Messages.</h1>
          </div>
        </header>

        {booking && coach ? (
          <>
            <section className="u3-msg-head">
              <img src={coach.photo} alt="" />
              <span><strong>{coach.name}</strong><em>Votre coach · {dateLabel(booking.date)} à {booking.time}</em></span>
              <span className="u3-status-dot is-on" aria-label="En ligne" />
            </section>

            <section className="u3-msg-thread" aria-label={`Conversation avec ${coach.name}`}>
              <div className="u3-msg-bubble is-coach">
                <p>Bonjour, votre séance est bien confirmée. À très vite pour avancer ensemble.</p>
                <em>{booking.time} · {firstName(coach.name)}</em>
              </div>
              {sent.map(m => (
                <div className="u3-msg-bubble is-me" key={m.id}>
                  <p>{m.text}</p>
                  <em>{m.time} · Vous</em>
                </div>
              ))}
            </section>

            <form className="u3-msg-form" onSubmit={e => { e.preventDefault(); start() }}>
              <input
                value={draft}
                onChange={e => setDraft(e.target.value)}
                placeholder="Écrire un message…"
                aria-label="Votre message"
              />
              <button type="submit" className="u3-icon-btn" disabled={!draft.trim()} aria-label="Envoyer le message">
                <Icon name="send" size={16} />
              </button>
            </form>
            <p className="u3-soft-note">Vos messages restent privés. Vous pouvez écrire avant ou après la séance.</p>
          </>
        ) : (
          <section className="u3-empty u3-msg-empty">
            <span className="u3-msg-empty-ico"><Icon name="chat" size={22} /></span>
            <strong>Aucun message pour le moment.</strong>
            <p>Dès qu’une conversation commence avec un coach, elle apparaît ici. L’onglet reste à portée de main.</p>
            <button type="button" className="u3-btn is-secondary" onClick={onExplore}>Explorer les coachs <U3Arrow /></button>
          </section>
        )}
      </main>
    </div>
  )
}

function Profile({
  name, goal, domains, health, onName, onGoal, onToggleDomain, onToggleHealth, onExit, onOpenSettings,
}: {
  name: string
  goal: string
  domains: V3Domain[]
  health: boolean
  onName: (v: string) => void
  onGoal: (v: string) => void
  onToggleDomain: (d: V3Domain) => void
  onToggleHealth: () => void
  onExit: () => void
  onOpenSettings: () => void
}) {
  const [editing, setEditing] = useState(false)
  const [notif, setNotif] = useState(true)
  const [units, setUnits] = useState<'Métrique' | 'Impérial'>('Métrique')
  const [language, setLanguage] = useState<'Français' | 'English'>('Français')
  const [watch, setWatch] = useState(true)
  const scroll = useTabScroll('profile')

  return (
    <div className="u3-screen u3-profile">
      <span className="u3-halo" aria-hidden />
      <main ref={scroll.ref} onScroll={scroll.onScroll} className="u3-scroll u3-page u3-carnet-scroll">
        <header className="u3-page-head">
          <div>
            <span className="u3-eyebrow">VOTRE ESPACE</span>
            <h1>Profil.</h1>
          </div>
          <div className="u3-head-actions">
            <EvaPresence />
            <button type="button" className="u3-round-action" onClick={() => setEditing(v => !v)} aria-label={editing ? 'Terminer la modification' : 'Modifier mon profil'}>
              <Icon name={editing ? 'check' : 'edit'} size={18} />
            </button>
          </div>
        </header>

        <section className="u3-profile-card">
          <img className="u3-profile-photo" src="https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=300&q=80&auto=format&fit=crop" alt="Votre photo de profil" />
          {editing ? (
            <div className="u3-profile-edit">
              <label>Prénom<input value={name} onChange={e => onName(e.target.value)} /></label>
            </div>
          ) : (
            <div className="u3-profile-id">
              <h2>{name}</h2>
              <p>{goal || 'Votre objectif principal'}</p>
              <span>Modifiable en un tap</span>
            </div>
          )}
        </section>

        <section className="v4-profile-goal">
          <div className="u3-section-head u3-section-head-tight">
            <span className="u3-eyebrow">OBJECTIF PRINCIPAL</span>
            <span className="u3-journal-count">L’accueil s’adapte</span>
          </div>
          <label className="v4-goal-select">
            <select value={goal} onChange={e => onGoal(e.target.value)} aria-label="Changer mon objectif principal">
              <option value="">Choisir un objectif</option>
              {GOALS.map(item => <option key={item.title} value={item.title}>{item.title}</option>)}
            </select>
            <Icon name="chevron-right" size={15} />
          </label>
          <p className="v4-goal-hint">
            {goal
              ? `Votre chiffre héros sera ${GOAL_HERO_FOLLOW[goalKind(goal)]}. Le reste de l’accueil se réorganise automatiquement.`
              : 'Choisissez un objectif pour définir le chiffre mis en avant sur votre accueil.'}
          </p>
        </section>

        <section className="u3-profile-domains">
          <div className="u3-section-head u3-section-head-tight">
            <span className="u3-eyebrow">DOMAINES SUIVIS</span>
            {editing && <span className="u3-journal-count">Touchez pour changer</span>}
          </div>
          <div className="u3-chip-row">
            {DOMAINS.map(d => (
              <button
                key={d.id}
                type="button"
                className={'u3-chip' + (domains.includes(d.id) ? ' is-on' : '')}
                onClick={() => editing && onToggleDomain(d.id)}
                aria-pressed={domains.includes(d.id)}
                disabled={!editing}
              >
                <Icon name={d.icon} size={12} /> {d.label}
              </button>
            ))}
          </div>
        </section>

        <section className="u3-settings-card">
          <span className="u3-eyebrow">RÉGLAGES</span>
          <button type="button" className="u3-setting-row" onClick={() => setNotif(v => !v)} aria-pressed={notif}>
            <span><Icon name="bell" size={15} /> Notifications</span>
            <span className={'u3-switch' + (notif ? ' is-on' : '')}><i /></span>
          </button>
          <button type="button" className="u3-setting-row" onClick={() => setUnits(units === 'Métrique' ? 'Impérial' : 'Métrique')}>
            <span><Icon name="scale" size={15} /> Unités</span><em>{units}</em>
          </button>
          <button type="button" className="u3-setting-row" onClick={() => setLanguage(language === 'Français' ? 'English' : 'Français')}>
            <span><Icon name="grid" size={15} /> Langue</span><em>{language}</em>
          </button>
                    <button type="button" className="u3-setting-row" onClick={onOpenSettings}>
            <span><Icon name="lock" size={15} /> Confidentialité et partages</span>
            <em>Privé <Icon name="chevron-right" size={11} /></em>
          </button>
          <button type="button" className="u3-setting-row" onClick={onToggleHealth} aria-pressed={health}>
            <span><Icon name="heart" size={15} /> Données santé</span>
            <em>{health ? 'Connectées' : 'Non connectées'}</em>
          </button>
          <button type="button" className="u3-setting-row" onClick={() => setNotif(true)}>
            <span><Icon name="award" size={15} /> Abonnement</span><em>Essentiel · actif</em>
          </button>
        </section>

        <section className="u3-watch-card">
          <div className="u3-watch-head">
            <span className="u3-watch-ico"><Icon name="activity" size={18} /></span>
            <div><strong>Montre connectée</strong><em>{watch ? 'Apple Watch · connectée' : 'Aucun appareil connecté'}</em></div>
            <span className={'u3-status-dot' + (watch ? ' is-on' : '')} />
          </div>
          {watch && <p className="u3-watch-banner">3 types de données remontent automatiquement : sommeil, pas et fréquence cardiaque.</p>}
          <button type="button" className="u3-btn is-secondary" onClick={() => setWatch(v => !v)}>
            {watch ? 'Déconnecter ma montre' : 'Connecter une montre'}
          </button>
        </section>

        <div className="u3-profile-links">
          <button type="button" className="u3-quiet-link" onClick={onExit}>Revenir à l’entrée</button>
        </div>
      </main>
    </div>
  )
}

type VoiceDraft = { domain: string; value: string }

const VOICE_DOMAINS = ['Sommeil', 'Nutrition', 'Mouvement', 'Humeur'] as const

const VOICE_VALUES: Record<string, string[]> = {
  Sommeil: ['7 h', '7 h 30', '8 h'],
  Nutrition: ['Repas léger', 'Repas équilibré', 'Repas complet'],
  Mouvement: ['20 min de marche', '30 min de marche', 'Séance douce'],
  Humeur: ['Calme', 'Énergique', 'Fatigué'],
}

function VoiceNoteSheet({ onClose, onAdd }: { onClose: () => void; onAdd: (entry: VoiceDraft) => void }) {
  const [phase, setPhase] = useState<'idle' | 'recording' | 'structuring' | 'ready' | 'correcting'>('idle')
  const [draft, setDraft] = useState<VoiceDraft>({ domain: 'Sommeil', value: '7 h 30' })

  useEffect(() => {
    if (phase !== 'recording') return
    const t = setTimeout(() => setPhase('structuring'), 1600)
    return () => clearTimeout(t)
  }, [phase])

  useEffect(() => {
    if (phase !== 'structuring') return
    const t = setTimeout(() => { setPhase('ready'); haptic('success') }, 1100)
    return () => clearTimeout(t)
  }, [phase])

  const commit = () => {
    haptic('success')
    onAdd(draft)
  }

  return (
    <Sheet onClose={onClose} label="Note vocale structurée">
      <SheetHead eyebrow="NOTE VOCALE" title="Une note, une entrée." onClose={onClose} />
      <div className="u3-voice-intro">
        <EvaOrb size={30} breathe={phase === 'structuring'} />
        <p>EVA écoute, structure et range. La date, le domaine et la valeur sont prêts à être validés — jamais de retranscription brute.</p>
      </div>

      {phase === 'idle' && (
        <div className="u3-voice-idle">
          <button type="button" className="u3-voice-mic" onClick={() => { haptic('light'); setPhase('recording') }} aria-label="Démarrer l’enregistrement">
            <Icon name="mic" size={26} />
          </button>
          <strong>Touchez pour dicter</strong>
          <em>Une note de 20 secondes suffit.</em>
        </div>
      )}

      {phase === 'recording' && (
        <div className="u3-voice-idle">
          <span className="u3-voice-wave" aria-hidden><i /><i /><i /><i /><i /></span>
          <strong>Enregistrement…</strong>
          <em>Parlez naturellement, EVA structure ensuite.</em>
          <button type="button" className="u3-btn u3-sheet-btn" onClick={() => setPhase('structuring')}>Arrêter la note</button>
        </div>
      )}

      {phase === 'structuring' && (
        <div className="u3-voice-idle">
          <span className="u3-voice-spinner" aria-hidden />
          <strong>EVA structure la note…</strong>
          <em>La retranscription reste masquée.</em>
        </div>
      )}

      {phase === 'ready' && (
        <div className="u3-voice-draft">
          <span className="u3-eyebrow">ENTRÉE STRUCTURÉE</span>
          <div className="u3-voice-fields">
            <span><em>Date</em><strong>Aujourd’hui</strong></span>
            <span><em>Domaine</em><strong>{draft.domain}</strong></span>
            <span><em>Valeur</em><strong>{draft.value}</strong></span>
          </div>
          <div className="u3-voice-actions">
            <button type="button" className="u3-btn" onClick={commit}>Valider <U3Check size={13} /></button>
            <button type="button" className="u3-btn is-secondary" onClick={() => setPhase('correcting')}>Corriger</button>
          </div>
        </div>
      )}

      {phase === 'correcting' && (
        <div className="u3-voice-correct">
          <span className="u3-eyebrow">CORRIGER EN UN TAP</span>
          <span className="u3-voice-correct-label">Domaine</span>
          <div className="u3-voice-chips">
            {VOICE_DOMAINS.map(domain => (
              <button
                key={domain}
                type="button"
                className={'u3-voice-chip' + (draft.domain === domain ? ' is-on' : '')}
                onClick={() => setDraft({ domain, value: VOICE_VALUES[domain][0] })}
                aria-pressed={draft.domain === domain}
              >
                {domain}
              </button>
            ))}
          </div>
          <span className="u3-voice-correct-label">Valeur</span>
          <div className="u3-voice-chips">
            {(VOICE_VALUES[draft.domain] ?? []).map(value => (
              <button
                key={value}
                type="button"
                className={'u3-voice-chip' + (draft.value === value ? ' is-on' : '')}
                onClick={() => setDraft(current => ({ ...current, value }))}
                aria-pressed={draft.value === value}
              >
                {value}
              </button>
            ))}
          </div>
          <button type="button" className="u3-btn" onClick={() => setPhase('ready')}>Relire l’entrée</button>
          <button type="button" className="u3-quiet-link" onClick={commit}>Valider cette entrée</button>
        </div>
      )}

      <p className="u3-privacy"><Icon name="lock" size={11} /> Votre note reste dans votre évolution privée. Aucun coach ne la voit sans votre choix.</p>
    </Sheet>
  )
}

function TransformationSheet({ onClose, onUnlock, onDelete, initialStage = 'consent' }: {
  onClose: () => void
  onUnlock: () => void
  onDelete: () => void
  initialStage?: 'consent' | 'compare' | 'card'
}) {
  const [stage, setStage] = useState<'consent' | 'compare' | 'card'>(initialStage)
  const [consent, setConsent] = useState(false)
  const [split, setSplit] = useState(52)
  const [hideMetrics, setHideMetrics] = useState(true)
  const [step, setStep] = useState<string | null>(null)
  const [format, setFormat] = useState<'9:16' | '4:5' | '1:1'>('9:16')
  const [background, setBackground] = useState<'graphite' | 'sable' | 'sauge' | 'signature'>('graphite')
  const [shared, setShared] = useState(false)

  const share = async () => {
    haptic('success')
    const text = `${step ?? 'Ma progression'} · ${hideMetrics ? 'métriques masquées' : '72,4 kg · 78 cm'}`
    try {
      if (navigator.share) await navigator.share({ title: 'Ma transformation · EVOL', text })
      else setShared(true)
    } catch {
      setShared(true)
    }
  }

  const shareNoPhoto = async () => {
    haptic('success')
    const text = `${step ?? 'Ma progression'} · une réussite à célébrer`
    try {
      if (navigator.share) await navigator.share({ title: 'Ma réussite · EVOL', text })
      else setShared(true)
    } catch {
      setShared(true)
    }
  }

  if (stage === 'consent') {
    return (
      <Sheet onClose={onClose} label="Photos privées">
        <SheetHead eyebrow="PHOTOS PRIVÉES" title="Votre transformation, à vous." onClose={onClose} />
        <p className="u3-sheet-sub">
          Vos photos restent dans votre carnet. Elles ne sont jamais visibles par un coach, et aucun partage ne part sans votre choix.
        </p>
        <label className="u3-consent-row">
          <input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} />
          <span><strong>J’accepte d’importer mes photos.</strong><em>Je peux les supprimer ou les exporter à tout moment.</em></span>
        </label>
        <button type="button" className="u3-btn u3-sheet-btn" disabled={!consent} onClick={() => { onUnlock(); setStage('compare') }}>
          Ouvrir ma comparaison <U3Arrow />
        </button>
        <button type="button" className="u3-quiet-link" onClick={onClose}>Pas maintenant</button>
      </Sheet>
    )
  }

  if (stage === 'card') {
    return (
      <Sheet onClose={onClose} label="Carte de progression">
        <SheetHead eyebrow="CARTE DE PROGRESSION" title="Votre réussite, en un visuel." onClose={onClose} />
        <p className="u3-sheet-sub">Rien n’est publié. Vous choisissez le format, le fond et ce qui reste visible.</p>

        <div className={'u3-sharecard is-' + format + ' is-' + background}>
          <div className="u3-sharecard-art" aria-hidden="true">
            <svg viewBox="0 0 120 170">
              <path d="M14,142 C26,110 8,84 34,64 C58,46 74,76 92,58 C104,46 98,24 112,18" />
              <circle cx="14" cy="142" r="3.5" />
            </svg>
            <em>VOTRE TRACÉ</em>
          </div>
          <span className="u3-sharecard-logo">EVOL</span>
          <div className="u3-sharecard-copy">
            <strong>{step ?? 'Ma progression'}</strong>
            <em>{hideMetrics ? 'Métriques masquées' : '72,4 kg · 78 cm'}</em>
          </div>
          <small>© EVOL · photo privée</small>
        </div>

        <div className="u3-card-controls">
          <span className="u3-capture-step">Format</span>
          <div className="u3-chip-row">
            {(['9:16', '4:5', '1:1'] as const).map(f => (
              <button key={f} type="button" className={'u3-chip' + (format === f ? ' is-on' : '')} onClick={() => setFormat(f)}>{f}</button>
            ))}
          </div>
          <span className="u3-capture-step">Fond</span>
          <div className="u3-swatch-row">
            {(['graphite', 'sable', 'sauge', 'signature'] as const).map(b => (
              <button key={b} type="button" className={'u3-swatch is-' + b + (background === b ? ' is-on' : '')} onClick={() => setBackground(b)} aria-label={`Fond ${b}`} />
            ))}
          </div>
          <button type="button" className="u3-setting-row" onClick={() => setHideMetrics(v => !v)} aria-pressed={hideMetrics}>
            <span><Icon name="eye" size={14} /> Masquer poids et mesures</span>
            <span className={'u3-switch' + (hideMetrics ? ' is-on' : '')}><i /></span>
          </button>
        </div>

        <button type="button" className="u3-btn u3-sheet-btn" onClick={share}>
          <Icon name="share" size={17} /> Partager via…
        </button>
        {shared && <p className="u3-share-empty">La feuille de partage s’ouvre sur mobile. Rien n’a été publié.</p>}
        <button type="button" className="u3-quiet-link" onClick={() => setStage('compare')}>Revoir la comparaison</button>
      </Sheet>
    )
  }

  return (
    <Sheet onClose={onClose} label="Comparaison privée">
      <SheetHead eyebrow="COMPARAISON PRIVÉE" title="Avant / après." onClose={onClose} />
      <div className="u3-compare">
        <div className="u3-compare-art is-before"><span className="u3-compare-silhouette is-before" /></div>
        <span className="u3-compare-after" style={{ clipPath: `inset(0 0 0 ${split}%)` }}>
          <div className="u3-compare-art is-after"><span className="u3-compare-silhouette is-after" /></div>
        </span>
        <span className="u3-compare-label is-before">9 juin</span>
        <span className="u3-compare-label is-after">Aujourd’hui</span>
      </div>
      <input
        className="u3-compare-range"
        type="range"
        min={8}
        max={92}
        value={split}
        onChange={e => setSplit(Number(e.target.value))}
        aria-label="Comparer avant et après"
      />
      <div className="u3-compare-meta">
        <span><Icon name="calendar" size={12} /> 4 semaines</span>
        <span>{hideMetrics ? <><Icon name="eye" size={12} /> Poids et mesures masqués</> : <>72,4 kg · 78 cm</>}</span>
      </div>
      <button type="button" className="u3-setting-row" onClick={() => setHideMetrics(v => !v)} aria-pressed={hideMetrics}>
        <span><Icon name="eye" size={14} /> Masquer poids et mesures</span>
        <span className={'u3-switch' + (hideMetrics ? ' is-on' : '')}><i /></span>
      </button>

      <span className="u3-capture-step">Choisir l’étape à célébrer</span>
      <div className="u3-chip-row">
        {['4 semaines', 'Premier 5 km', 'Routine tenue'].map(s => (
          <button key={s} type="button" className={'u3-chip' + (step === s ? ' is-on' : '')} onClick={() => { setStep(s); haptic('select') }}>{s}</button>
        ))}
      </div>
      <button type="button" className="u3-btn u3-sheet-btn" disabled={!step} onClick={() => setStage('card')}>
        Créer ma carte <U3Arrow />
      </button>
      <button type="button" className="u3-quiet-link" onClick={shareNoPhoto}>
        Partager une réussite sans photo
      </button>
      <div className="u3-photo-actions">
        <button type="button" className="u3-quiet-link is-danger" onClick={onDelete}>
          <Icon name="trash" size={14} /> Supprimer mes photos
        </button>
      </div>
      {shared && <p className="u3-share-empty">Votre réussite peut se partager sans photo, sans poids et sans mesure corporelle.</p>}
      <p className="u3-privacy"><Icon name="lock" size={11} /> Aucun poids, aucune localisation et aucune calorie n’apparaît par défaut.</p>
    </Sheet>
  )
}

function BalanceSheet({ pillar, onClose, onAction }: {
  pillar: BalancePillar
  onClose: () => void
  onAction: () => void
}) {
  return (
    <Sheet onClose={onClose} label={`Détail ${pillar.label}`}>
      <SheetHead eyebrow="DÉTAIL DU PILIER" title={pillar.label} onClose={onClose} />
      <div className="u3-balance-detail">
        <span className="u3-balance-detail-value" style={{ color: pillar.tint }}>{pillar.value}<em>/100</em></span>
        <span className={'u3-trend is-' + (pillar.delta >= 0 ? 'up' : 'down')}>
          {pillar.delta >= 0 ? '↗' : '↘'} {pillar.delta > 0 ? '+' : ''}{pillar.delta} pts
        </span>
      </div>
      <p className="u3-source"><Icon name="calendar" size={12} /> 7 derniers jours · 9 → 15 juin</p>
      <div className="u3-factor-list">
        {pillar.factors.map(f => (
          <div key={f}><span><Icon name="check" size={12} /></span>{f}</div>
        ))}
      </div>
      <p className="u3-sheet-sub">Un seul facteur suffit pour faire bouger la ligne cette semaine. Vous choisissez celui qui vous parle.</p>
      <button type="button" className="u3-btn u3-sheet-btn" onClick={onAction}>
        {pillar.action} <U3Arrow />
      </button>
    </Sheet>
  )
}

function CaptureSheet({ photo, onClose, onChoosePhoto, onFinish }: {
  photo: string | null
  onClose: () => void
  onChoosePhoto: () => void
  onFinish: (kind: JournalEntry['kind'], title?: string, note?: string) => void
}) {
  const [mode, setMode] = useState<'menu' | 'session' | 'mood' | 'habit'>('menu')
  const [sessionType, setSessionType] = useState<string | null>(null)
  const [duration, setDuration] = useState<number | null>(null)

  if (photo) {
    return (
      <Sheet onClose={onClose} label="Photo ajoutée">
        <SheetHead eyebrow="PHOTO AJOUTÉE" title="C’est quoi, cette photo ?" onClose={onClose} />
        <div className="u3-capture-preview"><img src={photo} alt="Photo que vous venez de prendre" /></div>
        <div className="u3-capture-choices">
          <button type="button" className="u3-capture-choice is-primary" onClick={() => onFinish('Repas', 'Repas ajouté · photo analysée', 'Estimation modifiable dans votre évolution.')}>
            <span><Icon name="utensils" size={19} /></span>
            <strong>Un repas</strong>
            <em>L’estimation reste modifiable.</em>
          </button>
          <button type="button" className="u3-capture-choice" onClick={() => onFinish('Transformation', 'Photo de transformation', 'Visible seulement par vous.')}>
            <span><Icon name="camera" size={19} /></span>
            <strong>Une transformation</strong>
            <em>Privée, pour vous ou un partage choisi.</em>
          </button>
        </div>
        <button type="button" className="u3-quiet-link" onClick={onChoosePhoto}>Changer de photo</button>
      </Sheet>
    )
  }

  return (
    <Sheet onClose={onClose} label="Nouvel ajout">
      <SheetHead eyebrow="NOUVEL AJOUT" title={mode === 'menu' ? 'Que voulez-vous ajouter ?' : mode === 'session' ? 'Votre séance' : mode === 'mood' ? 'Votre humeur' : 'Une habitude'} onClose={onClose} />
      {mode !== 'menu' && <button type="button" className="u3-sheet-back" onClick={() => setMode('menu')}><Icon name="chevron-left" size={15} /> Retour</button>}

      {mode === 'menu' && (
        <>
          <p className="u3-sheet-sub">La photo part vers un repas ou une transformation. Le reste se note en quelques taps.</p>
          <button type="button" className="u3-btn u3-sheet-btn" onClick={onChoosePhoto}>
            <Icon name="camera" size={18} /> Prendre une photo
          </button>
          <div className="u3-capture-menu">
            <button type="button" onClick={() => setMode('session')}><Icon name="dumbbell" size={17} /><span><strong>Séance</strong><em>Type, durée, ressenti</em></span><U3Arrow size={13} /></button>
            <button type="button" onClick={() => setMode('mood')}><Icon name="sun" size={17} /><span><strong>Humeur</strong><em>Un tap, sans texte</em></span><U3Arrow size={13} /></button>
            <button type="button" onClick={() => setMode('habit')}><Icon name="check" size={17} /><span><strong>Habitude</strong><em>Ce que vous avez fait</em></span><U3Arrow size={13} /></button>
          </div>
        </>
      )}

      {mode === 'session' && (
        <div className="u3-capture-flow">
          <span className="u3-capture-step">1 · Type</span>
          <div className="u3-chip-row">
            {['Renfo', 'Cardio', 'Mobilité'].map(t => (
              <button key={t} type="button" className={'u3-chip' + (sessionType === t ? ' is-on' : '')} onClick={() => { setSessionType(t); haptic('select') }}>{t}</button>
            ))}
          </div>
          <span className="u3-capture-step">2 · Durée</span>
          <div className="u3-chip-row">
            {[20, 30, 45].map(d => (
              <button key={d} type="button" className={'u3-chip' + (duration === d ? ' is-on' : '')} onClick={() => { setDuration(d); haptic('select') }}>{d} min</button>
            ))}
          </div>
          <span className="u3-capture-step">3 · Ressenti</span>
          <div className="u3-feel-row u3-feel-row-small">
            {[1, 2, 3, 4, 5].map(v => (
              <button
                key={v}
                type="button"
                className="u3-feel"
                disabled={!sessionType || !duration}
                onClick={() => onFinish('Séance', `Séance · ${sessionType}, ${duration} min`, `Ressenti ${v}/5`)}
              ><span>{['😞', '🙁', '😐', '🙂', '😄'][v - 1]}</span><em>{v}</em></button>
            ))}
          </div>
        </div>
      )}

      {mode === 'mood' && (
        <div className="u3-capture-flow">
          <p className="u3-sheet-sub">Un tap suffit. Aucun texte obligatoire.</p>
          <div className="u3-feel-row">
            {[1, 2, 3, 4, 5].map(v => (
              <button key={v} type="button" className="u3-feel" onClick={() => onFinish('Humeur', `Check-in · humeur ${v}/5`, 'Ajouté à votre carnet privé.')}>
                <span>{['😞', '🙁', '😐', '🙂', '😄'][v - 1]}</span><em>{v}</em>
              </button>
            ))}
          </div>
        </div>
      )}

      {mode === 'habit' && (
        <div className="u3-capture-flow">
          <p className="u3-sheet-sub">Ce qui compte, c’est ce que vous avez fait.</p>
          <div className="u3-capture-menu">
            {[
              { label: '20 min de marche', note: 'Mouvement doux' },
              { label: '1,5 L d’eau', note: 'Hydratation' },
              { label: 'Étirements du soir', note: 'Récupération' },
            ].map(h => (
              <button key={h.label} type="button" onClick={() => onFinish('Habitude', h.label, h.note)}>
                <Icon name="check" size={17} /><span><strong>{h.label}</strong><em>{h.note}</em></span><U3Arrow size={13} />
              </button>
            ))}
          </div>
        </div>
      )}
    </Sheet>
  )
}

/* ============================================================
   3 · EXPLORER
   ============================================================ */

function distanceLabel(km: number) {
  return km < 10 ? `${km.toFixed(1).replace('.', ',')} km` : `${Math.round(km)} km`
}

function normalizeText(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
}

function upcomingSlots(slots: U3Slot[]) {
  const now = Date.now()
  return slots
    .filter(slot => new Date(`${slot.date}T${slot.time}`).getTime() >= now)
    .sort((a, b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`))
}

function upcomingSlot(slots: U3Slot[]) {
  return upcomingSlots(slots)[0]
}

function slotDateTimeLabel(slot: U3Slot) {
  return `${shortDate(slot.date)} · ${slot.time}`
}

function trapFocus(event: ReactKeyboardEvent<HTMLElement>) {
  if (event.key !== 'Tab') return
  const container = event.currentTarget
  const focusable = Array.from(
    container.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ),
  ).filter(element => element.offsetParent !== null)
  if (!focusable.length) return
  const first = focusable[0]
  const last = focusable[focusable.length - 1]
  const active = document.activeElement
  if (event.shiftKey && (active === first || active === container)) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && active === last) {
    event.preventDefault()
    first.focus()
  }
}

function Explorer({
  coaches, domains, query, category, format, maxPrice, availableOnly, view, sort, pick,
  onQuery, onCategory, onFormat, onPrice, onAvailable, onView, onSort, onPick, onOpenCoach, onReset,
}: {
  coaches: U3Coach[]
  domains: XPCategory[]
  query: string
  category: 'all' | XPCategory
  format: 'all' | Modality
  maxPrice: number
  availableOnly: boolean
  view: 'map' | 'list'
  sort: 'distance' | 'price' | 'availability'
  pick: string | null
  onQuery: (q: string) => void
  onCategory: (c: 'all' | XPCategory) => void
  onFormat: (f: 'all' | Modality) => void
  onPrice: (p: number) => void
  onAvailable: (b: boolean) => void
  onView: (v: 'map' | 'list') => void
  onSort: (s: 'distance' | 'price' | 'availability') => void
  onPick: (id: string | null) => void
  onOpenCoach: (c: U3Coach) => void
  onReset: () => void
}) {
  const [filterMenu, setFilterMenu] = useState<'domain' | 'price' | null>(null)
  const [mapReady, setMapReady] = useState(false)
  const [loaderGone, setLoaderGone] = useState(false)
  const listScroll = useTabScroll('explorer-list')
  const previewRef = useRef<HTMLDivElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const lastPreviewFocus = useRef<HTMLElement | null>(null)
  const lastMenuFocus = useRef<HTMLElement | null>(null)

  const normalizedQuery = normalizeText(query.trim())
  const searched = normalizedQuery
    ? coaches.filter(c =>
        normalizeText([c.name, c.role, c.xpCategory, c.city, c.tags.join(' ')].join(' ')).includes(normalizedQuery),
      )
    : coaches
  const selected = searched.find(c => c.id === pick) ?? null

  const countLabel = searched.length === 0
    ? 'Aucun coach autour de vous'
    : `${searched.length} coach${searched.length === 1 ? '' : 's'} autour de vous`

  useEffect(() => {
    if (!mapReady) return
    const timer = window.setTimeout(() => setLoaderGone(true), 620)
    return () => window.clearTimeout(timer)
  }, [mapReady])

  useEffect(() => {
    if (!pick && !filterMenu) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setFilterMenu(null)
      if (pick) onPick(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [pick, filterMenu, onPick])

  useEffect(() => {
    if (selected) {
      lastPreviewFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
      const timer = window.setTimeout(() => previewRef.current?.focus(), 40)
      return () => window.clearTimeout(timer)
    }
    const trigger = lastPreviewFocus.current
    lastPreviewFocus.current = null
    if (!trigger) return
    const active = document.activeElement
    if (!active || active === document.body || previewRef.current?.contains(active)) trigger.focus()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected?.id])

  useEffect(() => {
    if (filterMenu) {
      lastMenuFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
      const timer = window.setTimeout(() => menuRef.current?.focus(), 40)
      return () => window.clearTimeout(timer)
    }
    const trigger = lastMenuFocus.current
    lastMenuFocus.current = null
    if (!trigger) return
    const active = document.activeElement
    if (!active || active === document.body || menuRef.current?.contains(active)) trigger.focus()
  }, [filterMenu])

  const changeView = (next: 'map' | 'list') => {
    setFilterMenu(null)
    onPick(null)
    onView(next)
  }

  const resetAll = () => {
    setFilterMenu(null)
    onPick(null)
    onReset()
  }

  const clearQuery = () => {
    onPick(null)
    onQuery('')
  }

  const chooseCategory = (value: 'all' | XPCategory) => {
    setFilterMenu(null)
    onPick(null)
    onCategory(value)
  }

  const toggleFormat = (value: Modality) => {
    setFilterMenu(null)
    onPick(null)
    onFormat(format === value ? 'all' : value)
  }

  const choosePrice = (value: number) => {
    setFilterMenu(null)
    onPick(null)
    onPrice(value)
  }

  const toggleAvailable = () => {
    setFilterMenu(null)
    onPick(null)
    onAvailable(!availableOnly)
  }

  const chip = (on: boolean) => 'xp5-chip' + (on ? ' is-on' : '')

  return (
    <div className={'u3-screen xp5 ' + (view === 'list' ? 'is-list' : 'is-map')}>
      <div className="xp5-map-layer" aria-hidden={view === 'list' ? true : undefined}>
        <CoachMap
          coaches={searched.map(c => ({
            id: c.id,
            name: c.name,
            photo: c.photo,
            price: c.price,
            lat: c.xpLat,
            lng: c.xpLng,
            available: c.available,
          }))}
          selectedId={pick}
          center={XP_USER}
          onSelect={id => {
            if (!id) { onPick(null); return }
            haptic('select')
            onPick(pick === id ? null : id)
          }}
          onReady={() => setMapReady(true)}
        />
      </div>

      <header className="xp5-top">
        <div className="xp5-eva-row">
          <span className="xp5-eva-name">EVA</span>
          <EvaPresence size={22} />
        </div>
        <div className="xp5-search-row">
          <div className="xp5-search">
            <Icon name="search" size={16} />
            <input
              value={query}
              onChange={e => {
                setFilterMenu(null)
                onPick(null)
                onQuery(e.target.value)
              }}
              placeholder="Rechercher un coach"
              aria-label="Rechercher un coach"
              type="search"
              autoComplete="off"
              spellCheck={false}
              enterKeyHint="search"
            />
            {query && (
              <button type="button" className="xp5-search-clear" onClick={clearQuery} aria-label="Effacer la recherche">
                <Icon name="close" size={11} />
              </button>
            )}
          </div>
          <div className="xp5-view" role="group" aria-label="Affichage">
            <button
              type="button"
              className={view === 'map' ? 'is-on' : ''}
              onClick={() => changeView('map')}
              aria-pressed={view === 'map'}
            >
              <Icon name="location" size={14} />
              <span>Carte</span>
            </button>
            <button
              type="button"
              className={view === 'list' ? 'is-on' : ''}
              onClick={() => changeView('list')}
              aria-pressed={view === 'list'}
            >
              <Icon name="grid" size={14} />
              <span>Liste</span>
            </button>
          </div>
        </div>

        <div className="xp5-filters" role="group" aria-label="Filtres">
          <button
            type="button"
            className={chip(category !== 'all')}
            onClick={() => {
              if (category !== 'all') chooseCategory('all')
              else setFilterMenu(filterMenu === 'domain' ? null : 'domain')
            }}
            aria-pressed={category !== 'all'}
            aria-expanded={filterMenu === 'domain'}
            aria-label={category !== 'all' ? `Retirer le filtre ${category}` : 'Filtrer par domaine'}
          >
            <span>{category !== 'all' ? category : 'Domaine'}</span>
            <Icon name="chevron-down" size={10} />
          </button>

          {(['presentiel', 'visio', 'appel'] as Modality[]).map(value => (
            <button
              key={value}
              type="button"
              className={chip(format === value)}
              onClick={() => toggleFormat(value)}
              aria-pressed={format === value}
              aria-label={format === value ? `Retirer le filtre ${MODALITY_LABEL[value]}` : `Filtrer en ${MODALITY_LABEL[value].toLowerCase()}`}
            >
              <span>{MODALITY_LABEL[value]}</span>
            </button>
          ))}

          <button
            type="button"
            className={chip(maxPrice < 999)}
            onClick={() => {
              if (maxPrice < 999) choosePrice(999)
              else setFilterMenu(filterMenu === 'price' ? null : 'price')
            }}
            aria-pressed={maxPrice < 999}
            aria-expanded={filterMenu === 'price'}
            aria-label={maxPrice < 999 ? 'Retirer le filtre de prix' : 'Filtrer par prix'}
          >
            <span>{maxPrice < 999 ? `≤ ${maxPrice} €` : 'Prix'}</span>
            <Icon name="chevron-down" size={10} />
          </button>

          <button
            type="button"
            className={chip(availableOnly)}
            onClick={toggleAvailable}
            aria-pressed={availableOnly}
            aria-label={availableOnly ? 'Retirer le filtre disponibilité' : 'Afficher seulement les coachs disponibles'}
          >
            <span>Dispo</span>
            <Icon name="chevron-down" size={10} />
          </button>
        </div>
      </header>

      {filterMenu && (
        <>
          <button
            type="button"
            className="xp5-scrim"
            aria-label="Fermer les filtres"
            onClick={() => setFilterMenu(null)}
          />
          <div
            ref={menuRef}
            className="xp5-filter-menu"
            role="dialog"
            aria-modal="true"
            aria-label={filterMenu === 'domain' ? 'Filtrer par domaine' : 'Filtrer par prix'}
            tabIndex={-1}
            onKeyDown={trapFocus}
          >
            <span className="xp5-filter-menu-title">{filterMenu === 'domain' ? 'Domaine' : 'Prix maximum'}</span>
            <div className="xp5-filter-menu-options">
              {filterMenu === 'domain' ? (
                <>
                  <button
                    type="button"
                    className={chip(category === 'all')}
                    onClick={() => chooseCategory('all')}
                    aria-pressed={category === 'all'}
                  >
                    Tous
                  </button>
                  {domains.map(value => (
                    <button
                      key={value}
                      type="button"
                      className={chip(category === value)}
                      onClick={() => chooseCategory(value)}
                      aria-pressed={category === value}
                    >
                      {value}
                    </button>
                  ))}
                </>
              ) : (
                <>
                  <button
                    type="button"
                    className={chip(maxPrice === 999)}
                    onClick={() => choosePrice(999)}
                    aria-pressed={maxPrice === 999}
                  >
                    Tous les prix
                  </button>
                  {[45, 55, 70].map(value => (
                    <button
                      key={value}
                      type="button"
                      className={chip(maxPrice === value)}
                      onClick={() => choosePrice(value)}
                      aria-pressed={maxPrice === value}
                    >
                      ≤ {value} €
                    </button>
                  ))}
                </>
              )}
            </div>
          </div>
        </>
      )}

      {view === 'map' && !loaderGone && (
        <div
          className={'xp5-loader' + (mapReady ? ' is-ready' : '')}
          role="status"
          aria-label="Chargement de la carte"
        >
          <span className="xp5-loader-halo" aria-hidden />
          <span className="xp5-loader-dot" aria-hidden />
        </div>
      )}

      {view === 'map' && (
        <>
          <span className="xp5-map-count" aria-live="polite">{countLabel}</span>

          {searched.length === 0 && loaderGone && (
            <div className="xp5-map-empty">
              <strong>Aucun coach ne correspond.</strong>
              <p>Retirez un filtre ou élargissez la recherche.</p>
              <button type="button" onClick={resetAll}>Réinitialiser</button>
            </div>
          )}

          {selected && (
            <div
              ref={previewRef}
              className="xp5-preview"
              role="dialog"
              aria-label={`Aperçu de ${selected.name}`}
              tabIndex={-1}
            >
              <button
                type="button"
                className="xp5-preview-close"
                onClick={() => onPick(null)}
                aria-label="Fermer l’aperçu"
              >
                <Icon name="close" size={13} />
              </button>
              <div className="xp5-preview-body">
                <img src={selected.photo} alt="" />
                <div className="xp5-preview-id">
                  <strong>{firstName(selected.name)}</strong>
                  <em>{selected.role}</em>
                  <span className="xp5-preview-meta">
                    <span className="xp5-preview-price">{selected.price} €</span>
                    <span className="xp5-preview-sep" aria-hidden>·</span>
                    <span className="xp5-preview-rating">
                      <Icon name="star" size={10} filled />
                      {selected.rating}
                    </span>
                    {!selected.available && <span className="xp5-preview-off">Indisponible</span>}
                  </span>
                </div>
              </div>
              <button
                type="button"
                className="xp5-preview-cta"
                onClick={() => { haptic('select'); onOpenCoach(selected) }}
              >
                Voir le profil
              </button>
            </div>
          )}
        </>
      )}

      {view === 'list' && (
        <main
          ref={listScroll.ref}
          onScroll={listScroll.onScroll}
          className="xp5-list"
          aria-label="Liste des coachs autour de vous"
        >
          <div className="xp5-listbar">
            <span className="xp5-list-count">{countLabel}</span>
            <div className="xp5-sort" role="group" aria-label="Trier les coachs">
              {([
                ['distance', 'Proximité'],
                ['price', 'Prix'],
                ['availability', 'Dispo'],
              ] as const).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  className={sort === value ? 'is-on' : ''}
                  onClick={() => onSort(value)}
                  aria-pressed={sort === value}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {searched.length === 0 ? (
            <div className="xp5-empty">
              <span className="xp5-empty-icon"><Icon name="search" size={17} /></span>
              <strong>Aucun coach ne correspond.</strong>
              <p>Retirez un filtre ou élargissez la recherche.</p>
              <button type="button" onClick={resetAll}>Réinitialiser</button>
            </div>
          ) : (
            <div className="xp5-cards">
              {searched.map(c => {
                const next = upcomingSlot(c.u3Slots)
                return (
                  <button
                    key={c.id}
                    type="button"
                    className="xp5-card"
                    onClick={() => { haptic('select'); onOpenCoach(c) }}
                  >
                    <span className="xp5-card-photo"><img src={c.photo} alt="" /></span>
                    <span className="xp5-card-main">
                      <span className="xp5-card-name">
                        <strong>{firstName(c.name)}</strong>
                        <span>{c.price} €</span>
                      </span>
                      <em className="xp5-card-role">{c.role}</em>
                      <span className="xp5-card-meta">
                        <span>{distanceLabel(c.xpDistance)}</span>
                        {!c.available
                          ? <span>Indisponible</span>
                          : next
                            ? <span>Prochain · {slotDateTimeLabel(next)}</span>
                            : <span>Aucun créneau</span>}
                      </span>
                    </span>
                  </button>
                )
              })}
            </div>
          )}
        </main>
      )}
    </div>
  )
}

function addDaysIso(iso: string, days: number) {
  const date = new Date(`${iso}T12:00:00`)
  date.setDate(date.getDate() + days)
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

/* Quatre dates supplémentaires, après les trois premiers créneaux,
   pour que « voir plus » et le calendrier aient de la matière. */
function extraSlots(coach: U3Coach): U3Slot[] {
  const base = upcomingSlots(coach.u3Slots)
  if (!base.length) return []
  const last = base[base.length - 1].date
  const times = ['09:30', '12:30', '17:30', '19:00']
  return [3, 6, 9, 12].map((offset, index) => {
    const date = addDaysIso(last, offset)
    return {
      id: `${coach.id}-later-${index}`,
      coachId: coach.id,
      date,
      day: dateLabel(date),
      time: times[(index + coach.price) % times.length],
      modality: coach.u3Formats[index % coach.u3Formats.length],
      format: 'prive' as SlotFormat,
      price: coach.price,
    }
  })
}

function monthKeyOf(iso: string) {
  return iso.slice(0, 7)
}

function monthLabel(key: string) {
  const [year, month] = key.split('-').map(Number)
  return new Date(year, month - 1, 1).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
}

function shiftMonth(key: string, delta: number) {
  const [year, month] = key.split('-').map(Number)
  const date = new Date(year, month - 1 + delta, 1)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

function monthDays(key: string) {
  const [year, month] = key.split('-').map(Number)
  const offset = (new Date(year, month - 1, 1).getDay() + 6) % 7
  const total = new Date(year, month, 0).getDate()
  const cells: Array<string | null> = Array.from({ length: offset }, () => null)
  for (let day = 1; day <= total; day += 1) {
    cells.push(`${key}-${String(day).padStart(2, '0')}`)
  }
  return cells
}

function weekdayLabel(iso: string) {
  const label = new Date(`${iso}T12:00:00`).toLocaleDateString('fr-FR', { weekday: 'long' })
  return label.charAt(0).toUpperCase() + label.slice(1)
}

function shortMonthLabel(iso: string) {
  return new Date(`${iso}T12:00:00`).toLocaleDateString('fr-FR', { month: 'short' }).replace('.', '')
}

function CoachProfile({
  coach, picked, onPick, onBack, onReserve,
}: {
  coach: U3Coach
  picked: U3Slot | null
  onPick: (s: U3Slot) => void
  onBack: () => void
  onReserve: () => void
}) {
  const allSlots = [...upcomingSlots(coach.u3Slots), ...extraSlots(coach)]
  const programs = coachPrograms(coach.xpCategory, coach.price)
  const freebie = coachFreebie(coach.xpCategory, coach.price)
  const reviews = coachReviews(coach.xpCategory, coach.testimonial)
  const heroPhoto = coach.photo.replace(/w=\d+&h=\d+/, 'w=900&h=900')
  const poster = coach.photo.replace(/w=\d+&h=\d+/, 'w=1200&h=675')

  const [moreSlots, setMoreSlots] = useState(false)
  const [dateFilter, setDateFilter] = useState<string | null>(null)
  const [calendarOpen, setCalendarOpen] = useState(false)
  const [calendarMonth, setCalendarMonth] = useState('')
  const [programsOpen, setProgramsOpen] = useState(false)
  const [reviewsOpen, setReviewsOpen] = useState(false)
  const slotsRef = useRef<HTMLElement | null>(null)
  const calendarRef = useRef<HTMLDivElement | null>(null)
  const scrollRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 })
  }, [])

  const selected = picked && picked.coachId === coach.id ? picked : null
  const availableDays = new Set(allSlots.map(slot => slot.date))
  const daySlots = dateFilter ? allSlots.filter(slot => slot.date === dateFilter) : allSlots
  const shownSlots = moreSlots || dateFilter ? daySlots : daySlots.slice(0, 3)
  const minMonth = allSlots.length ? monthKeyOf(allSlots[0].date) : ''
  const maxMonth = allSlots.length ? monthKeyOf(allSlots[allSlots.length - 1].date) : ''
  const activeMonth = calendarMonth || (dateFilter ? monthKeyOf(dateFilter) : minMonth)
  const hasSlots = coach.available && allSlots.length > 0

  const toggleCalendar = () => {
    haptic('light')
    if (!calendarOpen) {
      setCalendarMonth(dateFilter ? monthKeyOf(dateFilter) : minMonth)
    }
    setCalendarOpen(open => !open)
  }

  useEffect(() => {
    if (!calendarOpen) return
    const id = window.setTimeout(() => {
      const calendar = calendarRef.current
      const scroller = calendar?.closest('.xp6-scroll') as HTMLElement | null
      if (!calendar || !scroller) return
      const overflow = calendar.getBoundingClientRect().bottom - scroller.getBoundingClientRect().bottom
      if (overflow > 0) scroller.scrollTop += overflow + 14
    }, 40)
    return () => window.clearTimeout(id)
  }, [calendarOpen])

  const revealSlots = () => {
    const section = slotsRef.current
    const scroller = section?.closest('.xp6-scroll') as HTMLElement | null
    if (!section || !scroller) return
    const offset = section.getBoundingClientRect().top - scroller.getBoundingClientRect().top - 8
    scroller.scrollTop += offset
    section.querySelector<HTMLButtonElement>('.xp6-slot')?.focus({ preventScroll: true })
  }

  const pickDay = (date: string) => {
    haptic('select')
    setDateFilter(date)
    setCalendarOpen(false)
    window.setTimeout(revealSlots, 70)
  }

  const showAllSlots = () => {
    haptic('light')
    if (dateFilter) {
      setDateFilter(null)
      setMoreSlots(true)
      return
    }
    setMoreSlots(value => !value)
  }

  const goToSlots = () => {
    haptic('light')
    const section = slotsRef.current
    const scroller = section?.closest('.xp6-scroll') as HTMLElement | null
    if (!section || !scroller) return
    const offset = section.getBoundingClientRect().top - scroller.getBoundingClientRect().top - 8
    scroller.scrollTo({ top: scroller.scrollTop + offset, behavior: 'smooth' })
    window.setTimeout(() => {
      section.querySelector<HTMLButtonElement>('.xp6-slot')?.focus({ preventScroll: true })
    }, 320)
  }

  return (
    <div className="u3-screen xp6-profile">
      <button type="button" className="xp6-back" onClick={onBack} aria-label="Retour à l’explorateur">
        <Icon name="chevron-left" size={18} />
      </button>

      <main className="u3-scroll xp6-scroll" ref={scrollRef}>
        <header className="xp6-hero">
          <span className="xp6-aura" aria-hidden />
          <img className="xp6-photo" src={heroPhoto} alt={`Portrait de ${coach.name}`} />
          <span className="xp6-veil" aria-hidden />
          <span className="xp6-verified"><Icon name="shield" size={11} /> Vérifié</span>

          <div className="xp6-id">
            <h1 className="xp6-name">{firstName(coach.name)}</h1>
            <p className="xp6-sub">{coach.xpAge} ans · {coach.city}</p>
            <ul className="xp6-tags">
              {coach.tags.slice(0, 3).map(tag => <li key={tag}>{tag}</li>)}
            </ul>
            <div className="xp6-meta">
              <span className="xp6-rating">
                <Icon name="star" size={11} filled />
                <strong>{coach.rating}</strong>
                <em>· {coach.reviews} avis</em>
              </span>
              <span className="xp6-price">{coach.price} € <em>/ séance</em></span>
            </div>
          </div>
        </header>

        <div className="xp6-content">
          <p className="xp6-bio">{coach.bio}</p>

          <figure className="xp6-video" aria-label={`Présentation de ${firstName(coach.name)}, 30 secondes`}>
            <img src={poster} alt="" loading="lazy" />
            <span className="xp6-play" aria-hidden><Icon name="play" size={14} /></span>
            <figcaption>Présentation · 30 s</figcaption>
          </figure>

          <section className="xp6-freebie" aria-label="Découvrir sans payer">
            <div className="xp6-freebie-head">
              <h2>Découvrir</h2>
              <span>{freebie.limit}</span>
            </div>
            {[freebie.content, freebie.plan, freebie.session].map(level => (
              <div className="xp6-level" key={level.step}>
                <span className="xp6-level-step">{level.step}</span>
                <span className="xp6-level-copy">
                  <strong>{level.title}</strong>
                  <em>{level.meta}</em>
                </span>
                <span className={'xp6-level-tag' + (level.tag === 'Offert' ? ' is-free' : '')}>{level.tag}</span>
              </div>
            ))}
          </section>

          <section className="xp6-section">
            <div className="xp6-head">
              <h2>Programmes</h2>
              <button
                type="button"
                className="xp6-link"
                aria-expanded={programsOpen}
                onClick={() => { haptic('light'); setProgramsOpen(open => !open) }}
              >
                {programsOpen ? 'Réduire' : 'Voir tous les programmes'}
              </button>
            </div>
            <div className={'xp6-programs' + (programsOpen ? ' is-open' : '')}>
              {programs.map(program => (
                <article key={program.id} className="xp6-program">
                  <strong>{program.name}</strong>
                  <em>{program.duration}</em>
                  <span>{program.price} €</span>
                </article>
              ))}
            </div>
          </section>

          <section className="xp6-section">
            <div className="xp6-head">
              <h2>Avis</h2>
              <button
                type="button"
                className="xp6-link"
                aria-expanded={reviewsOpen}
                onClick={() => { haptic('light'); setReviewsOpen(open => !open) }}
              >
                {reviewsOpen ? 'Réduire' : 'Tous les avis'}
              </button>
            </div>
            <div className="xp6-reviews">
              {(reviewsOpen ? reviews : reviews.slice(0, 2)).map(review => (
                <article key={`${review.name}-${review.text.slice(0, 12)}`} className="xp6-review">
                  <img src={review.photo} alt="" loading="lazy" />
                  <div>
                    <p className="xp6-review-name">
                      <strong>{review.name}</strong>
                      {review.age ? ` · ${review.age} ans` : ''}
                    </p>
                    <p className="xp6-review-text">{review.text}</p>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="xp6-section xp6-slots-section" ref={slotsRef} aria-labelledby="xp6-slots">
            <div className="xp6-head">
              <h2 id="xp6-slots">Créneaux</h2>
              {hasSlots && <span className="xp6-count">{allSlots.length} disponibles</span>}
            </div>

            {hasSlots ? (
              <>
                {dateFilter && (
                  <div className="xp6-day">
                    <span><Icon name="calendar" size={11} /> {shortDate(dateFilter)}</span>
                    <button
                      type="button"
                      onClick={() => { haptic('light'); setDateFilter(null) }}
                      aria-label="Afficher toutes les dates"
                    >
                      <Icon name="close" size={10} />
                    </button>
                  </div>
                )}

                <div className="xp6-slots">
                  {shownSlots.map(slot => {
                    const on = selected?.id === slot.id
                    return (
                      <button
                        key={slot.id}
                        type="button"
                        className={'xp6-slot' + (on ? ' is-on' : '')}
                        onClick={() => { haptic('select'); onPick(slot) }}
                        aria-pressed={on}
                      >
                        <span className="xp6-slot-date">
                          <strong>{slot.date.slice(8, 10)}</strong>
                          <em>{shortMonthLabel(slot.date)}</em>
                        </span>
                        <span className="xp6-slot-main">
                          <strong>{weekdayLabel(slot.date)} · {slot.time}</strong>
                          <em>{MODALITY_LABEL[slot.modality]} · {slot.price} €</em>
                        </span>
                        <span className="xp6-slot-check" aria-hidden>{on ? <U3Check size={10} /> : null}</span>
                      </button>
                    )
                  })}
                </div>

                {daySlots.length === 0 && (
                  <p className="xp6-empty-day">Aucun créneau ce jour.</p>
                )}

                <div className="xp6-slot-actions">
                  <button type="button" onClick={showAllSlots}>
                    {dateFilter ? 'Tous les créneaux' : moreSlots ? 'Moins de créneaux' : 'Voir plus de créneaux'}
                  </button>
                  <button type="button" onClick={toggleCalendar} aria-expanded={calendarOpen}>
                    {calendarOpen ? 'Fermer le calendrier' : 'Choisir une autre date'}
                  </button>
                </div>

                {calendarOpen && (
                  <div className="xp6-cal" ref={calendarRef}>
                    <div className="xp6-cal-head">
                      <button
                        type="button"
                        onClick={() => setCalendarMonth(shiftMonth(activeMonth, -1))}
                        disabled={activeMonth === minMonth}
                        aria-label="Mois précédent"
                      >
                        <Icon name="chevron-left" size={14} />
                      </button>
                      <strong>{monthLabel(activeMonth)}</strong>
                      <button
                        type="button"
                        onClick={() => setCalendarMonth(shiftMonth(activeMonth, 1))}
                        disabled={activeMonth === maxMonth}
                        aria-label="Mois suivant"
                      >
                        <Icon name="chevron-right" size={14} />
                      </button>
                    </div>
                    <div className="xp6-cal-week" aria-hidden>
                      {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((day, index) => <span key={index}>{day}</span>)}
                    </div>
                    <div className="xp6-cal-grid">
                      {monthDays(activeMonth).map((date, index) => date ? (
                        <button
                          key={date}
                          type="button"
                          className={'xp6-cal-day' + (availableDays.has(date) ? ' has-slot' : '') + (dateFilter === date ? ' is-on' : '')}
                          disabled={!availableDays.has(date)}
                          onClick={() => pickDay(date)}
                          aria-pressed={dateFilter === date}
                          aria-label={`${dateLabel(date)}${availableDays.has(date) ? ', créneaux disponibles' : ''}`}
                        >
                          {Number(date.slice(8, 10))}
                        </button>
                      ) : <span key={`empty-${index}`} aria-hidden />)}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <p className="xp6-full"><Icon name="lock" size={11} /> Ce coach est complet pour le moment.</p>
            )}
          </section>
        </div>
      </main>

      <footer className="u3-footer xp6-footer">
        {hasSlots ? (
          <button
            type="button"
            className="xp6-cta"
            onClick={selected ? onReserve : goToSlots}
          >
            {selected
              ? `Réserver · ${shortDate(selected.date).toLocaleLowerCase('fr-FR')} · ${selected.time}`
              : 'Réserver'}
          </button>
        ) : (
          <button type="button" className="xp6-cta" onClick={onBack}>
            Découvrir d’autres coachs <U3Arrow />
          </button>
        )}
      </footer>
    </div>
  )
}

/* ============================================================
   5 · PARTAGE & CONSENTEMENT
   ============================================================ */

function ShareConsent({
  coach, goal, shareOn, shareKeys, mealAdded, onToggle, onToggleMetric, onBack, onContinue,
}: {
  coach: U3Coach
  goal: string
  shareOn: boolean
  shareKeys: string[]
  mealAdded: boolean
  onToggle: () => void
  onToggleMetric: (key: string) => void
  onBack: () => void
  onContinue: () => void
}) {
  const first = firstName(coach.name)
  const rows = [
    { key: 'sleep', label: 'Sommeil', value: '7 h 12', icon: 'moon' },
    { key: 'nutrition', label: 'Nutrition', value: mealAdded ? '2 460 kcal' : '1 840 kcal', icon: 'utensils' },
    { key: 'activity', label: 'Activité', value: '42 min', icon: 'dumbbell' },
    { key: 'stress', label: 'Stress', value: 'Modéré', icon: 'activity' },
  ]

  return (
    <div className="u3-screen u3-share">
      <header className="u3-topbar">
        <button type="button" className="u3-icon-btn" onClick={onBack} aria-label="Retour au profil">
          <Icon name="chevron-left" size={18} />
        </button>
        <span className="u3-topbar-title">Avant de réserver</span>
        <span className="u3-icon-btn is-empty" aria-hidden />
      </header>

      <main className="u3-scroll u3-page">
        <span className="u3-eyebrow">PARTAGE CONTRÔLÉ</span>
        <h1 className="u3-onb-title">Ce que {first} <span className="u3-grad-text">verra.</span></h1>
        <p className="u3-lead">
          Vous choisissez les données partagées. Sans partage, {first} voit uniquement votre prochaine séance et vos messages.
        </p>

        <button type="button" className="u3-share-toggle" onClick={onToggle} role="switch" aria-checked={shareOn}>
          <span>
            <strong>Partager mes métriques</strong>
            <em>{shareOn ? 'Vous pouvez tout retirer à tout moment.' : 'Le coach n’aura accès à aucune métrique.'}</em>
          </span>
          <span className={'u3-switch' + (shareOn ? ' is-on' : '')} aria-hidden><i /></span>
        </button>

        {shareOn ? (
          <div className="u3-share-list">
            <button
              type="button"
              className={'u3-share-row is-goal' + (shareKeys.includes('goal') ? ' is-on' : '')}
              onClick={() => onToggleMetric('goal')}
              aria-pressed={shareKeys.includes('goal')}
            >
              <span className="u3-share-ico"><Icon name="target" size={16} /></span>
              <span><strong>Objectif</strong><em>{goal}</em></span>
              <span className={'u3-check' + (shareKeys.includes('goal') ? '' : ' is-off')}>{shareKeys.includes('goal') ? <U3Check size={11} /> : null}</span>
            </button>
            {rows.map(r => {
              const on = shareKeys.includes(r.key)
              return (
                <button
                  key={r.key}
                  type="button"
                  className={'u3-share-row' + (on ? ' is-on' : '')}
                  onClick={() => onToggleMetric(r.key)}
                  aria-pressed={on}
                >
                  <span className="u3-share-ico"><Icon name={r.icon} size={16} /></span>
                  <span><strong>{r.label}</strong><em>{r.value}</em></span>
                  <span className={'u3-check' + (on ? '' : ' is-off')}>{on ? <U3Check size={11} /> : null}</span>
                </button>
              )
            })}
            {shareKeys.length === 0 && (
              <p className="u3-share-empty">Aucune métrique sélectionnée. Votre coach verra seulement la séance et les messages.</p>
            )}
          </div>
        ) : (
          <div className="u3-no-share">
            <Icon name="shield" size={18} />
            <p><strong>Aucune donnée partagée.</strong><br />Seules votre prochaine séance et vos messages seront visibles.</p>
          </div>
        )}

        <p className="u3-privacy">
          <Icon name="lock" size={12} /> Consentement explicite · révocable dans Réglages. EVOL ne partage jamais vos données à un autre coach.
        </p>
      </main>

      <footer className="u3-footer">
        <button type="button" className="u3-btn" onClick={onContinue}>
          {shareOn && shareKeys.length > 0 ? 'Réserver avec ce partage' : 'Réserver sans partager'} <U3Arrow />
        </button>
        <p className="u3-small-note">{shareOn && shareKeys.length > 0 ? 'Vous pourrez retirer ce partage avant la séance.' : 'Aucune donnée ne sera transmise au coach.'}</p>
      </footer>
    </div>
  )
}

/* ============================================================
   6 · RÉSERVATION
   ============================================================ */

function Booking({
  coach, slots, selected, format, formats, onFormat, onSelect, onBack, onContinue,
}: {
  coach: U3Coach
  slots: U3Slot[]
  selected: U3Slot | null
  format: 'all' | Modality
  formats: Modality[]
  onFormat: (f: 'all' | Modality) => void
  onSelect: (s: U3Slot) => void
  onBack: () => void
  onContinue: () => void
}) {
  return (
    <div className="u3-screen u3-booking">
      <header className="u3-topbar">
        <button type="button" className="u3-icon-btn" onClick={onBack} aria-label="Retour au partage">
          <Icon name="chevron-left" size={18} />
        </button>
        <span className="u3-topbar-title">Choisir un créneau</span>
        <span className="u3-icon-btn is-empty" aria-hidden />
      </header>

      <main className="u3-scroll u3-page">
        <div className="u3-mini-coach">
          <img src={coach.photo} alt="" />
          <span><strong>{coach.name}</strong><em>{coach.role}</em></span>
          <span className="u3-price">{coach.price} €</span>
        </div>

        <span className="u3-eyebrow">FORMAT</span>
        <div className="u3-chip-row u3-booking-formats">
          <button type="button" className={'u3-chip' + (format === 'all' ? ' is-on' : '')} onClick={() => onFormat('all')}>Tous</button>
          {formats.map(f => (
            <button key={f} type="button" className={'u3-chip' + (format === f ? ' is-on' : '')} onClick={() => onFormat(f)}>
              {MODALITY_LABEL[f]}
            </button>
          ))}
        </div>

        <div className="u3-slots">
          {slots.map(s => {
            const on = selected?.id === s.id
            return (
              <button key={s.id} type="button" className={'u3-slot' + (on ? ' is-on' : '')} onClick={() => onSelect(s)} aria-pressed={on}>
                <span className="u3-slot-date">
                  <strong>{s.day}</strong>
                  <em>{s.time} · {MODALITY_LABEL[s.modality]} · {FORMAT_LABEL[s.format]}</em>
                </span>
                <span className="u3-slot-side">
                  <strong>{s.price} €</strong>
                  <span className={'u3-check' + (on ? '' : ' is-off')}>{on ? <U3Check size={11} /> : null}</span>
                </span>
              </button>
            )
          })}
        </div>

        {slots.length === 0 && (
          <div className="u3-empty">
            <span className="u3-empty-ico"><Icon name="calendar" size={21} /></span>
            <p>Aucun créneau pour ce format.</p>
            <button type="button" className="u3-link" onClick={() => onFormat('all')}>Voir tous les formats</button>
          </div>
        )}

        <p className="u3-privacy">
          <Icon name="lock" size={12} /> Paiement sécurisé · annulation gratuite jusqu’à 24 h avant.
        </p>
      </main>

      <footer className="u3-footer">
        <button type="button" className="u3-btn" onClick={onContinue} disabled={!selected}>
          Continuer · {selected?.price ?? 0} € <U3Arrow />
        </button>
      </footer>
    </div>
  )
}

/* ============================================================
   7 · CONFIRMATION
   ============================================================ */

function Confirmation({
  booking, coach, share, onHome, onOpenCoach,
}: {
  booking: CoacheeBooking
  coach: U3Coach
  share: CoacheeShare | null
  onHome: () => void
  onOpenCoach: () => void
}) {
  return (
    <div className="u3-screen u3-confirm">
      <span className="u3-halo" aria-hidden />
      <main className="u3-scroll u3-confirm-body">
        <span className="u3-confirm-icon"><U3Check size={24} /></span>
        <span className="u3-eyebrow">RÉSERVATION CONFIRMÉE</span>
        <h1>C’est <span className="u3-grad-text">réservé.</span></h1>
        <p className="u3-confirm-lead">Votre séance est ajoutée à votre agenda et à celui de {firstName(coach.name)}.</p>

        <div className="u3-confirm-card">
          <img src={coach.photo} alt="" />
          <span>
            <strong>{coach.name}</strong>
            <em>{dateLabel(booking.date)} · {booking.time}</em>
            <em>{MODALITY_LABEL[booking.modality]} · {FORMAT_LABEL[booking.format]} · {booking.price} €</em>
          </span>
        </div>

        <div className="u3-share-state">
          <Icon name={share ? 'eye' : 'lock'} size={15} />
          <span>
            {share
              ? `${firstName(coach.name)} voit ${share.metrics.length} donnée${share.metrics.length > 1 ? 's' : ''} partagée${share.metrics.length > 1 ? 's' : ''}.`
              : `Vous n’avez rien partagé. ${firstName(coach.name)} voit uniquement votre séance et vos messages.`}
          </span>
        </div>

        <p className="u3-confirm-note">
          <Icon name="calendar" size={12} /> Un rappel vous sera envoyé 24 h avant.
        </p>
      </main>

      <footer className="u3-footer">
        <button type="button" className="u3-btn" onClick={onHome}>Retour à mon accueil</button>
        <button type="button" className="u3-btn is-ghost" onClick={onOpenCoach}>
          Voir côté coach <U3Arrow size={13} />
        </button>
      </footer>
    </div>
  )
}

/* ============================================================
   FEUILLES
   ============================================================ */

function Sheet({ children, onClose, label }: { children: ReactNode; onClose: () => void; label: string }) {
  return (
    <div className="u3-sheet-backdrop" onClick={onClose}>
      <div className="u3-sheet" role="dialog" aria-modal="true" aria-label={label} onClick={e => e.stopPropagation()}>
        <span className="u3-grip" />
        {children}
      </div>
    </div>
  )
}

function SheetHead({ eyebrow, title, onClose }: { eyebrow: string; title: string; onClose: () => void }) {
  return (
    <div className="u3-sheet-head">
      <div><span className="u3-eyebrow">{eyebrow}</span><h2>{title}</h2></div>
      <button type="button" className="u3-icon-btn" onClick={onClose} aria-label="Fermer"><Icon name="close" size={17} /></button>
    </div>
  )
}

function ImmersiveSheet({ image, alt, eyebrow, title, onClose, children }: {
  image?: string
  alt?: string
  eyebrow: string
  title: string
  onClose: () => void
  children: ReactNode
}) {
  return (
    <div className="v4-immersive-backdrop" onClick={onClose}>
      <div className="v4-immersive" role="dialog" aria-modal="true" aria-label={title} onClick={event => event.stopPropagation()}>
        <div className="v4-immersive-photo">
          {image
            ? <img src={image} alt={alt ?? ''} />
            : (
              <div className="v4-immersive-art" aria-hidden="true">
                <svg viewBox="0 0 320 260">
                  <ellipse cx="160" cy="134" rx="92" ry="92" className="v4-plate-shadow" />
                  <circle cx="160" cy="128" r="88" className="v4-plate" />
                  <circle cx="160" cy="128" r="66" className="v4-plate-inner" />
                  <path d="M104,140 C122,108 150,96 174,108 C196,118 210,140 198,160 C184,182 148,186 126,170 C110,158 98,150 104,140 Z" className="v4-food-leaf" />
                  <path d="M142,92 C164,78 194,86 202,108 C178,120 150,114 142,92 Z" className="v4-food-salmon" />
                  <circle cx="122" cy="116" r="13" className="v4-food-grain" />
                  <circle cx="196" cy="152" r="10" className="v4-food-grain" />
                  <circle cx="150" cy="166" r="9" className="v4-food-grain" />
                </svg>
                <span>Votre photo apparaîtra ici</span>
              </div>
            )}
          <button type="button" className="v4-immersive-close" onClick={onClose} aria-label="Fermer">
            <Icon name="close" size={18} />
          </button>
        </div>
        <div className="v4-immersive-panel">
          <span className="v4-immersive-grip" aria-hidden />
          <header className="v4-immersive-head">
            <div><span className="u3-eyebrow">{eyebrow}</span><h2>{title}</h2></div>
          </header>
          {children}
        </div>
      </div>
    </div>
  )
}

const DOMAIN_TITLES: Record<HomeDomainKey, string> = {
  running: 'Course',
  strength: 'Musculation',
  nutrition: 'Nutrition',
  sleep: 'Sommeil',
  calm: 'Calme',
  development: 'Habitudes',
  weight: 'Poids & corps',
}

function DomainSheet({ domain, mealAdded, onClose, onAddMeal, onOpenCarnet }: {
  domain: HomeDomainKey
  mealAdded: boolean
  onClose: () => void
  onAddMeal: () => void
  onOpenCarnet: () => void
}) {
  const title = DOMAIN_TITLES[domain]
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className="v4-domain-backdrop" onClick={onClose}>
      <div className="v4-domain-sheet" role="dialog" aria-modal="true" aria-label={title} onClick={event => event.stopPropagation()}>
        <header className="v4-domain-sheet-head">
          <div><span className="u3-eyebrow">DÉTAIL · {title.toUpperCase()}</span><h2>{title}</h2></div>
          <button type="button" className="v4-domain-close" onClick={onClose} aria-label="Fermer" autoFocus><Icon name="close" size={17} /></button>
        </header>
        <div className="v4-domain-scroll">
          {domain === 'running' && <RunningDetail />}
          {domain === 'strength' && <StrengthDetail />}
          {domain === 'nutrition' && <NutritionDetail mealAdded={mealAdded} onAddMeal={onAddMeal} />}
          {domain === 'sleep' && <SleepDetail />}
          {domain === 'calm' && <CalmDetail />}
          {domain === 'development' && <DevelopmentDetail onOpenCarnet={onOpenCarnet} />}
          {domain === 'weight' && <WeightDetail onOpenCarnet={onOpenCarnet} />}
        </div>
      </div>
    </div>
  )
}

function DetailHero({ label, value, unit, meta, trend, tone }: {
  label: string
  value: string
  unit?: string
  meta: string
  trend: string
  tone: Tone
}) {
  return (
    <div className="v4-detail-hero">
      <span className="v4-detail-label">{label}</span>
      <strong className="v4-detail-value">{value}{unit && <em>{unit}</em>}</strong>
      <div className="v4-detail-compare"><TrendPill trend={trend} tone={tone} /><span>{meta}</span></div>
    </div>
  )
}

function DetailSection({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="v4-detail-section">
      <div className="v4-detail-section-head"><h3>{title}</h3>{hint && <em>{hint}</em>}</div>
      {children}
    </section>
  )
}

function DetailStat({ label, value, unit, sub }: { label: string; value: string; unit?: string; sub?: string }) {
  return (
    <div className="v4-stat">
      <span>{label}</span>
      <strong>{value}{unit && <em>{unit}</em>}</strong>
      {sub && <small>{sub}</small>}
    </div>
  )
}

function RunningDetail() {
  return (
    <>
      <DetailHero label="Allure moyenne" value="5′42″" unit="/km" meta="5,2 km · 29 min · 38 m D+" trend="− 8 s/km" tone="up" />

      <DetailSection title="Profil d’allure" hint="5,2 km · régulier">
        <div className="v4-chart-card">
          <svg className="v4-chart v4-pace-chart" viewBox="0 0 320 132" role="img" aria-label="Profil d’allure sur le parcours">
            <g className="v4-chart-grid">
              <line x1="0" y1="26" x2="320" y2="26" />
              <line x1="0" y1="66" x2="320" y2="66" />
              <line x1="0" y1="106" x2="320" y2="106" />
            </g>
            <path className="v4-chart-area" d="M0,84 C24,80 34,54 58,58 C82,62 92,74 116,70 C140,66 150,44 174,48 C198,52 210,64 234,58 C258,52 272,34 296,38 L320,44 L320,132 L0,132 Z" />
            <path className="v4-chart-line" d="M0,84 C24,80 34,54 58,58 C82,62 92,74 116,70 C140,66 150,44 174,48 C198,52 210,64 234,58 C258,52 272,34 296,38 L320,44" />
            <circle className="v4-chart-dot" cx="320" cy="44" r="4" />
          </svg>
          <div className="v4-chart-axis"><span>Départ</span><span>2,6 km</span><span>Arrivée</span></div>
        </div>
      </DetailSection>

      <DetailSection title="Splits" hint="Meilleur kilomètre en surbrillance">
        <div className="v4-split-bars" aria-label="Allure par kilomètre">
          {[{ km: '1', pace: '5′52″', h: 52 }, { km: '2', pace: '5′48″', h: 58 }, { km: '3', pace: '5′44″', h: 64 }, { km: '4', pace: '5′39″', h: 71 }, { km: '5', pace: '5′33″', h: 82 }].map((split, index) => (
            <span key={split.km} className={'v4-split' + (index === 4 ? ' is-best' : '')}>
              <i style={{ height: `${split.h}%` }} />
              <em>{split.km}</em>
              <small>{split.pace}</small>
            </span>
          ))}
        </div>
      </DetailSection>

      <div className="v4-detail-stats is-three">
        <DetailStat label="Cadence" value="172" unit="spm" sub="Objectif 175 spm" />
        <DetailStat label="Dénivelé" value="38" unit="m D+" sub="Objectif 50 m" />
        <DetailStat label="GAP" value="5′35″" unit="/km" sub="Objectif 5′30″" />
      </div>
      <div className="v4-detail-stats is-two">
        <DetailStat label="VO₂ max" value="46" unit="ml/kg" sub="Objectif 48" />
        <DetailStat label="Effort" value="7,2" unit="/10" sub="Cible 7 sur 10" />
      </div>

      <DetailSection title="Zones cardiaques" hint="142 bpm en moyenne">
        <HeartZones />
      </DetailSection>

      <DetailSection title="Charge d’entraînement" hint="4 dernières semaines">
        <LoadBars />
      </DetailSection>

      <DetailSection title="Tracé" hint="5,2 km · 29 min">
        <RouteTrace />
      </DetailSection>
    </>
  )
}

function HeartZones() {
  const zones = [
    { label: 'Z1 · Réveil', pct: 8, color: '#8FA3D8' },
    { label: 'Z2 · Endurance', pct: 34, color: '#B49CFF' },
    { label: 'Z3 · Tempo', pct: 38, color: '#F2A2B5' },
    { label: 'Z4 · Seuil', pct: 16, color: '#E0607E' },
    { label: 'Z5 · Intensité', pct: 4, color: '#C24E6C' },
  ]
  return (
    <div className="v4-heart-zones">
      <div className="v4-zone-rings">
        <svg viewBox="0 0 140 140" aria-hidden="true">
          {zones.map((zone, index) => {
            const radius = 56 - index * 9
            const circumference = 2 * Math.PI * radius
            return (
              <g key={zone.label} transform="rotate(-90 70 70)">
                <circle cx="70" cy="70" r={radius} className="v4-zone-track" />
                <circle cx="70" cy="70" r={radius} className="v4-zone-value" stroke={zone.color} strokeDasharray={`${zone.pct / 100 * circumference} ${circumference}`} />
              </g>
            )
          })}
        </svg>
        <span><strong>142</strong><em>bpm</em></span>
      </div>
      <div className="v4-zone-legend">
        {zones.map(zone => (
          <div key={zone.label}><i style={{ background: zone.color }} /><span>{zone.label}</span><em>{zone.pct} %</em></div>
        ))}
      </div>
    </div>
  )
}

function LoadBars() {
  const weeks = [
    { label: 'S1', endurance: 210, tempo: 90, intense: 40 },
    { label: 'S2', endurance: 240, tempo: 110, intense: 55 },
    { label: 'S3', endurance: 190, tempo: 80, intense: 35 },
    { label: 'S4', endurance: 260, tempo: 120, intense: 70 },
  ]
  const max = 450
  return (
    <div className="v4-load-chart">
      {weeks.map((week, index) => {
        const total = week.endurance + week.tempo + week.intense
        const enduranceShare = week.endurance / total * 100
        const tempoShare = enduranceShare + week.tempo / total * 100
        return (
          <span key={week.label} className={'v4-load-week' + (index === 3 ? ' is-current' : '')}>
            <i style={{ height: `${total / max * 100}%`, background: `linear-gradient(to top, #8FA3D8 0 ${enduranceShare}%, #F2A2B5 ${enduranceShare}% ${tempoShare}%, #C24E6C ${tempoShare}% 100%)` }} />
            <em>{week.label}</em>
            <small>{total} pts</small>
          </span>
        )
      })}
    </div>
  )
}

function RouteTrace() {
  return (
    <div className="v4-route-card">
      <svg viewBox="0 0 320 170" role="img" aria-label="Tracé animé de la course">
        <path className="v4-route-shadow" d="M40,138 C56,110 34,82 62,64 C88,46 112,72 136,58 C160,44 150,18 184,24 C214,30 204,62 232,68 C262,74 272,46 292,54 C306,60 300,82 286,96 C266,116 236,106 220,126 C202,148 166,138 146,132 C112,122 96,152 64,146 C50,144 42,146 40,138 Z" />
        <path className="v4-route-line" d="M40,138 C56,110 34,82 62,64 C88,46 112,72 136,58 C160,44 150,18 184,24 C214,30 204,62 232,68 C262,74 272,46 292,54 C306,60 300,82 286,96 C266,116 236,106 220,126 C202,148 166,138 146,132 C112,122 96,152 64,146 C50,144 42,146 40,138 Z" />
        <circle className="v4-route-start" cx="40" cy="138" r="5" />
        <circle className="v4-route-end" cx="40" cy="138" r="7" />
      </svg>
      <div className="v4-route-meta"><span><Icon name="activity" size={12} /> 5,2 km</span><span>29 min</span><span>38 m D+</span></div>
    </div>
  )
}

function StrengthDetail() {
  return (
    <>
      <DetailHero label="Volume cette semaine" value="6 480" unit="kg" meta="3 séances · 42 séries · objectif 7 000 kg" trend="+ 8 %" tone="up" />

      <DetailSection title="Progression" hint="Développé couché">
        <div className="v4-chart-card">
          <svg className="v4-chart" viewBox="0 0 320 126" role="img" aria-label="Progression de la charge au développé couché">
            <g className="v4-chart-grid"><line x1="0" y1="30" x2="320" y2="30" /><line x1="0" y1="70" x2="320" y2="70" /><line x1="0" y1="110" x2="320" y2="110" /></g>
            <path className="v4-chart-line" d="M4,100 C36,98 46,86 70,84 C94,82 102,72 128,70 C154,68 164,58 190,54 C216,50 228,42 252,36 L316,22" />
            <circle className="v4-chart-dot" cx="316" cy="22" r="4" />
          </svg>
          <div className="v4-chart-axis"><span>il y a 6 semaines</span><span>57,5 kg</span><span>aujourd’hui</span></div>
        </div>
      </DetailSection>

      <div className="v4-pr-card">
        <span className="v4-pr-icon"><Icon name="award" size={18} /></span>
        <div><span>RECORD PERSONNEL</span><strong>60 kg au développé couché</strong><em>2 décembre · + 2,5 kg</em></div>
      </div>

      <div className="v4-detail-stats is-three">
        <DetailStat label="1RM squat" value="82" unit="kg" sub="Objectif 85 kg" />
        <DetailStat label="1RM couché" value="57" unit="kg" sub="Objectif 60 kg" />
        <DetailStat label="1RM terre" value="102" unit="kg" sub="Objectif 105 kg" />
      </div>

      <DetailSection title="Groupes travaillés" hint="Séries cette semaine">
        <BodyHeatmap />
      </DetailSection>

      <DetailSection title="Volume par semaine" hint="Tonnage et séries">
        <div className="v4-volume-weeks">
          {[5200, 5400, 5600, 5900, 6200, 6480].map((value, index) => (
            <span key={value} className={index === 5 ? 'is-current' : ''}><i style={{ height: `${value / 7000 * 100}%` }} /><em>{index === 5 ? 'Cette sem.' : `S${index + 1}`}</em></span>
          ))}
        </div>
      </DetailSection>

      <div className="v4-detail-stats is-two">
        <DetailStat label="Ressenti" value="7" unit="/10 RPE" sub="Séance soutenue" />
        <DetailStat label="Récupération" value="36" unit="h" sub="Conseillée" />
      </div>
    </>
  )
}

function BodyHeatmap() {
  const groups = [
    { label: 'Pectoraux', sets: 12 },
    { label: 'Dos', sets: 10 },
    { label: 'Jambes', sets: 14 },
    { label: 'Épaules', sets: 6 },
  ]
  return (
    <div className="v4-body-map">
      <div className="v4-body-figures" aria-label="Groupes musculaires travaillés, vue avant et arrière">
        {['front', 'back'].map(view => (
          <svg key={view} viewBox="0 0 100 168" aria-hidden="true">
            <circle cx="50" cy="17" r="11" className="v4-body-line" />
            <path className="v4-body-line" d="M35,34 C24,40 20,55 18,82 L12,112" />
            <path className="v4-body-line" d="M65,34 C76,40 80,55 82,82 L88,112" />
            <path className="v4-body-fill" d="M35,34 C40,30 60,30 65,34 C72,46 70,68 64,82 L36,82 C30,68 28,46 35,34 Z" />
            <path className="v4-body-line" d="M42,82 L38,155 M58,82 L62,155" />
            {view === 'front' ? (
              <>
                <ellipse className="v4-body-hot" cx="41" cy="47" rx="8" ry="6" opacity="0.82" />
                <ellipse className="v4-body-hot" cx="59" cy="47" rx="8" ry="6" opacity="0.82" />
                <ellipse className="v4-body-hot" cx="50" cy="64" rx="7" ry="10" opacity="0.38" />
                <ellipse className="v4-body-hot" cx="44" cy="112" rx="8" ry="17" opacity="0.66" />
                <ellipse className="v4-body-hot" cx="56" cy="112" rx="8" ry="17" opacity="0.66" />
              </>
            ) : (
              <>
                <ellipse className="v4-body-hot" cx="35" cy="50" rx="6" ry="16" opacity="0.48" />
                <ellipse className="v4-body-hot" cx="65" cy="50" rx="6" ry="16" opacity="0.48" />
                <ellipse className="v4-body-hot" cx="50" cy="72" rx="11" ry="9" opacity="0.34" />
                <ellipse className="v4-body-hot" cx="42" cy="112" rx="8" ry="18" opacity="0.72" />
                <ellipse className="v4-body-hot" cx="58" cy="112" rx="8" ry="18" opacity="0.72" />
              </>
            )}
            <text x="50" y="166" textAnchor="middle" className="v4-body-label">{view === 'front' ? 'AVANT' : 'ARRIÈRE'}</text>
          </svg>
        ))}
      </div>
      <div className="v4-muscle-gauges">
        {groups.map(group => (
          <div key={group.label}>
            <span>{group.label}</span><em>{group.sets} séries</em>
            <i><b style={{ width: `${Math.min(100, group.sets / 16 * 100)}%` }} /></i>
          </div>
        ))}
      </div>
    </div>
  )
}

function NutritionDetail({ mealAdded, onAddMeal }: { mealAdded: boolean; onAddMeal: () => void }) {
  const target = 2200
  const consumed = mealAdded ? 1660 : 1040
  const remaining = target - consumed
  return (
    <>
      <div className="v4-calorie-hero">
        <CalorieRing consumed={consumed} target={target} remaining={remaining} />
        <div className="v4-calorie-compare"><TrendPill trend={mealAdded ? '+ 12 g de protéines' : '3 repas sur 4'} tone={mealAdded ? 'up' : 'flat'} /><span>{consumed} consommées · objectif 2 200 kcal</span></div>
        <p className="v4-detail-sentence">{mealAdded ? 'Votre déjeuner est noté. Le dîner peut rester léger, avec des protéines et des légumes.' : 'Le déjeuner n’est pas encore noté. Une photo suffit pour connaître votre marge ce soir.'}</p>
      </div>

      <div className="v4-macro-rings">
        <MacroRing label="Protéines" value={112} max={130} unit="g" color="#8A5CF0" />
        <MacroRing label="Glucides" value={186} max={240} unit="g" color="#E0B36A" />
        <MacroRing label="Lipides" value={58} max={70} unit="g" color="#8FA3D8" />
      </div>

      <WeekDots />

      <Hydration />

      <button type="button" className="v4-scan-card" onClick={onAddMeal}>
        <span className="v4-scan-icon"><Icon name="camera" size={22} /></span>
        <span><strong>Scanner mon repas</strong><em>Photographie et enregistre, l’estimation reste modifiable.</em></span>
        <U3Arrow size={14} />
      </button>

      <DetailSection title="Vos repas" hint="Estimation visible">
        <div className="v4-meal-timeline">
          {[
            { time: '07:40', name: 'Petit-déjeuner', detail: 'Yaourt, fruits, avoine', kcal: '420', gap: '± 10 %' },
            mealAdded
              ? { time: '12:30', name: 'Déjeuner', detail: 'Poulet, riz, légumes verts', kcal: '620', gap: '± 15 %' }
              : { time: '12:30', name: 'Déjeuner', detail: 'À compléter', kcal: '—', gap: 'À estimer' },
            { time: '16:30', name: 'Collation', detail: 'Amandes, pomme', kcal: '220', gap: '± 20 %' },
            { time: '19:45', name: 'Dîner', detail: 'Prévu · protéines et légumes', kcal: '—', gap: 'À composer' },
          ].map(meal => (
            <button type="button" key={meal.time} className={'v4-meal-row' + (meal.kcal === '—' ? ' is-missing' : '')} onClick={onAddMeal}>
              <span className="v4-meal-thumb" aria-hidden="true"><i /><b /></span>
              <span className="v4-meal-copy"><em>{meal.time}</em><strong>{meal.name}</strong><small>{meal.detail}</small></span>
              <span className="v4-meal-kcal"><strong>{meal.kcal}</strong>{meal.kcal !== '—' && <em>kcal</em>}<small>{meal.gap}</small></span>
            </button>
          ))}
        </div>
      </DetailSection>

      <div className="v4-detail-stats is-three">
        <DetailStat label="Fibres" value="28" unit="g" sub="Objectif 30 g" />
        <DetailStat label="Qualité" value="82" unit="/100" sub="Objectif 85" />
        <DetailStat label="Hydratation" value="1,5" unit="L" sub="Objectif 2 L" />
      </div>
    </>
  )
}

function CalorieRing({ consumed, target, remaining }: { consumed: number; target: number; remaining: number }) {
  const [shown, setShown] = useState(0)
  const progress = Math.min(1, consumed / target)
  const radius = 82
  const circumference = 2 * Math.PI * radius
  useEffect(() => {
    const frame = requestAnimationFrame(() => setShown(progress))
    return () => cancelAnimationFrame(frame)
  }, [progress])
  return (
    <div className="v4-calorie-ring" aria-label={`${remaining} kilocalories restantes sur un objectif de ${target} kilocalories`}>
      <svg viewBox="0 0 196 196" aria-hidden="true">
        <circle className="v4-calorie-track" cx="98" cy="98" r={radius} />
        <circle className="v4-calorie-value" cx="98" cy="98" r={radius} strokeDasharray={`${shown * circumference} ${circumference}`} />
      </svg>
      <span><em>restantes</em><strong>{remaining.toLocaleString('fr-FR')}</strong><small>kcal</small><span className="v4-calorie-objective">objectif {target.toLocaleString('fr-FR')} kcal</span></span>
    </div>
  )
}

function MacroRing({ label, value, max, unit, color }: { label: string; value: number; max: number; unit: string; color: string }) {
  const radius = 24
  const circumference = 2 * Math.PI * radius
  return (
    <div className="v4-macro-ring">
      <span className="v4-macro-circle">
        <svg viewBox="0 0 60 60" aria-hidden="true">
          <circle className="v4-macro-track" cx="30" cy="30" r={radius} />
          <circle className="v4-macro-value" cx="30" cy="30" r={radius} stroke={color} strokeDasharray={`${Math.min(1, value / max) * circumference} ${circumference}`} />
        </svg>
        <em>{Math.round(value / max * 100)} %</em>
      </span>
      <strong>{label}</strong>
      <span>{value} / {max} {unit}</span>
    </div>
  )
}

function WeekDots() {
  const days = ['L', 'M', 'M', 'J', 'V', 'S', 'D']
  return (
    <div className="v4-week-dots">
      <div className="v4-detail-section-head"><h3>Cette semaine</h3><em>5 jours sur 7</em></div>
      <div className="v4-week-dot-row">
        {days.map((day, index) => (
          <span key={day + index} className={'v4-week-dot' + (index < 5 ? ' is-on' : '') + (index === 4 ? ' is-today' : '')}>
            <i /><em>{day}</em>
          </span>
        ))}
      </div>
    </div>
  )
}

function Hydration() {
  const [glasses, setGlasses] = useState(6)
  const [goal, setGoal] = useState(2)
  const total = Math.round(goal / 0.25)
  const filled = Math.min(glasses, total)
  const toggle = (index: number) => {
    haptic('light')
    setGlasses(index + 1)
  }
  return (
    <div className="v4-hydration">
      <div className="v4-detail-section-head"><h3>Hydratation</h3><em>{Math.min(glasses * 0.25, goal).toLocaleString('fr-FR')} L sur {goal.toLocaleString('fr-FR')} L</em></div>
      <div className="v4-glass-row">
        {Array.from({ length: total }).map((_, index) => (
          <button key={index} type="button" className={'v4-glass' + (index < filled ? ' is-on' : '')} onClick={() => toggle(index)} aria-label={`${index + 1} verres`}>
            <i style={{ height: index < filled ? '68%' : '8%' }} />
          </button>
        ))}
      </div>
      <div className="v4-hydration-goal">
        <span>Un verre de 250 ml.</span>
        <label>Objectif
          <select value={goal} onChange={event => { haptic('select'); setGoal(Number(event.target.value)) }} aria-label="Objectif d’hydratation">
            <option value={1.5}>1,5 L</option>
            <option value={2}>2 L</option>
            <option value={2.5}>2,5 L</option>
          </select>
        </label>
      </div>
    </div>
  )
}

function SleepDetail() {
  return (
    <>
      <DetailHero label="Sommeil cette nuit" value="7 h 12" meta="23:18 → 06:30 · objectif 7 h 30" trend="+ 18 min" tone="up" />

      <div className="v4-readiness">
        <RingGauge value={74} />
        <div>
          <span className="u3-eyebrow">SCORE DE PRÉPARATION</span>
          <h3>Bien récupérée.</h3>
          <p>Un sommeil profond encore court, mais une nuit plus longue et un réveil plus léger.</p>
          <span className="v4-device-badge"><Icon name="watch" size={12} /> Apple Watch</span>
        </div>
      </div>

      <DetailSection title="Phases de la nuit" hint="7 h 12 de sommeil">
        <Hypnogram />
      </DetailSection>

      <DetailSection title="Régularité" hint="Cette semaine face à votre rythme idéal">
        <SleepRegularity />
      </DetailSection>

      <div className="v4-detail-stats is-four">
        <DetailStat label="HRV" value="58" unit="ms" sub="Objectif 60 ms" />
        <DetailStat label="FC repos" value="54" unit="bpm" sub="Objectif sous 56" />
        <DetailStat label="Respiration" value="14,5" unit="/min" sub="Objectif 14–16" />
        <DetailStat label="Température" value="+0,2" unit="°C" sub="Écart à votre base" />
      </div>

      <div className="v4-detail-stats is-four">
        <DetailStat label="Dette" value="42" unit="min" sub="Objectif sous 30" />
        <DetailStat label="Stress" value="Modéré" sub="Niveau 3 sur 5" />
        <DetailStat label="Humeur" value="4" unit="/5" sub="Échelle 1 à 5" />
        <DetailStat label="Énergie" value="66" unit="/100" sub="Objectif 70" />
      </div>

      <DetailSection title="Horloge corporelle" hint="Fenêtre idéale et réalité">
        <BodyClock />
      </DetailSection>
    </>
  )
}

function Hypnogram() {
  const phases = [0, 1, 2, 2, 3, 3, 2, 1, 1, 2, 3, 3, 2, 1, 0, 1, 2, 3, 2, 1, 2, 1, 0, 0]
  const colors = ['#E0607E', '#8A5CF0', '#8FA3D8', '#6A3FE0']
  return (
    <div className="v4-hypnogram-wrap">
      <div className="v4-hypno-labels"><span>Éveil</span><span>REM</span><span>Léger</span><span>Profond</span></div>
      <div className="v4-hypnogram" aria-label="Hypnogramme de la nuit">
        {phases.map((phase, index) => (
          <i key={index} style={{ gridColumn: index + 1, gridRow: phase + 1, background: colors[phase] }} />
        ))}
      </div>
      <div className="v4-hypno-axis"><span>23:18</span><span>03:00</span><span>06:30</span></div>
      <div className="v4-hypno-legend">
        {['Éveil', 'REM', 'Léger', 'Profond'].map((label, index) => <span key={label}><i style={{ background: colors[index] }} />{label}</span>)}
      </div>
    </div>
  )
}

function SleepRegularity() {
  const days = ['L', 'M', 'M', 'J', 'V', 'S', 'D']
  return (
    <div className="v4-regularity">
      <div className="v4-regularity-ideal"><span>Fenêtre idéale · 23:00 → 06:45</span></div>
      <div className="v4-regularity-days">
        {days.map((day, index) => (
          <div className="v4-regularity-day" key={day + index}>
            <em>{day}</em>
            <div className="v4-regularity-track">
              <span className="v4-regularity-window" />
              <i style={{ left: `${16 + (index % 3) * 2.5}%`, width: `${58 + (index % 4) * 2}%` }} />
            </div>
            <small>{index < 2 ? '23:12' : index === 2 ? '23:42' : '23:18'}</small>
          </div>
        ))}
      </div>
      <div className="v4-regularity-axis"><span>21:00</span><span>03:00</span><span>09:00</span></div>
    </div>
  )
}

function BodyClock() {
  return (
    <div className="v4-body-clock">
      <div className="v4-body-clock-scale"><span>21:00</span><span>00:00</span><span>03:00</span><span>06:00</span><span>09:00</span></div>
      <div className="v4-body-clock-track">
        <span className="v4-body-clock-ideal" style={{ left: '20%', width: '59%' }} />
        <span className="v4-body-clock-real" style={{ left: '25%', width: '61%' }} />
      </div>
      <div className="v4-body-clock-legend"><span><i className="is-ideal" />Fenêtre idéale</span><span><i className="is-real" />Votre nuit</span></div>
    </div>
  )
}

function CalmDetail() {
  return (
    <>
      <div className="v4-calm-detail-hero">
        <RingGauge value={68} />
        <div>
          <span className="u3-eyebrow">VOTRE CALME</span>
          <h3>Un calme qui se construit.</h3>
          <div className="v4-calm-compare"><TrendPill trend="+ 6 pts cette semaine" tone="up" /><span>Objectif 75</span></div>
          <p>Ce score rassemble votre calme ressenti, votre sommeil et votre énergie.</p>
        </div>
      </div>

      <div className="v4-component-list is-detail">
        {CALM_PARTS.map(pillar => (
          <div key={pillar.id} className="v4-component-row">
            <span><i style={{ background: pillar.tint }} />{pillar.label}</span>
            <i className="v4-component-track"><b style={{ width: `${pillar.value}%`, background: pillar.tint }} /></i>
            <em>{pillar.value}</em>
          </div>
        ))}
      </div>

      <div className="v4-detail-stats is-three">
        <DetailStat label="Stress" value="Modéré" sub="Niveau 3 sur 5" />
        <DetailStat label="Humeur" value="4" unit="/5" sub="Échelle 1 à 5" />
        <DetailStat label="Énergie" value="66" unit="/100" sub="Objectif 70" />
      </div>

      <BreathingCard />
    </>
  )
}

function BreathingCard() {
  const [active, setActive] = useState(false)
  return (
    <div className={'v4-breathing-card' + (active ? ' is-active' : '')}>
      <span className="v4-breathing-orb" aria-hidden="true" />
      <div>
        <span className="u3-eyebrow">RESPIRATION</span>
        <h3>{active ? 'Suivez le souffle.' : 'Trois minutes pour redescendre.'}</h3>
        <p>{active ? 'Inspirez quand l’orbe grandit, expirez quand il ralentit.' : 'Une pause lente, sans écran, avant de passer à la suite.'}</p>
        <button type="button" className="u3-btn is-secondary" onClick={() => { haptic('light'); setActive(value => !value) }}>
          {active ? 'Arrêter' : 'Commencer'}
        </button>
      </div>
    </div>
  )
}

function DevelopmentDetail({ onOpenCarnet }: { onOpenCarnet: () => void }) {
  return (
    <>
      <DetailHero label="Habitudes cette semaine" value="4 / 5" meta="Objectif 5 sur 7 · série en cours 6 jours" trend="+ 1" tone="up" />

      <DetailSection title="La semaine" hint="Une case à la fois">
        <div className="v4-habit-week">
          {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((day, index) => (
            <span key={day + index} className={'v4-habit-day' + (index < 4 ? ' is-on' : '')} style={{ transitionDelay: `${index * 25}ms` }}>
              <i>{index < 4 ? <U3Check size={12} /> : ''}</i><em>{day}</em>
            </span>
          ))}
        </div>
        <p className="v4-detail-note">20 min de marche, lundi, mardi, mercredi et jeudi. Rien à rattraper.</p>
      </DetailSection>

      <div className="v4-streak-card">
        <span><Icon name="sun" size={18} /></span>
        <div><strong>6 jours de suite</strong><em>Votre rythme, pas une série à défendre.</em></div>
      </div>

      <div className="v4-locked-context">
        <span className="v4-locked-icon"><Icon name="lock" size={16} /></span>
        <div><span className="u3-eyebrow">HUMEUR ET CONTEXTE</span><strong>Associations dans 18 jours</strong><p>Encore 18 jours de notes pour relier un ressenti à son contexte, sans jamais conclure trop vite.</p></div>
      </div>

      <button type="button" className="v4-detail-action" onClick={onOpenCarnet}>
        Ouvrir mon évolution <U3Arrow size={14} />
      </button>
    </>
  )
}

function WeightDetail({ onOpenCarnet }: { onOpenCarnet: () => void }) {
  return (
    <>
      <DetailHero label="Poids lissé" value="72,4" unit="kg" meta="Tendance 7 jours · objectif 68 kg" trend="− 0,6 kg / 7 j" tone="up" />
      <span className="v4-device-badge"><Icon name="scale" size={12} /> Balance connectée · Withings</span>

      <DetailSection title="Tendance" hint="Jamais le bruit du jour">
        <WeightChart />
      </DetailSection>

      <div className="v4-composition-blocks">
        <div><span>Masse grasse</span><strong>18,4<em>%</em></strong><small>Objectif 17 % · − 0,6 pt</small></div>
        <div><span>Masse musculaire</span><strong>31,8<em>kg</em></strong><small>Objectif 32,5 kg · + 0,2 kg</small></div>
      </div>

      <div className="v4-before-after-cols">
        <div><span>Poids</span><strong>75,8 → 72,4</strong></div>
        <div><span>Masse grasse</span><strong>20,8 → 18,4 %</strong></div>
        <div><span>Masse musculaire</span><strong>31,2 → 31,8 kg</strong></div>
      </div>

      <DetailSection title="Mensurations" hint="Cette semaine">
        <div className="v4-detail-stats is-three">
          <DetailStat label="Tour de taille" value="78" unit="cm" sub="Objectif 75 cm" />
          <DetailStat label="Hanches" value="96" unit="cm" sub="Objectif 94 cm" />
          <DetailStat label="Poitrine" value="98" unit="cm" sub="Objectif 96 cm" />
        </div>
      </DetailSection>

      <DetailSection title="Avant / après" hint="Même cadrage, même lumière">
        <BeforeAfter onOpenCarnet={onOpenCarnet} />
      </DetailSection>

      <DetailSection title="Progression vers l’objectif" hint="68 kg">
        <Cascade />
      </DetailSection>
    </>
  )
}

function WeightChart() {
  const raw = [75.8, 75.5, 75.6, 75.1, 74.8, 74.9, 74.5, 74.2, 74.0, 73.6, 73.4, 72.8, 72.4]
  const points = raw.map((value, index) => `${4 + index * 26},${16 + (value - 72) * 17}`).join(' ')
  const smooth = raw.filter((_, index) => index % 2 === 0).map((value, index) => `${4 + index * 52},${16 + (value - 72) * 17}`).join(' ')
  return (
    <div className="v4-chart-card">
      <svg className="v4-chart" viewBox="0 0 320 126" role="img" aria-label="Tendance lissée du poids sur sept jours">
        <g className="v4-chart-grid"><line x1="0" y1="30" x2="320" y2="30" /><line x1="0" y1="70" x2="320" y2="70" /><line x1="0" y1="110" x2="320" y2="110" /></g>
        <polyline className="v4-chart-raw" points={points} />
        <polyline className="v4-chart-line" points={smooth} />
        {raw.map((value, index) => <circle key={index} className="v4-chart-raw-dot" cx={4 + index * 26} cy={16 + (value - 72) * 17} r="2" />)}
        <circle className="v4-chart-dot" cx={316} cy={16 + (72.4 - 72) * 17} r="4" />
      </svg>
      <div className="v4-chart-axis"><span>il y a 13 jours</span><span>objectif 68 kg</span><span>aujourd’hui</span></div>
    </div>
  )
}

function BeforeAfter({ onOpenCarnet }: { onOpenCarnet: () => void }) {
  const [split, setSplit] = useState(52)
  return (
    <div className="v4-before-after">
      <div className="v4-ba-stage">
        <div className="v4-ba-frame is-before" style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}>
          <span className="v4-ba-silhouette is-before" />
          <em>9 juin</em>
        </div>
        <div className="v4-ba-frame is-after">
          <span className="v4-ba-silhouette is-after" />
          <em>Aujourd’hui</em>
        </div>
        <span className="v4-ba-divider" style={{ left: `${split}%` }} />
      </div>
      <input type="range" min="8" max="92" value={split} onChange={event => setSplit(Number(event.target.value))} aria-label="Comparer avant et après" />
      <div className="v4-ba-foot"><span><Icon name="lock" size={12} /> Privé par défaut</span><button type="button" onClick={onOpenCarnet}>Gérer mes photos</button></div>
      <p>Même cadrage, même tenue, même lumière. Une phrase vécue, pas un discours de transformation parfaite.</p>
    </div>
  )
}

function Cascade() {
  const weeks = [0.4, 0.5, 0.6, 0.4, 0.5, 0.6, 0.4, 0.5, 0.5]
  return (
    <div className="v4-cascade">
      <div className="v4-cascade-head"><strong>− 4,4 kg</strong><span>sur 7,8 kg visés</span></div>
      <div className="v4-cascade-bars">
        {weeks.map((value, index) => <i key={index} style={{ height: `${value / 0.6 * 100}%` }}><em>S{index + 1}</em></i>)}
      </div>
      <div className="v4-cascade-track"><b style={{ width: '56%' }} /></div>
      <p>Chaque semaine compte, même quand la balance bouge peu.</p>
    </div>
  )
}

function MealSheet({ added, onClose, onAdd, onSeeJournal }: {
  added: boolean
  onClose: () => void
  onAdd: () => void
  onSeeJournal: () => void
}) {
  const [state, setState] = useState<'idle' | 'analyzing' | 'done'>(added ? 'done' : 'idle')
  const [kcal, setKcal] = useState(620)

  return (
    <ImmersiveSheet
      eyebrow="JOURNAL DU JOUR"
      title="Le repas de midi"
      onClose={onClose}
    >
      <span className="v4-photo-caption"><Icon name="camera" size={13} /> Analyse de l’assiette</span>

      {state === 'idle' && (
        <>
          <p className="u3-sheet-sub">Bol de quinoa, saumon, avocat. Une assiette simple, à analyser pour compléter votre équilibre du jour.</p>
          <button type="button" className="u3-btn u3-sheet-btn" onClick={() => setState('analyzing')}>
            <Icon name="camera" size={18} /> Estimer mon assiette
          </button>
        </>
      )}

      {state === 'analyzing' && (
        <div className="u3-analyzing">
          <span className="u3-analyzing-ico"><Icon name="camera" size={24} /></span>
          <p>Estimation de votre assiette…</p>
          <span>Calories, macronutriments, équilibre.</span>
        </div>
      )}

      {state === 'done' && (
        <>
          <div className="v4-meal-hero">
            <span className="u3-eyebrow">VOTRE ASSIETTE</span>
            <strong>{kcal}<em>kcal</em></strong>
            <span>38 g de protéines · 9 g de fibres</span>
          </div>
          <div className="v4-meal-adjust">
            <span>Estimation modifiable · ± 15 %</span>
            <div>
              <button type="button" onClick={() => { haptic('light'); setKcal(value => Math.max(100, value - 20)) }} aria-label="Retirer vingt kilocalories">− 20</button>
              <button type="button" onClick={() => { haptic('light'); setKcal(value => value + 20) }} aria-label="Ajouter vingt kilocalories">+ 20</button>
            </div>
          </div>
          <p className="u3-sheet-sub">Bonne densité en protéines et en fibres. Le dîner peut rester léger, avec des légumes verts.</p>
          <button type="button" className="u3-btn u3-sheet-btn" onClick={added ? onSeeJournal : onAdd}>
            {added ? 'Voir mon évolution' : 'Ajouter à mon évolution'}
          </button>
        </>
      )}

      {state === 'analyzing' && <AnalyzeTimer onDone={() => setState('done')} />}
    </ImmersiveSheet>
  )
}

function AnalyzeTimer({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, 1100)
    return () => clearTimeout(t)
  }, [onDone])
  return null
}

function MetricSheet({ metric, onClose, onAction }: { metric: Metric; onClose: () => void; onAction: (m: Metric) => void }) {
  return (
    <Sheet onClose={onClose} label={metric.label}>
      <SheetHead eyebrow="VOTRE MÉTRIQUE" title={metric.label} onClose={onClose} />
      <div className="u3-metric-detail">
        <span className="u3-metric-detail-value">{metric.value}{metric.unit && <em>{metric.unit}</em>}</span>
        <span className={'u3-trend is-' + metric.tone}>{metric.tone === 'down' ? '↘' : metric.tone === 'up' ? '↗' : '·'} {metric.trend}</span>
      </div>
      <div className="u3-metric-read">
        <div className="u3-metric-read-head">
          <span>Début de semaine</span>
          <span>Aujourd’hui</span>
        </div>
        <div className="u3-metric-read-track">
          <i style={{ width: `${metricReadPercent(metric.spark)}%` }} />
          <b style={{ left: `${metricReadPercent(metric.spark)}%` }} />
        </div>
        <p>{metric.insight}</p>
      </div>
      <p className="u3-source"><Icon name="activity" size={12} /> {metric.source}</p>
      <button type="button" className="u3-btn u3-sheet-btn" onClick={() => onAction(metric)}>
        {metric.action} <U3Arrow />
      </button>
    </Sheet>
  )
}

function RadarSheet({ axes, onClose, onRoutine }: { axes: RadarAxis[]; onClose: () => void; onRoutine: () => void }) {
  return (
    <Sheet onClose={onClose} label="Bilan du mois">
      <SheetHead eyebrow="BILAN MENSUEL" title="Votre mois en un regard" onClose={onClose} />
      <p className="u3-sheet-sub">Sur le mois, votre forme s’est déplacée vers plus de régularité. Le calme reste le point à soutenir.</p>
      <div className="u3-radar-sheet-chart"><U3Radar axes={axes} size={290} priority={0} /></div>
      <div className="u3-radar-rows">
        <div><span>Sommeil</span><strong>7 h 12</strong><em>+18 min</em></div>
        <div><span>Calme</span><strong>Modéré</strong><em>−8 %</em></div>
        <div><span>Énergie</span><strong>66 / 100</strong><em>stable</em></div>
      </div>
      <p className="u3-sheet-sub">Le sommeil est le levier le plus direct cette semaine. Une routine courte et régulière suffit pour voir une différence.</p>
      <button type="button" className="u3-btn u3-sheet-btn" onClick={onRoutine}>
        Lancer ma routine du soir
      </button>
    </Sheet>
  )
}

function SettingsSheet({
  domains, theme, shares, tandems, onToggleDomain, onTheme, onRevoke, onToggleTandem, onClose, onExit,
}: {
  domains: V3Domain[]
  theme: 'dark' | 'light'
  shares: CoacheeShare[]
  tandems: { id: string; studentName: string; coachNames: string[]; active: boolean; studentConsent: boolean; since: string }[]
  onToggleDomain: (d: V3Domain) => void
  onTheme: (t: 'dark' | 'light') => void
  onRevoke: (coachId: string) => void
  onToggleTandem: (id: string, active: boolean) => void
  onClose: () => void
  onExit: () => void
}) {
  return (
    <Sheet onClose={onClose} label="Réglages">
      <SheetHead eyebrow="VOTRE ESPACE" title="Réglages" onClose={onClose} />

      <div className="u3-setting-section">
        <span className="u3-field-label">Vos domaines</span>
        {DOMAINS.map(d => {
          const on = domains.includes(d.id)
          return (
            <button key={d.id} type="button" className="u3-setting-row" onClick={() => onToggleDomain(d.id)} role="switch" aria-checked={on}>
              <span className="u3-setting-ico"><Icon name={d.icon} size={17} /></span>
              <span><strong>{d.label}</strong><em>{d.desc}</em></span>
              <span className={'u3-switch' + (on ? ' is-on' : '')} aria-hidden><i /></span>
            </button>
          )
        })}
      </div>

      <div className="u3-setting-section">
        <span className="u3-field-label">Apparence</span>
        <div className="u3-seg" role="group" aria-label="Apparence">
          <button type="button" className={theme === 'dark' ? 'is-on' : ''} onClick={() => onTheme('dark')}>Sombre</button>
          <button type="button" className={theme === 'light' ? 'is-on' : ''} onClick={() => onTheme('light')}>Clair</button>
        </div>
        <p className="u3-soft-note">La charte s’adapte aux deux ambiances, sans perdre en contraste.</p>
      </div>

      <div className="u3-setting-section u3-shares-section">
        <span className="u3-field-label">Mes partages</span>
        <p className="u3-soft-note u3-shares-lead">Coach par coach, donnée par donnée. Couper un lien ne touche pas aux autres.</p>
        {shares.length > 0 ? shares.map(share => {
          const coachName = COACH_BY_ID.get(share.coachId)?.name ?? 'Votre coach'
          return (
            <div key={share.coachId} className="u3-share-card">
              <div className="u3-share-card-head">
                <span><Icon name="eye" size={16} /></span>
                <p><strong>{coachName}</strong><em>{share.goal}</em></p>
                <button type="button" className="u3-link is-danger" onClick={() => onRevoke(share.coachId)}>Révoquer</button>
              </div>
              <div className="u3-share-metrics">
                {share.metrics.map(m => (
                  <span key={m.key} className="u3-share-chip">{m.label}<strong>{m.value}</strong></span>
                ))}
              </div>
              <p className="u3-share-scope">Ce coach ne voit que ces données. Pas le dossier complet.</p>
            </div>
          )
        }) : (
          <p className="u3-soft-note">Aucun partage actif. Vous pouvez en activer un lors de votre prochaine réservation.</p>
        )}
      </div>

      <div className="u3-setting-section">
        <span className="u3-field-label">Mes tandems</span>
        {tandems.length > 0 ? tandems.map(tandem => (
          <div key={tandem.id} className={'u3-tandem-row' + (tandem.active ? ' is-on' : '')}>
            <span className="u3-setting-ico"><Icon name="users" size={17} /></span>
            <span className="u3-tandem-copy">
              <strong>{tandem.coachNames.join(' + ')}</strong>
              <em>{tandem.active ? `Espace ouvert · ${tandem.studentName}` : tandem.studentConsent ? 'En pause · archives conservées' : 'Validation en attente'}</em>
            </span>
            <button type="button" className={'u3-tandem-btn' + (tandem.active ? ' is-danger' : '')} onClick={() => onToggleTandem(tandem.id, !tandem.active)}>
              {tandem.active ? 'Couper' : 'Réouvrir'}
            </button>
          </div>
        )) : (
          <p className="u3-soft-note">Aucun tandem. Vos coachs ne se coordonnent que si vous l’acceptez.</p>
        )}
        <p className="u3-soft-note">Vous restez le point de contrôle : ouvrir ou couper ne prévient que les coachs concernés.</p>
      </div>

      <button type="button" className="u3-exit" onClick={onExit}>Quitter l’espace</button>
    </Sheet>
  )
}

function SessionSheet({ booking, coach, onClose, onOpenCoach, onCancel }: {
  booking: CoacheeBooking
  coach: U3Coach
  onClose: () => void
  onOpenCoach: () => void
  onCancel: () => void
}) {
  return (
    <ImmersiveSheet
      image={coach.photo}
      alt={coach.name}
      eyebrow="PROCHAINE SÉANCE"
      title={"Avec " + firstName(coach.name)}
      onClose={onClose}
    >
      <div className="v4-session-meta">
        <strong>{dateLabel(booking.date)} · {booking.time}</strong>
        <span>{MODALITY_LABEL[booking.modality]} · {FORMAT_LABEL[booking.format]} · {booking.price} €</span>
      </div>
      <p className="u3-sheet-sub">La séance est confirmée. Un rappel vous sera envoyé 24 h avant. Vous pouvez retrouver {firstName(coach.name)} dans vos messages.</p>
      {booking.modality === 'presentiel' ? (
        <button type="button" className="u3-session-address" onClick={() => window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(booking.address ?? `${coach.city} · Studio EVOL`)}`, '_blank', 'noopener,noreferrer')}>
          <span className="u3-session-pin"><Icon name="pin" size={15} /></span>
          <span><strong>{booking.address ?? `${coach.city} · Studio EVOL`}</strong><em>Ouvrir dans le plan</em></span>
          <U3Arrow size={13} />
        </button>
      ) : booking.modality === 'visio' ? (
        <button type="button" className="u3-btn u3-sheet-btn" onClick={() => window.open(`https://meet.jit.si/evol-${booking.id}`, '_blank', 'noopener,noreferrer')}>
          Rejoindre la visio <U3Arrow />
        </button>
      ) : (
        <p className="u3-soft-note">Votre coach vous appellera à l’heure prévue. Vérifiez que votre téléphone est joignable.</p>
      )}
      <button type="button" className="u3-btn u3-sheet-btn is-secondary" onClick={onOpenCoach}>
        Voir le profil de {firstName(coach.name)}
      </button>
      <button type="button" className="u3-btn is-ghost u3-sheet-quiet" onClick={onClose}>Fermer</button>
      <button type="button" className="u3-link u3-cancel-link" onClick={onCancel}>Annuler la séance</button>
    </ImmersiveSheet>
  )
}

function PaymentSheet({ coach, slot, paying, onPay, onClose }: {
  coach: U3Coach
  slot: U3Slot
  paying: boolean
  onPay: () => void
  onClose: () => void
}) {
  return (
    <Sheet onClose={onClose} label="Paiement">
      <SheetHead eyebrow="PAIEMENT SÉCURISÉ" title="Confirmer la séance" onClose={onClose} />

      <div className="u3-pay-summary">
        <img src={coach.photo} alt="" />
        <span><strong>{coach.name}</strong><em>{slot.day} · {slot.time}</em><em>{MODALITY_LABEL[slot.modality]} · {FORMAT_LABEL[slot.format]}</em></span>
      </div>

      <div className="u3-card-row">
        <span className="u3-card-ico"><Icon name="card" size={18} /></span>
        <span><strong>Visa ···· 4242</strong><em>Carte enregistrée</em></span>
        <span className="u3-card-edit">Modifier</span>
      </div>

      <div className="u3-pay-total"><span>Total</span><strong>{slot.price} €</strong></div>
      <p className="u3-pay-note">Dont {Math.round(slot.price * 0.18)} € de frais de service. Annulation gratuite jusqu’à 24 h avant.</p>

      <button type="button" className="u3-btn u3-sheet-btn" onClick={onPay} disabled={paying}>
        {paying ? 'Paiement en cours…' : `Payer ${slot.price} €`} {!paying && <U3Arrow />}
      </button>
      <p className="u3-stripe"><Icon name="lock" size={11} /> Paiement sécurisé par Stripe Connect.</p>
    </Sheet>
  )
}
