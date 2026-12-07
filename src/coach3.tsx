import { useEffect, useRef, useState, type ReactNode, type UIEvent } from 'react'
import { Icon } from './Icon'
import { useStore, type CoacheeBooking, type CoacheeShare } from './store'
import { haptic } from './haptics'
import { COACHES, type Coach } from './data'
import { U3Arrow, U3Check, U3Radar, type RadarAxis } from './design3'
import { XP_CATEGORIES, XP_SEEDS, XP_USER, kmBetween, type XPCategory } from './xpCoaches'
import { CoachMap, type MapFocus } from './CoachMap'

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
type HomePane = 'today' | 'metrics' | 'balance'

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

const DOMAIN_ICON: Record<V3Domain, string> = {
  sport: 'dumbbell', nutrition: 'utensils', 'bien-etre': 'leaf', developpement: 'target',
}

const GOALS = [
  { title: 'Perdre du poids', icon: 'scale', desc: 'Une progression douce, sans régime brutal.' },
  { title: 'Me remettre au sport', icon: 'activity', desc: 'Reprendre le mouvement à votre rythme.' },
  { title: 'Mieux dormir', icon: 'moon', desc: 'Un sommeil plus régulier, des réveils plus légers.' },
  { title: 'Gérer mon stress', icon: 'leaf', desc: 'Des outils simples pour retrouver du calme.' },
  { title: 'Prendre du muscle', icon: 'dumbbell', desc: 'De la force utile, sans pression.' },
]

const DOMAIN_LABEL: Record<V3Domain, string> = {
  sport: 'Sport',
  nutrition: 'Nutrition',
  'bien-etre': 'Bien-être',
  developpement: 'Développement',
}

const FORMAT_LABEL: Record<SlotFormat, string> = { prive: 'Privé', groupe: 'Groupe' }
const MODALITY_LABEL: Record<Modality, string> = { visio: 'Visio', presentiel: 'Présentiel', appel: 'Appel' }
const XP_RADII = [1, 3, 5, 10, 15, 25, 50, 150, 400, 800]

const RADAR_LABELS = ['Sommeil', 'Nutrition', 'Mouvement', 'Calme', 'Énergie']

const TRANSFORM_BEFORE = 'https://images.unsplash.com/photo-1518611012118-696072aa579a?w=900&q=80&auto=format&fit=crop'
const TRANSFORM_AFTER = 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=900&q=80&auto=format&fit=crop'

const QUOTES = [
  { text: 'La régularité bat l’intensité.', author: 'Camille, coach course' },
  { text: 'Un petit pas compte, surtout les jours sans.', author: 'Nadia, coach renforcement' },
  { text: 'Respirer avant d’accélérer.', author: 'Claire, coach bien-être' },
]

const BALANCE_PILLARS: BalancePillar[] = [
  { id: 'calm', label: 'Calme', value: 62, delta: -8, tint: '#8E9BE8', factors: ['Stress modéré le soir', 'Respiration pratiquée 3 soirs'], action: 'Faire un check-in' },
  { id: 'nutrition', label: 'Nutrition', value: 80, delta: 6, tint: '#D8A46A', factors: ['4 repas consignés sur 5', 'Protéines au niveau de l’objectif'], action: 'Ajouter un repas' },
  { id: 'sleep', label: 'Sommeil', value: 72, delta: 4, tint: '#8FA3D8', factors: ['7 h 12 en moyenne', 'Réveil nocturne à 3 h'], action: 'Voir ma routine du soir' },
  { id: 'energy', label: 'Énergie', value: 70, delta: 3, tint: '#E0B36A', factors: ['Bonne énergie le matin', 'Baisse après 15 h'], action: 'Noter mon énergie' },
  { id: 'movement', label: 'Mouvement', value: 74, delta: -2, tint: '#7FB49A', factors: ['42 min d’activité', '3 séances cette semaine'], action: 'Voir ma séance' },
].sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))

const BALANCE_COACHES = [
  { id: 'camille', name: 'Camille', pillars: ['movement', 'energy'], tandem: 'Camille & Élodie' },
  { id: 'sofiane', name: 'Sofiane', pillars: ['movement'] },
  { id: 'elodie-marchand', name: 'Élodie', pillars: ['nutrition'], tandem: 'Camille & Élodie' },
  { id: 'thomas-lefevre', name: 'Thomas', pillars: ['sleep', 'energy'] },
]

const INITIAL_JOURNAL: JournalEntry[] = [
  { id: 'j1', date: 'Aujourd’hui', time: '07:40', kind: 'Humeur', title: 'Réveil · énergie 4/5', note: 'Nuit correcte, envie de bouger.' },
  { id: 'j2', date: 'Aujourd’hui', time: '12:30', kind: 'Repas', title: 'Déjeuner · assiette équilibrée', note: 'Poulet, riz, légumes verts.' },
]

function overviewMetrics(mealAdded: boolean): Metric[] {
  return [
    {
      key: 'sleep', domain: 'bien-etre', label: 'Sommeil', value: '7 h 12', trend: '+18 min', tone: 'up',
      icon: 'moon', source: 'Apple Watch', insight: 'Votre nuit est plus longue que la semaine dernière, mais encore fragmentée.',
      action: 'Voir ma routine du soir', spark: [58, 62, 55, 68, 64, 72, 78],
    },
    {
      key: 'nutrition', domain: 'nutrition', label: 'Nutrition', value: mealAdded ? '2 460' : '1 840', unit: 'kcal',
      trend: mealAdded ? '4 repas' : '3 repas', tone: 'flat', icon: 'utensils', source: 'Analyse de la photo',
      insight: mealAdded ? 'Le déjeuner ajouté équilibre bien la journée. Les protéines sont au niveau.' : 'Le déjeuner n’est pas encore analysé. Une photo suffit à compléter la journée.',
      action: mealAdded ? 'Voir mon journal' : 'Ajouter le repas de midi', spark: [52, 58, 61, 60, 66, 70, mealAdded ? 84 : 76],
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
  ]
}

const SPORT_METRICS: Metric[] = [
  {
    key: 'sessions', domain: 'sport', label: 'Séances', value: '3', unit: '/ 4', trend: 'Cette semaine', tone: 'flat',
    icon: 'dumbbell', source: 'Votre programme', insight: 'Encore une séance pour boucler la semaine. La récupération est bonne.',
    action: 'Planifier ma séance', spark: [1, 0, 1, 1, 0, 0, 0],
  },
  {
    key: 'volume', domain: 'sport', label: 'Volume', value: '2 h 45', trend: '+25 min', tone: 'up',
    icon: 'activity', source: 'Séances EVOL', insight: 'Le volume augmente sans douleur. Gardez ce rythme progressif.',
    action: 'Voir mes séances', spark: [22, 30, 18, 26, 35, 28, 32],
  },
  {
    key: 'regularity', domain: 'sport', label: 'Régularité', value: '4', unit: '/ 5', trend: 'Stable', tone: 'flat',
    icon: 'calendar', source: '4 dernières semaines', insight: 'Votre meilleure régularité depuis le début du suivi.',
    action: 'Voir mon calendrier', spark: [3, 4, 3, 2, 4, 3, 4],
  },
  {
    key: 'recovery', domain: 'sport', label: 'Récupération', value: '7 h 40', trend: '+22 min', tone: 'up',
    icon: 'moon', source: 'Apple Watch', insight: 'Le sommeil soutient la charge. Une journée plus légère demain serait utile.',
    action: 'Voir ma routine', spark: [56, 58, 61, 60, 64, 68, 72],
  },
]

const NUTRITION_METRICS = (mealAdded: boolean): Metric[] => [
  {
    key: 'meals', domain: 'nutrition', label: 'Repas analysés', value: mealAdded ? '4' : '3', unit: '/ 4', trend: 'Aujourd’hui', tone: 'flat',
    icon: 'utensils', source: 'Analyse de la photo', insight: mealAdded ? 'Le déjeuner est ajouté. La journée est équilibrée.' : 'Il manque le déjeuner pour compléter votre journal.',
    action: mealAdded ? 'Voir mon journal' : 'Ajouter le repas de midi', spark: [2, 3, 3, 2, 3, 3, mealAdded ? 4 : 3],
  },
  {
    key: 'calories', domain: 'nutrition', label: 'Calories', value: mealAdded ? '2 460' : '1 840', unit: 'kcal', trend: 'Équilibré', tone: 'flat',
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

const DEV_METRICS: Metric[] = [
  {
    key: 'habits', domain: 'developpement', label: 'Habitudes', value: '5', unit: '/ 7', trend: 'Cette semaine', tone: 'flat',
    icon: 'check', source: 'Votre journal', insight: 'Deux habitudes ont été manquées le week-end. Un rappel doux peut suffire.',
    action: 'Voir mes habitudes', spark: [4, 5, 5, 4, 5, 3, 5],
  },
  {
    key: 'regularity', domain: 'developpement', label: 'Régularité', value: '14', unit: 'j', trend: 'Série en cours', tone: 'up',
    icon: 'calendar', source: 'Votre journal', insight: 'Quatorze jours de suite. C’est le bon moment pour ancrer une deuxième habitude.',
    action: 'Voir ma série', spark: [8, 9, 10, 10, 11, 12, 14],
  },
  {
    key: 'mood', domain: 'developpement', label: 'Humeur', value: 'Positive', trend: '+1 cran', tone: 'up',
    icon: 'sun', source: 'Check-in du soir', insight: 'Les journées avec une marche matinale sont vos meilleures.',
    action: 'Voir mon journal', spark: [48, 55, 58, 54, 62, 68, 72],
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

function domainMetrics(domain: V3Domain, mealAdded: boolean): Metric[] {
  if (domain === 'sport') return SPORT_METRICS
  if (domain === 'nutrition') return NUTRITION_METRICS(mealAdded)
  if (domain === 'bien-etre') return WELLNESS_METRICS
  return DEV_METRICS
}

function uniqueFormats(slots: U3Slot[]): Modality[] {
  return [...new Set(slots.map(s => s.modality))]
}

const U3_COACHES: U3Coach[] = XP_SEEDS.map(seed => {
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

export function CoacheeApp({ onExit, onOpenCoach }: { onExit: () => void; onOpenCoach: () => void }) {
  const {
    name, setName, theme, setTheme,
    coacheeShares, setCoacheeShares, coacheeBooking, setCoacheeBooking,
    coacheeTandems, setCoacheeTandems, coachOpen,
  } = useStore()

  const [step, setStep] = useState<Step>('onboarding')
  const [onboardStep, setOnboardStep] = useState(0)
  const [onboardMode, setOnboardMode] = useState<'solo' | 'coach' | null>(null)
  const [userName, setUserName] = useState(name || 'Alex')
  const [goal, setGoal] = useState('')
  const [goals, setGoals] = useState<string[]>([])
  const [domains, setDomains] = useState<V3Domain[]>([])
  const [explorerCategory, setExplorerCategory] = useState<'all' | XPCategory>('all')
  const [explorerFormat, setExplorerFormat] = useState<'all' | Modality>('all')
  const [maxPrice, setMaxPrice] = useState(999)
  const [availableOnly, setAvailableOnly] = useState(false)
  const [explorerView, setExplorerView] = useState<'map' | 'list'>('map')
  const [explorerSort, setExplorerSort] = useState<'distance' | 'price' | 'availability'>('distance')
  const [explorerPick, setExplorerPick] = useState<string | null>(null)
  const [explorerRadius, setExplorerRadius] = useState(0)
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
  const [homePane, setHomePane] = useState<HomePane>('today')
  const [balanceCoach, setBalanceCoach] = useState<string | null>(null)
  const [balanceOpen, setBalanceOpen] = useState<BalancePillar | null>(null)
  const [journal, setJournal] = useState<JournalEntry[]>(INITIAL_JOURNAL)
  const [cameraOpen, setCameraOpen] = useState(false)
  const [capturePhoto, setCapturePhoto] = useState<string | null>(null)
  const photoInputRef = useRef<HTMLInputElement>(null)

  const displayName = userName || name || 'Alex'
  const currentBooking = coacheeBooking
  const currentBookingCoach = currentBooking ? U3_COACHES.find(c => c.id === currentBooking.coachId) ?? null : null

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

  const chooseOnboardMode = (mode: 'solo' | 'coach') => {
    haptic('select')
    setOnboardMode(mode)
    setOnboardStep(3)
  }

  const startAfterOnboarding = () => {
    haptic('success')
    setName(userName.trim() || 'Alex')
    setStep('home')
  }

  const toggleGoal = (title: string) => {
    haptic('select')
    const next = goals.includes(title) ? goals.filter(g => g !== title) : [...goals, title]
    setGoals(next)
    setGoal(next[0] ?? '')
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
    setPickedSlot(c.u3Slots[0] ?? null)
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
      { id: `j-meal-${Date.now()}`, date: 'Aujourd’hui', time: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }), kind: 'Repas', title: 'Déjeuner ajouté · photo analysée', note: 'Estimation modifiable dans le carnet.' },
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
      pushJournal('Repas', title ?? 'Repas ajouté · photo analysée', note ?? 'Estimation modifiable dans le carnet.')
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
    setNotice(kind === 'Transformation' ? 'Photo gardée dans votre carnet privé.' : 'Ajouté à votre journée.')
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

  const radiusKm = XP_RADII[explorerRadius]
  const matchedCoaches = U3_COACHES
    .filter(c =>
      (coachOpen || c.id !== 'camille') &&
      (explorerCategory === 'all' || c.xpCategory === explorerCategory) &&
      (explorerFormat === 'all' || c.u3Formats.includes(explorerFormat)) &&
      c.price <= maxPrice &&
      (!availableOnly || c.available),
    )
    .sort((a, b) => {
      if (explorerSort === 'price') return a.price - b.price || a.xpDistance - b.xpDistance
      if (explorerSort === 'availability') {
        const aNext = `${a.u3Slots[0]?.date ?? '9999'}T${a.u3Slots[0]?.time ?? '00:00'}`
        const bNext = `${b.u3Slots[0]?.date ?? '9999'}T${b.u3Slots[0]?.time ?? '00:00'}`
        return aNext.localeCompare(bNext) || a.xpDistance - b.xpDistance
      }
      return a.xpDistance - b.xpDistance
    })
  const filteredCoaches = matchedCoaches.filter(c => c.xpDistance <= radiusKm)

  const bookingSlots = coach ? coach.u3Slots.filter(s => bookingFormat === 'all' || s.modality === bookingFormat) : []
  const bookingFormats = coach ? uniqueFormats(coach.u3Slots) : []

  const overview = overviewMetrics(mealAdded)
  const axes = radarAxes(mealAdded)

  const showNav = step === 'home' || step === 'carnet' || step === 'explorer' || step === 'messages' || step === 'profile'

  const sessionBooking = confirmedBooking ?? currentBooking
  const sessionCoach = sessionBooking ? U3_COACHES.find(c => c.id === sessionBooking.coachId) ?? null : null

  const sessionAddress = currentBooking?.modality === 'presentiel'
    ? currentBooking.address ?? `${currentBookingCoach?.city ?? 'Paris'} · Studio EVOL`
    : undefined
  const sessionMapUrl = sessionAddress
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(sessionAddress)}`
    : undefined
  const joinSession = () => {
    if (!currentBooking) return
    haptic('light')
    if (currentBooking.modality === 'visio') {
      const opened = window.open(`https://meet.jit.si/evol-${currentBooking.id}`, '_blank', 'noopener,noreferrer')
      if (!opened) setNotice('Autorisez les fenêtres pour rejoindre la visio.')
      return
    }
    if (currentBooking.modality === 'presentiel' && sessionMapUrl) {
      window.open(sessionMapUrl, '_blank', 'noopener,noreferrer')
      return
    }
    setSessionOpen(true)
  }

  const daily = currentBooking && currentBookingCoach
    ? {
      eyebrow: currentBooking.date === '2026-06-10' ? 'DEMAIN · 17:00' : 'PROCHAINE SÉANCE',
      title: <>Ta séance avec <span className="u3-grad-text">{firstName(currentBooking.coachName)}</span>.</>,
      sub: `${dateLabel(currentBooking.date)} · ${currentBooking.time} · ${MODALITY_LABEL[currentBooking.modality]}`,
      cta: currentBooking.modality === 'visio' ? 'Rejoindre la visio' : 'Voir ma séance',
      onClick: currentBooking.modality === 'visio' ? joinSession : () => setSessionOpen(true),
      face: currentBookingCoach.photo,
      address: sessionAddress,
      onAddress: sessionMapUrl ? () => window.open(sessionMapUrl, '_blank', 'noopener,noreferrer') : undefined,
    }
    : !mealAdded && domains.includes('nutrition')
      ? {
        eyebrow: "VOTRE JOURNÉE",
        title: <>Ajouter le <span className="u3-grad-text">repas</span> de midi.</>,
        sub: 'Une photo suffit, vous ajustez ensuite ce qui cloche.',
        cta: 'Ajouter le repas',
        onClick: () => setMealOpen(true),
        face: null,
      }
      : {
        eyebrow: "VOTRE JOURNÉE",
        title: <>Votre <span className="u3-grad-text">équilibre</span> du jour.</>,
        sub: 'Un dernier regard sur vos signaux avant ce soir.',
        cta: 'Voir mon équilibre',
        onClick: () => setHomePane('balance'),
        face: null,
      }

  return (
    <div className="phone u3">
      {step === 'onboarding' && (
        <Onboarding
          step={onboardStep}
          name={userName}
          goals={goals}
          domains={domains}
          mode={onboardMode}
          onName={v => { setUserName(v); setName(v) }}
          onToggleGoal={toggleGoal}
          onToggleDomain={toggleDomain}
          onNext={() => setOnboardStep(s => Math.min(3, s + 1))}
          onBack={() => setOnboardStep(s => Math.max(0, s - 1))}
          onClose={onExit}
          onMode={chooseOnboardMode}
          onStart={startAfterOnboarding}
        />
      )}

      {step === 'home' && (
        <Home
          name={displayName}
          daily={daily}
          metrics={overview}
          domains={domains}
          mealAdded={mealAdded}
          pane={homePane}
          onPane={setHomePane}
          balanceCoach={balanceCoach}
          onBalanceCoach={setBalanceCoach}
          onOpenMetric={setMetricOpen}
          onOpenBalance={setBalanceOpen}
          onOpenRadar={() => setRadarOpen(true)}
          onOpenSettings={() => setStep('profile')}
          onOpenMeal={() => setMealOpen(true)}
          onOpenExplorer={() => setStep('explorer')}
          onOpenCarnet={() => setStep('carnet')}
          onOpenCapture={() => setCameraOpen(true)}
        />
      )}

      {step === 'carnet' && (
        <Carnet
          entries={journal}
          onAdd={e => setJournal(prev => [e, ...prev])}
          onOpenCapture={() => setCameraOpen(true)}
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
          onName={setUserName}
          onGoal={setGoal}
          onToggleDomain={toggleDomain}
          onExit={onExit}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      )}

      {step === 'explorer' && (
        <Explorer
          coaches={filteredCoaches}
          mapCoaches={matchedCoaches}
          radiusKm={radiusKm}
          radiusIndex={explorerRadius}
          category={explorerCategory}
          format={explorerFormat}
          maxPrice={maxPrice}
          availableOnly={availableOnly}
          view={explorerView}
          sort={explorerSort}
          pick={explorerPick}
          onRadiusIndex={setExplorerRadius}
          onCategory={setExplorerCategory}
          onFormat={setExplorerFormat}
          onPrice={setMaxPrice}
          onAvailable={setAvailableOnly}
          onView={setExplorerView}
          onSort={setExplorerSort}
          onPick={setExplorerPick}
          onOpenCoach={openCoach}
          onReset={() => { setExplorerCategory('all'); setExplorerFormat('all'); setMaxPrice(999); setAvailableOnly(false); setExplorerRadius(0) }}
        />
      )}

      {step === 'coach' && coach && (
        <CoachProfile
          coach={coach}
          picked={pickedSlot}
          onPick={setPickedSlot}
          onBack={() => setStep('explorer')}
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
            <Icon name="edit" size={20} strokeWidth={step === 'carnet' ? 2 : 1.7} />
            <span>Carnet</span>
          </button>
          <button
            type="button"
            className="u3-cam-btn"
            onClick={() => photoInputRef.current?.click()}
            onContextMenu={e => { e.preventDefault(); setCameraOpen(true) }}
            aria-label="Prendre une photo. Appui long pour choisir un autre ajout."
          >
            <span><Icon name="camera" size={22} strokeWidth={1.8} /></span>
            <em>Ajout</em>
          </button>
          <button type="button" className={'u3-nav-btn' + (step === 'explorer' ? ' is-on' : '')} onClick={() => setStep('explorer')}>
            <Icon name="compass" size={20} strokeWidth={step === 'explorer' ? 2 : 1.7} />
            <span>Explorer</span>
          </button>
          <button type="button" className={'u3-nav-btn' + (step === 'messages' ? ' is-on' : '')} onClick={() => setStep('messages')}>
            <Icon name="chat" size={20} strokeWidth={step === 'messages' ? 2 : 1.7} />
            <span>Messages</span>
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

function Onboarding({
  step, name, goals, domains, mode, onName, onToggleGoal, onToggleDomain, onNext, onBack, onClose, onMode, onStart,
}: {
  step: number
  name: string
  goals: string[]
  domains: V3Domain[]
  mode: 'solo' | 'coach' | null
  onName: (v: string) => void
  onToggleGoal: (v: string) => void
  onToggleDomain: (d: V3Domain) => void
  onNext: () => void
  onBack: () => void
  onClose: () => void
  onMode: (m: 'solo' | 'coach') => void
  onStart: () => void
}) {
  const canContinue = step === 0
    ? Boolean(name.trim() && goals.length > 0)
    : step === 1
      ? domains.length > 0
      : true

  return (
    <div className="u3-screen u3-onb">
      <span className="u3-halo" aria-hidden />
      <header className="u3-topbar">
        {step > 0
          ? <button type="button" className="u3-icon-btn" onClick={onBack} aria-label="Retour"><Icon name="chevron-left" size={18} /></button>
          : <span className="u3-wordmark">EVOL</span>}
        <div className="u3-steps" aria-label={`Étape ${step + 1} sur 4`}>
          {[0, 1, 2, 3].map(i => <i key={i} className={i <= step ? 'is-on' : ''} />)}
        </div>
        <button type="button" className="u3-icon-btn" onClick={onClose} aria-label="Fermer"><Icon name="close" size={17} /></button>
      </header>

      {step === 0 && (
        <main className="u3-scroll u3-page">
          <span className="u3-eyebrow">BIENVENUE</span>
          <h1 className="u3-onb-title">Bonjour{ name.trim() ? <>, <span className="u3-grad-text">{name.trim()}.</span></> : '.' }</h1>
          <p className="u3-lead">Deux informations suffisent pour ouvrir votre espace. Tout reste modifiable ensuite.</p>

          <label className="u3-name-field">
            <span>Votre prénom</span>
            <input
              value={name}
              onChange={e => onName(e.target.value)}
              placeholder="Alex"
              autoComplete="given-name"
              aria-label="Votre prénom"
            />
          </label>

          <div className="u3-field">
            <span className="u3-field-label">Qu’est-ce qui vous amène ?</span>
            <p className="u3-field-hint">Choisissez un objectif, ou plusieurs si vous avancez sur plusieurs fronts.</p>
            <div className="u3-goals">
              {GOALS.map(g => {
                const on = goals.includes(g.title)
                return (
                  <button
                    key={g.title}
                    type="button"
                    className={'u3-goal' + (on ? ' is-on' : '')}
                    onClick={() => onToggleGoal(g.title)}
                    aria-pressed={on}
                  >
                    <span className="u3-goal-ico"><Icon name={g.icon} size={17} /></span>
                    <span><strong>{g.title}</strong><em>{g.desc}</em></span>
                    {on && <span className="u3-check"><U3Check size={11} /></span>}
                  </button>
                )
              })}
            </div>
          </div>
        </main>
      )}

      {step === 1 && (
        <main className="u3-scroll u3-page">
          <span className="u3-eyebrow">VOS DOMAINES</span>
          <h1 className="u3-onb-title">Ce que vous voulez <span className="u3-grad-text">suivre.</span></h1>
          <p className="u3-lead">Choisissez un ou plusieurs piliers. Rien n’est coché pour vous.</p>
          <p className="u3-suggest"><Icon name="sparkle" size={12} /> Suggestion : Sport et Bien-être. À confirmer d’un tap.</p>

          <div className="u3-domain-grid">
            {DOMAINS.map(d => {
              const on = domains.includes(d.id)
              return (
                <button
                  key={d.id}
                  type="button"
                  className={'u3-domain' + (on ? ' is-on' : '')}
                  onClick={() => onToggleDomain(d.id)}
                  aria-pressed={on}
                >
                  <span className="u3-domain-ico"><Icon name={d.icon} size={19} /></span>
                  <strong>{d.label}</strong>
                  <em>{d.desc}</em>
                  {on && <span className="u3-check"><U3Check size={11} /></span>}
                </button>
              )
            })}
          </div>
          <p className="u3-soft-note">Un domaine peut être ajouté ou retiré plus tard, sans perdre votre historique.</p>
        </main>
      )}

      {step === 2 && (
        <main className="u3-scroll u3-page">
          <span className="u3-eyebrow">VOTRE RYTHME</span>
          <h1 className="u3-onb-title">Seul ou <span className="u3-grad-text">accompagné ?</span></h1>
          <p className="u3-lead">Les deux chemins sont valables. Vous pourrez changer d’avis.</p>

          <div className="u3-choice-stack">
            <article className="u3-choice is-primary">
              <span className="u3-choice-icon"><Icon name="users" size={22} /></span>
              <span className="u3-eyebrow">AVEC UN COACH</span>
              <h2>Un regard extérieur, au bon moment.</h2>
              <p>Des professionnels vérifiés autour de vous, un suivi qui s’adapte à vos signaux.</p>
              <button type="button" className="u3-btn" onClick={() => onMode('coach')}>
                Trouver un coach <U3Arrow />
              </button>
            </article>

            <article className="u3-choice">
              <span className="u3-choice-icon"><Icon name="compass" size={22} /></span>
              <h2>En autonomie, à mon rythme.</h2>
              <p>Vos métriques, votre carnet et vos actions. Sans engagement.</p>
              <button type="button" className="u3-btn is-secondary" onClick={() => onMode('solo')}>
                Je commence seul
              </button>
            </article>
          </div>
        </main>
      )}

      {step === 3 && (
        <main className="u3-scroll u3-page u3-arrival">
          <span className="u3-eyebrow">VOTRE ESPACE EST PRÊT</span>
          <h1 className="u3-onb-title">Bienvenue, <span className="u3-grad-text">{name.trim() || 'Alex'}.</span></h1>
          <p className="u3-lead">
            Votre première action du jour est déjà prête. Une chose à la fois, puis vous avancez.
          </p>

          <div className="u3-arrival-summary">
            <span><Icon name="target" size={13} /> {goals.join(' · ') || 'Votre objectif'}</span>
            <span><Icon name="grid" size={13} /> {domains.map(d => DOMAIN_LABEL[d]).join(' · ') || 'Vos domaines'}</span>
            <span><Icon name="user" size={13} /> {mode === 'coach' ? 'Avec un coach' : 'En autonomie'}</span>
          </div>

          <p className="u3-soft-note">Tout est modifiable dans Profil. Votre carnet reste privé par défaut.</p>
        </main>
      )}

      {step < 2 && (
        <footer className="u3-onb-footer">
          <button type="button" className="u3-btn" onClick={onNext} disabled={!canContinue}>
            Continuer <U3Arrow />
          </button>
          <p className="u3-small-note">
            Vos données restent privées.
          </p>
        </footer>
      )}

      {step === 3 && (
        <footer className="u3-onb-footer">
          <button type="button" className="u3-btn" onClick={onStart}>
            Commencer <U3Arrow />
          </button>
        </footer>
      )}
    </div>
  )
}

/* ============================================================
   2 · ACCUEIL
   ============================================================ */

function Home({
  name, daily, metrics, domains, mealAdded, pane, onPane, balanceCoach, onBalanceCoach,
  onOpenMetric, onOpenBalance, onOpenRadar, onOpenSettings, onOpenMeal, onOpenExplorer,
  onOpenCarnet, onOpenCapture,
}: {
  name: string
  daily: { eyebrow: string; title: ReactNode; sub: string; cta: string; onClick: () => void; face: string | null; address?: string; onAddress?: () => void }
  metrics: Metric[]
  domains: V3Domain[]
  mealAdded: boolean
  pane: HomePane
  onPane: (p: HomePane) => void
  balanceCoach: string | null
  onBalanceCoach: (id: string | null) => void
  onOpenMetric: (m: Metric) => void
  onOpenBalance: (p: BalancePillar) => void
  onOpenRadar: () => void
  onOpenSettings: () => void
  onOpenMeal: () => void
  onOpenExplorer: () => void
  onOpenCarnet: () => void
  onOpenCapture: () => void
}) {
  const score = Math.round(BALANCE_PILLARS.reduce((sum, p) => sum + p.value, 0) / BALANCE_PILLARS.length)
  const scroll = useTabScroll('home')

  return (
    <div className="u3-screen u3-home u3-home4">
      <span className="u3-halo" aria-hidden />
      <main ref={scroll.ref} onScroll={scroll.onScroll} className="u3-scroll u3-page u3-home-scroll">
        <header className="u3-home4-head">
          <div>
            <span className="u3-eyebrow">{pane === 'today' ? 'AUJOURD’HUI' : pane === 'metrics' ? 'VOS CHIFFRES' : 'VOTRE ÉQUILIBRE'}</span>
            <h1>Bonjour, <span className="u3-grad-text">{name}.</span></h1>
          </div>
          <button type="button" className="u3-avatar u3-avatar-photo" onClick={onOpenSettings} aria-label="Ouvrir mon profil">
            <img src="https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=200&q=80&auto=format&fit=crop" alt="" />
            <i aria-hidden />
          </button>
        </header>

        <div className="u3-seg4" role="tablist" aria-label="Sections de l’accueil">
          <button type="button" role="tab" aria-selected={pane === 'today'} className={pane === 'today' ? 'is-on' : ''} onClick={() => onPane('today')}>Aujourd’hui</button>
          <button type="button" role="tab" aria-selected={pane === 'metrics'} className={pane === 'metrics' ? 'is-on' : ''} onClick={() => onPane('metrics')}>Métriques</button>
          <button type="button" role="tab" aria-selected={pane === 'balance'} className={pane === 'balance' ? 'is-on' : ''} onClick={() => onPane('balance')}>Équilibre</button>
        </div>

        {pane === 'today' && (
          <TodayPane
            daily={daily}
            metrics={metrics}
            mealAdded={mealAdded}
            onOpenMetric={onOpenMetric}
            onOpenBalance={() => onPane('balance')}
            onOpenCarnet={onOpenCarnet}
            onOpenMeal={onOpenMeal}
          />
        )}

        {pane === 'metrics' && (
          <MetricsPane
            metrics={metrics}
            domains={domains}
            mealAdded={mealAdded}
            score={score}
            onOpenMetric={onOpenMetric}
            onOpenCapture={onOpenCapture}
            onOpenCarnet={onOpenCarnet}
          />
        )}

        {pane === 'balance' && (
          <BalancePane
            score={score}
            coach={balanceCoach}
            onCoach={onBalanceCoach}
            onOpenPillar={onOpenBalance}
            onOpenRadar={onOpenRadar}
            onOpenExplorer={onOpenExplorer}
          />
        )}
      </main>
    </div>
  )
}

function TodayPane({
  daily, metrics, mealAdded, onOpenMetric, onOpenBalance, onOpenCarnet, onOpenMeal,
}: {
  daily: { eyebrow: string; title: ReactNode; sub: string; cta: string; onClick: () => void; face: string | null; address?: string; onAddress?: () => void }
  metrics: Metric[]
  mealAdded: boolean
  onOpenMetric: (m: Metric) => void
  onOpenBalance: () => void
  onOpenCarnet: () => void
  onOpenMeal: () => void
}) {
  const todayQuote = QUOTES[(new Date().getDate() + new Date().getMonth() * 31) % QUOTES.length]
  return (
    <>
      <section className="u3-quote-daily" aria-label="Citation du jour">
        <article className="u3-quote-card">
          <span className="u3-quote-mark" aria-hidden>“</span>
          <p>{todayQuote.text}</p>
          <span className="u3-quote-author">{todayQuote.author}</span>
        </article>
      </section>

      <section className="u3-day-action" aria-label="Action du jour">
        <div className="u3-day-action-top">
          <span className="u3-eyebrow">{daily.eyebrow}</span>
          {daily.face
            ? <img className="u3-action-face" src={daily.face} alt="" />
            : <span className="u3-action-symbol"><Icon name="sun" size={18} /></span>}
        </div>
        <h2>{daily.title}</h2>
        <p>{daily.sub}</p>
        {daily.address && (
          <button type="button" className="u3-session-address" onClick={daily.onAddress}>
            <span className="u3-session-pin"><Icon name="pin" size={15} /></span>
            <span><strong>{daily.address}</strong><em>Ouvrir dans le plan</em></span>
            <U3Arrow size={13} />
          </button>
        )}
        <button type="button" className="u3-btn u3-action-btn" onClick={daily.onClick}>
          {daily.cta} <U3Arrow />
        </button>
      </section>

      <section className="u3-day-metrics" aria-label="Métriques du jour">
        <div className="u3-section-head u3-section-head-tight">
          <span className="u3-eyebrow">AUJOURD’HUI</span>
          <button type="button" className="u3-link" onClick={onOpenBalance}>Voir l’équilibre <U3Arrow size={12} /></button>
        </div>
        <div className="u3-day-metrics-grid">
          {metrics.slice(0, 3).map(m => (
            <button type="button" className="u3-day-metric" key={m.key} onClick={() => onOpenMetric(m)}>
              <span className="u3-day-metric-label"><Icon name={m.icon} size={12} /> {m.label}</span>
              <strong>{m.value}<em>{m.unit}</em></strong>
              <span className={'u3-trend is-' + m.tone}>{m.tone === 'down' ? '↘' : m.tone === 'up' ? '↗' : '·'} {m.trend}</span>
            </button>
          ))}
        </div>
      </section>

      {!mealAdded && (
        <button type="button" className="u3-quiet-link" onClick={onOpenMeal}>
          <Icon name="camera" size={14} /> Ajouter le repas en une photo
        </button>
      )}

      <button type="button" className="u3-coach-line u3-coach-line-tight" onClick={onOpenCarnet}>
        <span className="u3-coach-line-ico"><Icon name="edit" size={16} /></span>
        <span><strong>Comment vous sentez-vous ?</strong><em>Un check-in de 20 secondes dans votre carnet.</em></span>
        <U3Arrow size={14} />
      </button>
    </>
  )
}

function MetricsPane({
  metrics, domains, mealAdded, score, onOpenMetric, onOpenCapture, onOpenCarnet,
}: {
  metrics: Metric[]
  domains: V3Domain[]
  mealAdded: boolean
  score: number
  onOpenMetric: (m: Metric) => void
  onOpenCapture: () => void
  onOpenCarnet: () => void
}) {
  const hero = metrics.find(m => m.key === 'sleep') ?? metrics[0]
  if (!hero) return null

  return (
    <section className="u3-metrics-pane">
      <div className="u3-metric-hero">
        <span className="u3-eyebrow">LA DONNÉE À LIRE</span>
        <div className="u3-metric-hero-value">{hero.value}<em>{hero.unit}</em></div>
        <span className={'u3-trend is-' + hero.tone}>{hero.tone === 'down' ? '↘' : hero.tone === 'up' ? '↗' : '·'} {hero.trend}</span>
        <p>{hero.insight}</p>
        <button type="button" className="u3-btn u3-action-btn" onClick={() => onOpenMetric(hero)}>
          Voir le détail <U3Arrow />
        </button>
      </div>

      <div className="u3-composite">
        <div className="u3-composite-head">
          <span><span className="u3-eyebrow">SCORE COMPOSITE</span><strong>{score}<em>/100</em></strong></span>
          <span className="u3-composite-note">La moyenne de vos 5 piliers, mise à jour aujourd’hui.</span>
        </div>
        <div className="u3-composite-bars">
          {BALANCE_PILLARS.map(p => (
            <div key={p.id} className="u3-comp-row">
              <span>{p.label}</span>
              <i><b style={{ width: `${p.value}%`, background: p.tint }} /></i>
              <em>{p.value}</em>
            </div>
          ))}
        </div>
      </div>

      <div className="u3-domain-rows">
        <div className="u3-section-head u3-section-head-tight">
          <span className="u3-eyebrow">PAR DOMAINE</span>
          <button type="button" className="u3-link" onClick={onOpenCapture}>Saisir <Icon name="plus" size={12} /></button>
        </div>
        {domains.map(d => {
          const list = domainMetrics(d, mealAdded)
          const first = list[0]
          if (!first) return null
          return (
            <button type="button" className="u3-domain-row" key={d} onClick={() => onOpenMetric(first)}>
              <span className="u3-domain-row-ico"><Icon name={DOMAIN_ICON[d]} size={16} /></span>
              <span className="u3-domain-row-label"><strong>{DOMAIN_LABEL[d]}</strong><em>{list.length} indicateurs</em></span>
              <span className="u3-domain-row-value">{first.value}<em>{first.unit}</em></span>
              <span className={'u3-trend is-' + first.tone}>{first.tone === 'down' ? '↘' : first.tone === 'up' ? '↗' : '·'}</span>
            </button>
          )
        })}
      </div>

      <button type="button" className="u3-coach-line u3-coach-line-tight" onClick={onOpenCarnet}>
        <span className="u3-coach-line-ico"><Icon name="activity" size={16} /></span>
        <span><strong>Relier un ressenti à son contexte.</strong><em>Votre carnet privé garde la trace des jours.</em></span>
        <U3Arrow size={14} />
      </button>
    </section>
  )
}

function BalancePane({
  score, coach, onCoach, onOpenPillar, onOpenRadar, onOpenExplorer,
}: {
  score: number
  coach: string | null
  onCoach: (id: string | null) => void
  onOpenPillar: (p: BalancePillar) => void
  onOpenRadar: () => void
  onOpenExplorer: () => void
}) {
  const active = BALANCE_COACHES.find(c => c.id === coach) ?? null
  const [tandemOpen, setTandemOpen] = useState<string | null>(null)
  const isLit = (p: BalancePillar) => !active || active.pillars.includes(p.id)

  const tandemSheet = tandemOpen ? (
    <Sheet onClose={() => setTandemOpen(null)} label="Tandem de coachs">
      <SheetHead eyebrow="TANDEM DE COACHS" title={tandemOpen} onClose={() => setTandemOpen(null)} />
      <p className="u3-sheet-sub">Deux coachs coordonnent leurs domaines pour vous, sans partager votre carnet ni vos données privées.</p>
      <div className="u3-factor-list">
        <div><span><Icon name="dumbbell" size={12} /></span>Mouvement et énergie</div>
        <div><span><Icon name="utensils" size={12} /></span>Nutrition et récupération</div>
        <div><span><Icon name="shield" size={12} /></span>Chacun ne voit que son périmètre</div>
      </div>
      <button type="button" className="u3-btn u3-sheet-btn" onClick={() => { setTandemOpen(null); onOpenExplorer() }}>
        Voir les coachs <U3Arrow />
      </button>
    </Sheet>
  ) : null

  return (
    <section className="u3-balance-pane">
      <div className="u3-balance-hero">
        <div>
          <span className="u3-eyebrow">VOTRE ÉQUILIBRE</span>
          <div className="u3-balance-score">{score}<em>/100</em></div>
          <span className="u3-balance-delta"><Icon name="arrow-right" size={12} /> +3 pts vs semaine dernière</span>
        </div>
        <p>Le calme recule, la nutrition progresse. Une seule chose à ajuster cette semaine.</p>
        <button type="button" className="u3-btn u3-action-btn" onClick={onOpenRadar}>
          Voir le bilan mensuel <U3Arrow />
        </button>
      </div>

      <div className="u3-coach-filter" aria-label="Filtrer par coach">
        <div className="u3-coach-filter-scroll">
          <button type="button" className={'u3-coach-pick is-all' + (coach === null ? ' is-on' : '')} onClick={() => onCoach(null)}>
            <span className="u3-coach-pick-face"><Icon name="grid" size={16} /></span>
            <em>Tout</em>
          </button>
          {BALANCE_COACHES.map(c => {
            const face = U3_COACHES.find(x => x.id === c.id)
            return (
              <button
                key={c.id}
                type="button"
                className={'u3-coach-pick' + (coach === c.id ? ' is-on' : '') + (active && coach !== c.id ? ' is-dim' : '') + (c.tandem ? ' is-tandem' : '')}
                onClick={e => {
                  if ((e.target as HTMLElement).closest('.u3-tandem-badge') && c.tandem) {
                    setTandemOpen(c.tandem)
                    return
                  }
                  onCoach(coach === c.id ? null : c.id)
                }}
                title={c.tandem ? `Tandem ${c.tandem}` : c.name}
              >
                <span className="u3-coach-pick-face"><img src={face?.photo} alt="" /></span>
                <em>{c.name}</em>
                {c.tandem && <i className="u3-tandem-badge">tandem</i>}
              </button>
            )
          })}
          <button type="button" className="u3-coach-pick is-more" onClick={onOpenExplorer} aria-label="Voir tous les coachs">
            <span className="u3-coach-pick-face"><Icon name="plus" size={16} /></span>
            <em>Tous</em>
          </button>
        </div>
      </div>

      {active && (
        <p className="u3-balance-filter-note">
          <span className="u3-tandem-line" /> {active.tandem ? `Tandem ${active.tandem} · ` : ''}Les domaines de {active.name} sont mis en avant.
        </p>
      )}

      <div className="u3-balance-list">
        {BALANCE_PILLARS.map(p => (
          <button
            key={p.id}
            type="button"
            className={'u3-balance-row' + (isLit(p) ? '' : ' is-dim')}
            style={{ '--pillar-tint': p.tint } as React.CSSProperties}
            onClick={() => onOpenPillar(p)}
          >
            <span className="u3-balance-name"><i />{p.label}</span>
            <span className="u3-balance-track"><i style={{ width: `${p.value}%` }} /></span>
            <span className="u3-balance-value">{p.value}</span>
            <span className={'u3-trend is-' + (p.delta >= 0 ? 'up' : 'down')}>
              {p.delta >= 0 ? '↗' : '↘'} {p.delta > 0 ? '+' : ''}{p.delta}
            </span>
          </button>
        ))}
      </div>

      <p className="u3-balance-caption">Une ligne par pilier. Touchez pour ouvrir le détail et saisir ce qui manque.</p>
      {tandemSheet}
    </section>
  )
}

/* ============================================================
   2b · CARNET & PROFIL
   ============================================================ */

function Carnet({ entries, onAdd, onOpenCapture }: {
  entries: JournalEntry[]
  onAdd: (e: JournalEntry) => void
  onOpenCapture: () => void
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
  const scroll = useTabScroll('carnet')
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
            <span className="u3-eyebrow">VOTRE ESPACE À VOUS</span>
            <h1>Carnet.</h1>
          </div>
          <button type="button" className="u3-round-action" onClick={() => setVoiceOpen(true)} aria-label="Dicter une note vocale">
            <Icon name="mic" size={18} />
          </button>
        </header>

        <div className="u3-privacy-line"><Icon name="lock" size={12} /> Privé par défaut · invisible de votre coach</div>

        <div className="u3-seg4 u3-seg4-small" role="tablist" aria-label="Vues du carnet">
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
                    <strong>{e.title}</strong>
                    {e.note && <em>{e.note}</em>}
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
              <figure><img src={TRANSFORM_BEFORE} alt="Photo avant" /><figcaption>9 juin</figcaption></figure>
              <figure><img src={TRANSFORM_AFTER} alt="Photo après" /><figcaption>Aujourd’hui</figcaption></figure>
            </div>
          ) : (
            <div className="u3-transform-locked">
              <span><Icon name="lock" size={18} /></span>
              <div><strong>Vos photos restent privées.</strong><p>Elles n’apparaissent qu’après votre accord, et aucun coach ne les voit sans votre choix.</p></div>
            </div>
          )}
          {!photosDeleted && <p>Vos photos restent dans votre carnet. Aucun coach ne les voit sans votre choix explicite.</p>}
          <button type="button" className="u3-btn is-secondary" onClick={() => { if (photosDeleted) setPhotosDeleted(false); setPhotosOpen(true) }}>
            {photosDeleted ? 'Importer de nouvelles photos' : photosUnlocked ? 'Comparer mes photos' : 'Importer mes photos'} <U3Arrow />
          </button>
        </section>

        {voiceOpen && (
          <VoiceNoteSheet
            onClose={() => setVoiceOpen(false)}
            onAdd={text => {
              const time = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
              onAdd({ id: `voice-${Date.now()}`, date: 'Aujourd’hui', time, kind: 'Note', title: 'Note vocale transcrite', note: text })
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
          <Icon name="camera" size={14} /> Ajouter une photo à mon carnet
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
  name, goal, domains, onName, onGoal, onToggleDomain, onExit, onOpenSettings,
}: {
  name: string
  goal: string
  domains: V3Domain[]
  onName: (v: string) => void
  onGoal: (v: string) => void
  onToggleDomain: (d: V3Domain) => void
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
          <button type="button" className="u3-round-action" onClick={() => setEditing(v => !v)} aria-label={editing ? 'Terminer la modification' : 'Modifier mon profil'}>
            <Icon name={editing ? 'check' : 'edit'} size={18} />
          </button>
        </header>

        <section className="u3-profile-card">
          <img className="u3-profile-photo" src="https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=300&q=80&auto=format&fit=crop" alt="Votre photo de profil" />
          {editing ? (
            <div className="u3-profile-edit">
              <label>Prénom<input value={name} onChange={e => onName(e.target.value)} /></label>
              <label>Objectif principal
                <select value={goal} onChange={e => onGoal(e.target.value)}>
                  {GOALS.map(g => <option key={g.title} value={g.title}>{g.title}</option>)}
                </select>
              </label>
            </div>
          ) : (
            <div className="u3-profile-id">
              <h2>{name}</h2>
              <p>{goal || 'Votre objectif principal'}</p>
              <span>Modifiable en un tap</span>
            </div>
          )}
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
            <span><Icon name="lock" size={15} /> Confidentialité et partages</span><em>Privé <Icon name="chevron-right" size={11} /></em>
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

function VoiceNoteSheet({ onClose, onAdd }: { onClose: () => void; onAdd: (text: string) => void }) {
  const [phase, setPhase] = useState<'idle' | 'recording' | 'transcribing' | 'ready'>('idle')
  const [text, setText] = useState('')

  useEffect(() => {
    if (phase !== 'recording') return
    const t = setTimeout(() => setPhase('transcribing'), 1600)
    return () => clearTimeout(t)
  }, [phase])

  useEffect(() => {
    if (phase !== 'transcribing') return
    const t = setTimeout(() => {
      setText('Ce matin, je me sens plus légère. La séance d’hier m’a redonné de l’énergie, et j’ai mieux dormi. Je garde le rythme demain, même si la journée est chargée.')
      setPhase('ready')
      haptic('success')
    }, 1100)
    return () => clearTimeout(t)
  }, [phase])

  return (
    <Sheet onClose={onClose} label="Note vocale">
      <SheetHead eyebrow="NOTE VOCALE" title="Parlez, on écrit." onClose={onClose} />
      <p className="u3-sheet-sub">Votre voix est transcrite automatiquement par l’IA. Vous pouvez corriger le texte avant de l’ajouter.</p>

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
          <strong>Je vous écoute…</strong>
          <em>Parlez naturellement, la transcription se fait ensuite.</em>
          <button type="button" className="u3-btn u3-sheet-btn" onClick={() => setPhase('transcribing')}>Arrêter et transcrire</button>
        </div>
      )}

      {phase === 'transcribing' && (
        <div className="u3-voice-idle">
          <span className="u3-voice-spinner" aria-hidden />
          <strong>Transcription en cours…</strong>
          <em>Quelques secondes, sans rien publier.</em>
        </div>
      )}

      {phase === 'ready' && (
        <>
          <label className="u3-voice-text">
            <span>Transcription automatique · modifiable</span>
            <textarea value={text} onChange={e => setText(e.target.value)} rows={5} />
          </label>
          <button type="button" className="u3-btn u3-sheet-btn" disabled={!text.trim()} onClick={() => { haptic('success'); onAdd(text.trim()) }}>
            Ajouter au carnet <U3Arrow />
          </button>
          <button type="button" className="u3-quiet-link" onClick={() => { setText(''); setPhase('idle') }}>Recommencer</button>
        </>
      )}

      <p className="u3-privacy"><Icon name="lock" size={11} /> Votre note reste dans votre carnet privé. Aucun coach ne la voit sans votre choix.</p>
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
  const [background, setBackground] = useState<'graphite' | 'sable' | 'sauge'>('graphite')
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
          <img src={TRANSFORM_AFTER} alt="" />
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
            {(['graphite', 'sable', 'sauge'] as const).map(b => (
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
        <img src={TRANSFORM_BEFORE} alt="Photo avant" />
        <span className="u3-compare-after" style={{ clipPath: `inset(0 0 0 ${split}%)` }}>
          <img src={TRANSFORM_AFTER} alt="Photo après" />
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
        <a className="u3-quiet-link" href={TRANSFORM_AFTER} target="_blank" rel="noreferrer" download>
          <Icon name="download" size={14} /> Exporter mes photos
        </a>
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
          <button type="button" className="u3-capture-choice is-primary" onClick={() => onFinish('Repas', 'Repas ajouté · photo analysée', 'Estimation modifiable dans le carnet.')}>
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

function Explorer({
  coaches, mapCoaches, radiusKm, radiusIndex, category, format, maxPrice, availableOnly, view, sort, pick,
  onRadiusIndex, onCategory, onFormat, onPrice, onAvailable, onView, onSort, onPick, onOpenCoach, onReset,
}: {
  coaches: U3Coach[]
  mapCoaches: U3Coach[]
  radiusKm: number
  radiusIndex: number
  category: 'all' | XPCategory
  format: 'all' | Modality
  maxPrice: number
  availableOnly: boolean
  view: 'map' | 'list'
  sort: 'distance' | 'price' | 'availability'
  pick: string | null
  onRadiusIndex: (i: number) => void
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
  const [focus, setFocus] = useState<MapFocus | null>(null)
  const [cityChoice, setCityChoice] = useState('')
  const listScroll = useTabScroll('explorer-list')
  const selected = coaches.find(c => c.id === pick) ?? null
  const hasFilters = category !== 'all' || format !== 'all' || maxPrice < 999 || availableOnly
  const cities = [...new Set(mapCoaches.map(c => c.city.split(' ')[0]))].sort()
  const rangeLabel = radiusKm >= 800 ? 'partout en France' : `dans ${radiusKm} km`
  const countLabel = `${coaches.length} coach${coaches.length === 1 ? '' : 's'} ${rangeLabel}`

  const clearMapFocus = () => {
    setFocus(null)
    setCityChoice('')
  }

  const changeRadius = (index: number) => {
    clearMapFocus()
    onRadiusIndex(index)
    if (selected && selected.xpDistance > (XP_RADII[index] ?? 800)) onPick(null)
  }

  const changeView = (next: 'map' | 'list') => {
    clearMapFocus()
    onView(next)
  }

  const resetAll = () => {
    clearMapFocus()
    onPick(null)
    onReset()
  }

  const filterCategory = (value: 'all' | XPCategory) => {
    clearMapFocus()
    onPick(null)
    onCategory(value)
  }

  const filterFormat = (value: 'all' | Modality) => {
    clearMapFocus()
    onPick(null)
    onFormat(value)
  }

  const filterPrice = (value: number) => {
    clearMapFocus()
    onPick(null)
    onPrice(value)
  }

  const filterAvailable = (value: boolean) => {
    clearMapFocus()
    onPick(null)
    onAvailable(value)
  }

  const widen = () => {
    const nearest = mapCoaches.reduce((min, c) => Math.min(min, c.xpDistance), Infinity)
    const index = XP_RADII.findIndex(r => r >= nearest)
    changeRadius(index >= 0 ? index : XP_RADII.length - 1)
  }

  const jump = (city: string) => {
    if (!city) return
    setCityChoice(city)
    if (city === 'me') {
      changeRadius(0)
      setCityChoice('me')
      setFocus({ lat: XP_USER.lat, lng: XP_USER.lng, zoom: 14 })
      return
    }
    const candidates = mapCoaches.filter(c => c.city.split(' ')[0] === city)
    if (!candidates.length) return
    const coach = candidates.reduce((nearest, c) => (c.xpDistance < nearest.xpDistance ? c : nearest))
    const index = XP_RADII.findIndex(r => r >= coach.xpDistance)
    if (index >= 0) onRadiusIndex(index)
    setFocus({ lat: coach.xpLat, lng: coach.xpLng, zoom: 13 })
    onPick(coach.id)
    haptic('select')
  }

  return (
    <div className={'u3-screen xp-explorer ' + (view === 'list' ? 'is-list' : 'is-map') + (hasFilters ? ' has-filters' : '') + (pick ? ' has-pick' : '')}>
      <header className="xp-head">
        <div className="xp-head-title">
          <span className="u3-eyebrow">AUTOUR DE VOUS</span>
          <h1>Explorer</h1>
        </div>
        <div className="xp-view" role="group" aria-label="Affichage">
          <button type="button" className={view === 'map' ? 'is-on' : ''} onClick={() => changeView('map')} aria-pressed={view === 'map'}>
            <Icon name="location" size={13} /> Carte
          </button>
          <button type="button" className={view === 'list' ? 'is-on' : ''} onClick={() => changeView('list')} aria-pressed={view === 'list'}>
            <Icon name="grid" size={13} /> Liste
          </button>
        </div>
      </header>

      <div className="xp-filterbar">
        <div className="xp-filter-scroll">
          <button type="button" className={'xp-chip' + (category === 'all' ? ' is-on' : '')} onClick={() => filterCategory('all')} aria-pressed={category === 'all'}>Tous</button>
          {XP_CATEGORIES.map(cat => (
            <button key={cat} type="button" className={'xp-chip' + (category === cat ? ' is-on' : '')} onClick={() => filterCategory(category === cat ? 'all' : cat)} aria-pressed={category === cat}>
              {cat}
            </button>
          ))}
          <span className="xp-filter-sep" aria-hidden />
          {(['visio', 'presentiel', 'appel'] as Modality[]).map(f => (
            <button key={f} type="button" className={'xp-chip' + (format === f ? ' is-on' : '')} onClick={() => filterFormat(format === f ? 'all' : f)} aria-pressed={format === f}>
              {MODALITY_LABEL[f]}
            </button>
          ))}
          <span className="xp-filter-sep" aria-hidden />
          <button type="button" className={'xp-chip' + (maxPrice === 55 ? ' is-on' : '')} onClick={() => filterPrice(maxPrice === 55 ? 999 : 55)} aria-pressed={maxPrice === 55}>≤ 55 €</button>
          <button type="button" className={'xp-chip' + (maxPrice === 70 ? ' is-on' : '')} onClick={() => filterPrice(maxPrice === 70 ? 999 : 70)} aria-pressed={maxPrice === 70}>≤ 70 €</button>
          <button type="button" className={'xp-chip' + (availableOnly ? ' is-on' : '')} onClick={() => filterAvailable(!availableOnly)} aria-pressed={availableOnly}>Dispo</button>
        </div>
      </div>

      {hasFilters && (
        <div className="xp-active" aria-label="Filtres actifs">
          {category !== 'all' && (
            <button type="button" onClick={() => filterCategory('all')}>{category} <Icon name="close" size={9} /></button>
          )}
          {format !== 'all' && (
            <button type="button" onClick={() => filterFormat('all')}>{MODALITY_LABEL[format]} <Icon name="close" size={9} /></button>
          )}
          {maxPrice < 999 && (
            <button type="button" onClick={() => filterPrice(999)}>≤ {maxPrice} € <Icon name="close" size={9} /></button>
          )}
          {availableOnly && (
            <button type="button" onClick={() => filterAvailable(false)}>Disponible cette semaine <Icon name="close" size={9} /></button>
          )}
        </div>
      )}

      <div className="xp-radius">
        <div className="xp-radius-head">
          <span className="xp-radius-title">
            <Icon name="location" size={11} /> Autour de moi · <strong>{radiusKm >= 800 ? 'toute la France' : `${radiusKm} km`}</strong>
          </span>
          <span className="xp-radius-count">{coaches.length} coach{coaches.length === 1 ? '' : 's'}</span>
        </div>
        <input
          type="range"
          min={0}
          max={XP_RADII.length - 1}
          step={1}
          value={radiusIndex}
          onChange={e => changeRadius(Number(e.target.value))}
          aria-label="Rayon de recherche autour de vous"
          aria-valuetext={radiusKm >= 800 ? 'Toute la France' : `${radiusKm} kilomètres`}
        />
        <div className="xp-radius-scale" aria-hidden><span>1 km</span><span>800 km</span></div>
      </div>

      {view === 'map' ? (
        <div className="xp-map-stage">
          <div className="xp-map">
            <CoachMap
              coaches={coaches.map(c => ({ id: c.id, name: c.name, photo: c.photo, lat: c.xpLat, lng: c.xpLng, available: c.available }))}
              selectedId={pick}
              radiusKm={radiusKm}
              center={XP_USER}
              focus={focus}
              onSelect={id => { haptic('select'); onPick(pick === id ? null : id) }}
            />

            <span className="xp-map-count">{countLabel}</span>

            {cityChoice && (
              <button
                type="button"
                className="xp-focus"
                onClick={() => jump(cityChoice)}
                aria-label={`Recentrer sur ${cityChoice === 'me' ? 'moi' : cityChoice}`}
              >
                <Icon name="location" size={11} />
                {cityChoice === 'me' ? 'Autour de moi' : cityChoice}
              </button>
            )}

            <div className="xp-map-city">
              <Icon name="location" size={11} />
              <select
                defaultValue=""
                onChange={e => { jump(e.target.value); e.currentTarget.value = '' }}
                aria-label="Zoomer sur une ville"
              >
                <option value="" disabled>Villes</option>
                <option value="me">Autour de moi</option>
                {cities.map(city => <option key={city} value={city}>{city}</option>)}
              </select>
            </div>

            {coaches.length === 0 && (
              <div className="xp-map-empty">
                {mapCoaches.length === 0 ? (
                  <>
                    <p>Aucun coach avec ces filtres.</p>
                    <button type="button" className="u3-link" onClick={resetAll}>Réinitialiser</button>
                  </>
                ) : (
                  <>
                    <p>Aucun coach {rangeLabel}.</p>
                    <button type="button" className="u3-link" onClick={widen}>
                      Élargir le rayon
                    </button>
                  </>
                )}
              </div>
            )}
          </div>

          {selected && (
            <div className="xp-mini" aria-live="polite">
              <img src={selected.photo} alt="" />
              <div className="xp-mini-id">
                <strong>{firstName(selected.name)}</strong>
                <em>{selected.role}</em>
                <span><Icon name="star" size={9} /> {selected.rating} · {selected.reviews} avis</span>
              </div>
              <div className="xp-mini-side">
                <span className="xp-mini-price">{selected.price} €</span>
                <button type="button" className="xp-mini-cta" onClick={() => onOpenCoach(selected)}>
                  Voir le profil <U3Arrow size={11} />
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <main ref={listScroll.ref} onScroll={listScroll.onScroll} className="u3-scroll xp-list">
          <div className="xp-list-top">
            <span className="xp-list-count">{countLabel}</span>
            <div className="xp-sort" role="group" aria-label="Trier les coachs">
              <button type="button" className={sort === 'distance' ? 'is-on' : ''} onClick={() => onSort('distance')} aria-pressed={sort === 'distance'}>Proximité</button>
              <button type="button" className={sort === 'price' ? 'is-on' : ''} onClick={() => onSort('price')} aria-pressed={sort === 'price'}>Prix</button>
              <button type="button" className={sort === 'availability' ? 'is-on' : ''} onClick={() => onSort('availability')} aria-pressed={sort === 'availability'}>Dispo</button>
            </div>
          </div>

          {coaches.length === 0 ? (
            <div className="u3-empty">
              <span className="u3-empty-ico"><Icon name="compass" size={22} /></span>
              <p>{mapCoaches.length === 0 ? 'Aucun coach avec ces filtres.' : `Aucun coach ${rangeLabel}.`}</p>
              {mapCoaches.length === 0 ? (
                <button type="button" className="u3-link" onClick={resetAll}>Réinitialiser les filtres</button>
              ) : (
                <button type="button" className="u3-link" onClick={widen}>
                  Élargir le rayon
                </button>
              )}
            </div>
          ) : (
            <div className="xp-rows">
              {coaches.map(c => {
                const next = c.u3Slots[0]
                return (
                  <button key={c.id} type="button" className="xp-row" onClick={() => onOpenCoach(c)}>
                    <span className="xp-row-photo"><img src={c.photo} alt="" /></span>
                    <span className="xp-row-main">
                      <span className="xp-row-name">
                        <strong>{firstName(c.name)}</strong>
                        <span>{c.price} €</span>
                      </span>
                      <em className="xp-row-role">{c.role}</em>
                      <span className="xp-row-foot">
                        <span>{distanceLabel(c.xpDistance)}</span>
                        {next && <span>Dès {shortDate(next.date)} · {next.time}</span>}
                      </span>
                    </span>
                  </button>
                )
              })}
            </div>
          )}

          <p className="u3-soft-note xp-note">Les coachs sont vérifiés par EVOL. Les avis sont publiés après une séance réalisée.</p>
        </main>
      )}
    </div>
  )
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
  const slots = coach.u3Slots.slice(0, 3)

  return (
    <div className="u3-screen u3-profile xp-profile">
      <header className="u3-topbar">
        <button type="button" className="u3-icon-btn" onClick={onBack} aria-label="Retour à l’explorateur">
          <Icon name="chevron-left" size={18} />
        </button>
        <span className="u3-topbar-title">Profil coach</span>
        <span className="u3-verified"><Icon name="shield" size={12} /> Vérifié</span>
      </header>

      <main className="u3-scroll u3-page u3-profile-scroll xp-profile-scroll">
        <div className="u3-profile-hero xp-profile-hero">
          <img src={coach.photo} alt={coach.name} />
          <span className="u3-profile-shade" />
          <span className="u3-profile-name">
            <span className="u3-eyebrow">COACH · {distanceLabel(coach.xpDistance)}</span>
            <strong>{coach.name}</strong>
            <em>{coach.xpAge} ans · {coach.city}</em>
          </span>
        </div>

        <div className="u3-profile-meta">
          <span className="u3-rating"><Icon name="star" size={12} /> {coach.rating} <em>· {coach.reviews} avis</em></span>
          <span className="u3-profile-price">{coach.price} €<em> / séance</em></span>
        </div>

        <p className="u3-bio">{coach.bio}</p>

        <div className="u3-tags">
          {coach.tags.map(t => <span key={t} className="u3-tag">{t}</span>)}
        </div>
        <p className="xp-formats">{coach.u3Formats.map(f => MODALITY_LABEL[f]).join(' · ')}</p>

        <section className="xp-block">
          <h2 className="xp-block-title">Avis d’élèves</h2>
          {coach.testimonial.map((review, i) => (
            <blockquote key={i} className="xp-review">
              <p>“{review.text}”</p>
              <span>{review.author} · séance vérifiée</span>
            </blockquote>
          ))}
        </section>

        <section className="xp-block">
          <h2 className="xp-block-title">Créneaux</h2>
          <div className="xp-slots">
            {slots.map(s => (
              <button
                key={s.id}
                type="button"
                className={'xp-slot' + (picked?.id === s.id ? ' is-on' : '')}
                onClick={() => { haptic('select'); onPick(s) }}
                aria-pressed={picked?.id === s.id}
              >
                <span>
                  <strong>{shortDate(s.date)} · {s.time}</strong>
                  <em>{MODALITY_LABEL[s.modality]} · {s.format === 'groupe' ? 'Groupe' : 'Individuel'} · {s.price} €</em>
                </span>
                <span className="xp-slot-radio">{picked?.id === s.id ? <U3Check size={10} /> : null}</span>
              </button>
            ))}
          </div>
        </section>

        <p className="u3-soft-note">
          <Icon name="lock" size={11} /> Vous choisirez ce que vous partagez avant de réserver.
        </p>
      </main>

      <footer className="u3-footer">
        <button type="button" className="u3-btn" onClick={onReserve} disabled={!picked}>
          Réserver une séance <U3Arrow />
        </button>
        {picked && <p className="u3-small-note">{shortDate(picked.date)} · {picked.time} · {picked.price} €</p>}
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

function MealSheet({ added, onClose, onAdd, onSeeJournal }: {
  added: boolean
  onClose: () => void
  onAdd: () => void
  onSeeJournal: () => void
}) {
  const [state, setState] = useState<'idle' | 'analyzing' | 'done'>(added ? 'done' : 'idle')

  return (
    <Sheet onClose={onClose} label="Repas du midi">
      <SheetHead eyebrow="JOURNAL DU JOUR" title="Le repas de midi" onClose={onClose} />
      <div className="u3-meal-photo">
        <img
          src="https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=900&q=80&auto=format&fit=crop"
          alt="Bol de quinoa, saumon et avocat"
        />
        <span className="u3-meal-caption"><Icon name="camera" size={13} /> Analyse de l’assiette</span>
      </div>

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
          <div className="u3-meal-result">
            <span><strong>620</strong><em>kcal</em></span>
            <span><strong>84</strong><em>équilibre</em></span>
            <span><strong>38</strong><em>g protéines</em></span>
          </div>
          <p className="u3-sheet-sub">Bonne densité en protéines et en fibres. Le dîner peut rester léger, avec des légumes verts.</p>
          <button type="button" className="u3-btn u3-sheet-btn" onClick={added ? onSeeJournal : onAdd}>
            {added ? 'Voir mon journal' : 'Ajouter à mon journal'}
          </button>
        </>
      )}

      {state === 'analyzing' && <AnalyzeTimer onDone={() => setState('done')} />}
    </Sheet>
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
    <Sheet onClose={onClose} label="Votre séance">
      <SheetHead eyebrow="PROCHAINE SÉANCE" title="Votre séance" onClose={onClose} />
      <div className="u3-confirm-card">
        <img src={coach.photo} alt="" />
        <span>
          <strong>{coach.name}</strong>
          <em>{dateLabel(booking.date)} · {booking.time}</em>
          <em>{MODALITY_LABEL[booking.modality]} · {FORMAT_LABEL[booking.format]} · {booking.price} €</em>
        </span>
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
    </Sheet>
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
