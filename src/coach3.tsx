import { useEffect, useRef, useState, type ReactNode, type UIEvent } from 'react'
import { Icon } from './Icon'
import { useStore, getUpcomingBookings, type CoacheeBooking, type CoacheeBookingRecord, type CoacheeShare } from './store'
import { haptic } from './haptics'
import { COACHES, type Coach } from './data'
import { U3Arrow, U3Check, U3Radar, type RadarAxis } from './design3'
import { Avatar } from './bits'
import { EvaLive } from './EvaLive'
import { XP_SEEDS, XP_USER, kmBetween, type XPCategory } from './xpCoaches'
import { XP_PARIS_SEEDS } from './xpParisCoaches'
import { coachFreebie, coachPrograms, coachReviews } from './xpProfile'
import { CoachMap } from './CoachMap'
import { clearCoacheeProfile, readCoacheeProfile, saveCoacheeProfile } from './session'
import evaMealBowl from './assets/eva-meal-bowl.jpg'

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
type Step = 'onboarding' | 'home' | 'carnet' | 'journal' | 'explorer' | 'messages' | 'profile' | 'coach' | 'booking' | 'confirmation'
type Tone = 'up' | 'down' | 'flat'
type HomeDomainKey = 'running' | 'strength' | 'nutrition' | 'sleep' | 'calm' | 'development' | 'weight'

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
  coach?: string
  origin?: string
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

const INITIAL_JOURNAL: JournalEntry[] = [
  { id: 'j2', date: 'Aujourd’hui', time: '12:30', kind: 'Repas', domain: 'Nutrition', value: 'Déjeuner', title: 'Nutrition · Déjeuner', note: 'Poulet, riz, légumes verts.', coach: 'Nora Benali', origin: 'Manuelle' },
  { id: 'j3', date: 'Aujourd’hui', time: '18:05', kind: 'Séance', domain: 'Marche', value: '32 min', title: 'Marche · 32 min', note: 'Allure souple, souffle régulier.', origin: 'Manuelle' },
  { id: 'j1', date: 'Hier', time: '07:40', kind: 'Humeur', domain: 'Réveil', value: 'Énergie 4/5', title: 'Réveil · Énergie 4/5', note: 'Nuit correcte, envie de bouger.', coach: 'Camille Renard', origin: 'Manuelle' },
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

const COACH_FALLBACK_PHOTO = 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=500&q=80&auto=format&fit=crop'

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
    photo: seed.photo || COACH_FALLBACK_PHOTO,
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

/* Un seul format de montant dans toute l’app. */
const EURO_FORMAT = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 })
function formatEuro(value: number) {
  return `${EURO_FORMAT.format(value)}\u00A0€`
}
function formatRating(value: number) {
  return value.toFixed(1).replace('.', ',')
}
function formatCity(value: string) {
  return value.replace(/\b(\d+)e\b/, '$1ᵉ')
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

export function CoacheeApp({ onExit, startAt = 'onboarding' }: { onExit: () => void; startAt?: 'onboarding' | 'home' }) {
  const {
    name, setName, theme, setTheme,
    coacheeShares, setCoacheeShares, coacheeBooking, setCoacheeBooking,
    coacheeBookings, addCoacheeBooking, cancelCoacheeBooking,
    coacheeTandems, setCoacheeTandems, followedCoachIds, toggleFollowCoach,
  } = useStore()

  const [step, setStep] = useState<Step>(startAt)
  const savedProfile = readCoacheeProfile()
  const [userName, setUserName] = useState(savedProfile?.name || (name && name !== 'Alex' ? name : ''))
  const [goal, setGoal] = useState('')
  const [domains, setDomains] = useState<V3Domain[]>(() => {
    const saved = savedProfile?.domains ?? []
    return saved.length > 0 ? saved as V3Domain[] : DOMAINS.map(d => d.id)
  })
  const [healthConnected, setHealthConnected] = useState(false)
  const [explorerCategory, setExplorerCategory] = useState<'all' | XPCategory>('all')
  const [explorerFormat, setExplorerFormat] = useState<'all' | Modality>('all')
  const [maxPrice, setMaxPrice] = useState(999)
  const [availableOnly, setAvailableOnly] = useState(false)
  const [explorerView, setExplorerView] = useState<'map' | 'list'>(() => {
    try { return window.localStorage.getItem('evol-explorer-view') === 'list' ? 'list' : 'map' } catch { return 'map' }
  })
  const chooseExplorerView = (next: 'map' | 'list') => {
    setExplorerView(next)
    try { window.localStorage.setItem('evol-explorer-view', next) } catch { /* stockage indisponible */ }
  }
  const [explorerSort, setExplorerSort] = useState<'distance' | 'price' | 'availability'>('distance')
  const [explorerPick, setExplorerPick] = useState<string | null>(null)
  const [explorerQuery, setExplorerQuery] = useState('')
  const [pickedSlot, setPickedSlot] = useState<U3Slot | null>(null)
  const [coach, setCoach] = useState<U3Coach | null>(null)
  const [slot, setSlot] = useState<U3Slot | null>(null)
  const [mealAdded, setMealAdded] = useState(false)
  const [mealView, setMealView] = useState(false)
  const [mealOpen, setMealOpen] = useState(false)
  const [metricOpen, setMetricOpen] = useState<Metric | null>(null)
  const [radarOpen, setRadarOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [paymentOpen, setPaymentOpen] = useState(false)
  const [paying, setPaying] = useState(false)
  const [confirmedBooking, setConfirmedBooking] = useState<CoacheeBooking | null>(null)
  const [sentMessages, setSentMessages] = useState<{ id: string; text: string; time: string }[]>([])
  const [sessionOpen, setSessionOpen] = useState(false)
  const [callOpen, setCallOpen] = useState(false)
  const [callCoach, setCallCoach] = useState<U3Coach | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [domainOpen, setDomainOpen] = useState<HomeDomainKey | null>(null)
  const [balanceOpen, setBalanceOpen] = useState<BalancePillar | null>(null)
  const [journal, setJournal] = useState<JournalEntry[]>(INITIAL_JOURNAL)
  const [evolutionValues, setEvolutionValues] = useState<EvolutionValues>(EVOLUTION_VALUES)
  const [cockpit, setCockpit] = useState<V3Domain | null>(null)
  const [cockpitPeriod, setCockpitPeriod] = useState<EvolutionPeriod>('semaine')
  const [manualDomain, setManualDomain] = useState<V3Domain | null>(null)
  const [photoIntent, setPhotoIntent] = useState<'capture' | 'meal'>('capture')
  const [captureMode, setCaptureMode] = useState<'menu' | 'session' | 'mood' | 'habit'>('menu')
  const [connectedSources, setConnectedSources] = useState<('watch' | 'scale')[]>([])
  const [unreadThreads, setUnreadThreads] = useState<string[]>(['camille', 'marc'])
  const [messagesInitial, setMessagesInitial] = useState<string | null>(null)
  const [readNotifications, setReadNotifications] = useState<string[]>([])
  const [cameraOpen, setCameraOpen] = useState(false)
  const [capturePhoto, setCapturePhoto] = useState<string | null>(null)
  const [mealPhoto, setMealPhoto] = useState<string | null>(null)
  const [evaOpen, setEvaOpen] = useState(false)
  const [textOpen, setTextOpen] = useState(false)
  const photoInputRef = useRef<HTMLInputElement>(null)
  const longPressTimer = useRef<number | null>(null)
  const longPressFired = useRef(false)

  const displayName = userName || name || 'Alex'
  const memberSince = new Date(savedProfile?.createdAt ?? Date.now()).getFullYear()
  const currentBooking = coacheeBooking

  useEffect(() => {
    if (!notice) return
    const t = setTimeout(() => setNotice(null), 2800)
    return () => clearTimeout(t)
  }, [notice])

  /* Les domaines sont la source unique de l’Évolution et du Profil. */
  useEffect(() => {
    if (!userName.trim()) return
    saveCoacheeProfile({ domains })
  }, [domains, userName])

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
        address: undefined,
      }
      setCoacheeBooking(booking)
      setConfirmedBooking(booking)
      addCoacheeBooking({
        id: `${slot.id}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        coachId: coach.id,
        coachName: coach.name,
        photo: coach.photo,
        date: slot.date,
        time: slot.time,
        durationMin: booking.duration,
        modality: booking.modality === 'presentiel' ? 'presentiel' : 'visio',
        price: booking.price,
        status: 'confirmed',
        createdAt: new Date().toISOString(),
      })
      setPaymentOpen(false)
      setPaying(false)
      setStep('confirmation')
      haptic('success')
    }, 1150)
    return () => clearTimeout(t)
  }, [paying, coach, slot, setCoacheeBooking, addCoacheeBooking])

  const finishOnboarding = (destination: 'home' | 'explorer', health: boolean) => {
    haptic('success')
    const finalName = userName.trim() || 'Alex'
    setName(finalName)
    setHealthConnected(health)
    saveCoacheeProfile({ name: finalName, onboarded: true, step: 3, wantsCoach: destination === 'explorer', domains })
    setStep(destination === 'explorer' ? 'explorer' : 'home')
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

  const openPayment = (c: U3Coach) => {
    setCoach(c)
    setPaymentOpen(true)
  }

  const openMeal = () => {
    setMealPhoto(null)
    setMealOpen(true)
  }

  const closeMeal = () => {
    if (mealPhoto?.startsWith('blob:')) URL.revokeObjectURL(mealPhoto)
    setMealPhoto(null)
    setMealView(false)
    setMealOpen(false)
  }

  /* Le carnet et les cartes de domaine avancent ensemble :
     une seule saisie met à jour les deux. */
  const appendJournal = (entry: JournalEntry) => {
    setJournal(prev => [entry, ...prev])
    setEvolutionValues(prev => applyJournalToEvolution(prev, entry))
  }

  const addMeal = (kcal: number) => {
    haptic('light')
    setMealAdded(true)
    setMealOpen(false)
    setMetricOpen(null)
    appendJournal({
      id: `j-meal-${Date.now()}`,
      date: 'Aujourd’hui',
      time: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
      kind: 'Repas',
      title: 'Déjeuner · assiette analysée par EVA',
      note: `${kcal} kcal · 38 g de protéines · 9 g de fibres.`,
      photo: mealPhoto ?? undefined,
      coach: 'Nora Benali',
      origin: 'EVA',
    })
    setNotice('Repas ajouté. Votre équilibre est à jour.')
    setCoacheeShares(prev => prev.map(share => ({
      ...share,
      metrics: shareMetricList(share.metrics.map(m => m.key), true, share.goal),
    })))
    setMealPhoto(null)
  }

  const exportCoacheeData = () => {
    const payload = {
      profil: { name: displayName, goal, domains, theme, healthConnected },
      journal: journal.map(entry => ({
        ...entry,
        photo: entry.photo && !entry.photo.startsWith('blob:') ? entry.photo : undefined,
      })),
      partages: coacheeShares,
      reservation: coacheeBooking,
      tandems: coacheeTandems,
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'evol-donnees.json'
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
    haptic('success')
    setNotice('Export prêt. Le fichier est dans vos téléchargements.')
  }

  const pushJournal = (kind: JournalEntry['kind'], title: string, note?: string, origin?: string) => {
    const time = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
    appendJournal({
      id: `j-${Date.now()}`,
      date: 'Aujourd’hui',
      time,
      kind,
      title,
      note,
      photo: kind === 'Transformation' ? capturePhoto ?? undefined : undefined,
      coach: kind === 'Repas' ? 'Nora Benali' : kind === 'Humeur' ? 'Camille Renard' : '',
      origin: origin ?? (kind === 'Transformation' ? 'Photo' : 'Manuelle'),
    })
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
    haptic('light')
    if (photoIntent === 'meal') {
      setPhotoIntent('capture')
      setMealPhoto(url)
      setMealOpen(true)
      return
    }
    setCapturePhoto(url)
    setCameraOpen(true)
  }

  const openCockpit = (domain: V3Domain, period: EvolutionPeriod = 'semaine') => {
    setCockpitPeriod(period)
    setCockpit(domain)
  }

  const saveManualValue = (domain: V3Domain, input: number) => {
    if (!Number.isFinite(input) || input <= 0) return
    const internal = domain === 'bien-etre' ? Math.round(input * 60) : Math.round(input)
    setEvolutionValues(prev => ({
      semaine: { ...prev.semaine, [domain]: internal },
      mois: { ...prev.mois, [domain]: internal },
    }))
    const time = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
    setJournal(prev => [{
      id: `j-value-${Date.now()}`,
      date: 'Aujourd’hui',
      time,
      kind: 'Note',
      domain: DOMAIN_LABEL[domain],
      value: domain === 'nutrition'
        ? `${evolutionNumber(internal)} kcal`
        : domain === 'bien-etre'
          ? `Sommeil ${evolutionTime(internal)}`
          : `${evolutionTime(internal)} min`,
      title: `${DOMAIN_LABEL[domain]} · valeur saisie`,
      note: 'Valeur ajoutée à la main.',
      origin: 'Manuelle',
    }, ...prev])
    setManualDomain(null)
    haptic('success')
    setNotice('Valeur enregistrée. La carte est à jour.')
  }

  const startCameraPress = () => {
    longPressFired.current = false
    if (longPressTimer.current) window.clearTimeout(longPressTimer.current)
    longPressTimer.current = window.setTimeout(() => {
      longPressFired.current = true
      haptic('light')
      setTextOpen(true)
      window.setTimeout(() => { longPressFired.current = false }, 1200)
    }, 520)
  }

  const endCameraPress = () => {
    if (longPressTimer.current) window.clearTimeout(longPressTimer.current)
    longPressTimer.current = null
  }

  const takePhoto = () => {
    if (longPressFired.current) { longPressFired.current = false; return }
    setPhotoIntent('capture')
    photoInputRef.current?.click()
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

  const bookingSlots = coach ? [...upcomingSlots(coach.u3Slots), ...extraSlots(coach)] : []

  const axes = radarAxes(mealAdded)

  const showNav = step === 'home' || step === 'carnet' || step === 'messages' || step === 'explorer' || step === 'profile'

  const sessionBooking = confirmedBooking ?? currentBooking
  const sessionCoach = sessionBooking ? U3_COACHES.find(c => c.id === sessionBooking.coachId) ?? null : null
  const homeBooking = getUpcomingBookings(coacheeBookings)[0] ?? null
  const homeCoach = homeBooking ? U3_COACHES.find(c => c.id === homeBooking.coachId) ?? null : null

  /* Une notification n’existe que si son élément existe. */
  const devReading = evolutionReading('semaine', 'developpement', evolutionValues)
  const tomorrowIso = (() => {
    const next = new Date()
    next.setDate(next.getDate() + 1)
    return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}-${String(next.getDate()).padStart(2, '0')}`
  })()
  const sessionNotificationTitle = sessionBooking
    ? sessionBooking.date === localIsoDate()
      ? `Séance aujourd’hui à ${sessionBooking.time}`
      : sessionBooking.date === tomorrowIso
        ? `Séance demain à ${sessionBooking.time}`
        : `Séance ${dateLabel(sessionBooking.date).toLowerCase()} à ${sessionBooking.time}`
    : ''
  const mealEntry = journal.find(entry => entry.kind === 'Repas')
  const homeNotifications = [
    ...(unreadThreads.includes('camille') ? [{
      id: 'reply-camille',
      title: 'Camille vous a répondu',
      body: 'Belle densité de protéines. On ajuste les légumes ce soir ?',
      time: '08:12',
      icon: 'chat',
      target: 'chat:camille',
    }] : []),
    ...(mealEntry ? [{
      id: 'meal-analysis',
      title: 'Votre plat est analysé',
      body: `${mealEntry.value ?? 'Déjeuner'} · ${mealEntry.note ?? 'Analyse EVA disponible.'}`,
      time: mealEntry.time,
      icon: 'utensils',
      target: 'meal',
    }] : []),
    ...(sessionBooking ? [{
      id: 'session-next',
      title: sessionNotificationTitle,
      body: `${sessionBooking.coachName} · ${sessionBooking.duration} min · ${MODALITY_LABEL[sessionBooking.modality].toLowerCase()}`,
      time: 'hier',
      icon: 'calendar',
      target: 'session',
    }] : []),
    {
      id: 'goal-validated',
      title: 'Marc a validé votre objectif',
      body: `Développement · ${devReading.display}${devReading.unit ? ` ${devReading.unit}` : ''} ${devReading.goalText}.`,
      time: 'hier',
      icon: 'target',
      target: 'developpement',
    },
    ...(connectedSources.includes('scale') ? [{
      id: 'scale-connected',
      title: 'Balance connectée',
      body: 'Poids et heure disponibles dans Bien-être.',
      time: 'maintenant',
      icon: 'scale',
      target: 'bien-etre',
    }] : []),
    ...(unreadThreads.includes('marc') ? [{
      id: 'message-marc',
      title: 'Nouveau message',
      body: 'Marc : Votre séance de jeudi est confirmée.',
      time: 'hier',
      icon: 'chat',
      target: 'inbox',
    }] : []),
  ].map(item => ({ ...item, unread: !readNotifications.includes(item.id) }))
  const unreadCount = homeNotifications.filter(item => item.unread).length

  const markThreadRead = (coachId: string) => {
    setUnreadThreads(prev => prev.filter(id => id !== coachId))
  }

  const markAllThreadsRead = () => setUnreadThreads([])

  const openNotification = (notification: { id: string; target: string }) => {
    haptic('light')
    setReadNotifications(prev => prev.includes(notification.id) ? prev : [...prev, notification.id])
    if (notification.target.startsWith('chat:')) {
      setMessagesInitial(null)
      setStep('messages')
      return
    }
    if (notification.target === 'inbox') {
      setMessagesInitial(null)
      setStep('messages')
      return
    }
    if (notification.target === 'session') {
      if (sessionBooking) setSessionOpen(true)
      return
    }
    if (notification.target === 'meal') {
      setMealPhoto(null)
      setMealView(true)
      setMealOpen(true)
      return
    }
    setCockpitPeriod('semaine')
    setCockpit(notification.target as V3Domain)
  }

  const readAllNotifications = () => {
    haptic('success')
    setReadNotifications(homeNotifications.map(item => item.id))
    setUnreadThreads([])
  }

  const toggleSource = (id: 'watch' | 'scale' | 'health') => {
    haptic('select')
    if (id === 'health') { setHealthConnected(value => !value); return }
    setConnectedSources(prev => prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id])
  }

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
          sessionBooking={homeBooking}
          sessionCoach={homeCoach}
          notifications={homeNotifications}
          unreadCount={unreadCount}
          entries={journal}
          onOpenJournal={() => { haptic('light'); setStep('journal') }}
          onNotification={openNotification}
          onReadAll={readAllNotifications}
          onJoinCall={() => { haptic('light'); setSessionOpen(false); setCallCoach(homeCoach); setCallOpen(true) }}
          onOpenSession={() => { haptic('light'); setSessionOpen(true) }}
          onMessages={() => { haptic('light'); setMessagesInitial(null); setStep('messages') }}
        />
      )}

      {step === 'carnet' && (
        <Carnet
          entries={journal}
          coachIds={followedCoachIds}
          domains={domains}
          values={evolutionValues}
          onSetDomains={setDomains}
          onOpenJournal={() => { haptic('light'); setStep('journal') }}
          onOpenDomain={openCockpit}
          onExplore={() => { haptic('light'); setStep('explorer') }}
        />
      )}

      {cockpit && (
        <DomainCockpit
          domain={cockpit}
          reading={evolutionReading(cockpitPeriod, cockpit, evolutionValues)}
          coachIds={followedCoachIds}
          nutritionWeek={evolutionValues.semaine.nutrition}
          onFollowCoach={id => { haptic('select'); toggleFollowCoach(id) }}
          connectedSources={connectedSources}
          healthConnected={healthConnected}
          onToggleSource={toggleSource}
          onClose={() => { haptic('light'); setCockpit(null) }}
          onChat={() => {
            setCockpit(null)
            setMessagesInitial(null)
            setStep('messages')
          }}
          onCapture={kind => {
            setCockpit(null)
            setCapturePhoto(null)
            setCaptureMode(kind === 'Séance' ? 'session' : kind === 'Humeur' ? 'mood' : 'habit')
            setCameraOpen(true)
          }}
          onPhoto={() => {
            setCockpit(null)
            setPhotoIntent('meal')
            setMealPhoto(null)
            photoInputRef.current?.click()
          }}
          onManual={() => { setManualDomain(cockpit); setCockpit(null) }}
        />
      )}

      {manualDomain && (
        <ValueSheet
          domain={manualDomain}
          onClose={() => setManualDomain(null)}
          onAdd={value => saveManualValue(manualDomain!, value)}
        />
      )}

      {step === 'journal' && (
        <EvolutionJournal
          entries={journal}
          onAdd={appendJournal}
          onBack={() => { haptic('light'); setStep('carnet') }}
        />
      )}

      {step === 'messages' && (
        <MessagesScreen
          bookings={coacheeBookings}
          sent={sentMessages}
          initialThread={messagesInitial}
          unreadThreads={unreadThreads}
          onThreadRead={markThreadRead}
          onReadAll={markAllThreadsRead}
          onSend={text => setSentMessages(prev => [...prev, { id: `m-${Date.now()}`, text, time: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) }])}
          onOpenCoach={c => {
            const full = U3_COACHES.find(item => item.id === c.id)
            if (!full) return
            setMessagesInitial(null)
            openCoach(full)
          }}
          onCall={c => {
            const full = U3_COACHES.find(item => item.id === c.id)
            if (!full) return
            setCallCoach(full)
            setCallOpen(true)
          }}
        />
      )}

      {step === 'profile' && (
        <Profile
          name={displayName}
          memberSince={memberSince}
          goal={goal}
          domains={domains}
          health={healthConnected}
          theme={theme}
          onName={setUserName}
          onGoal={setGoal}
          onToggleDomain={toggleDomain}
          onToggleHealth={() => setHealthConnected(v => !v)}
          onOpenWeight={() => setDomainOpen('weight')}
          onExit={onExit}
          onOpenSettings={() => setSettingsOpen(true)}
          onTheme={setTheme}
          onExportData={exportCoacheeData}
          onDeleteAccount={() => {
            setCoacheeShares([])
            setCoacheeBooking(null)
            setCoacheeTandems([])
            clearCoacheeProfile()
            onExit()
          }}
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
          onView={chooseExplorerView}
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
            setSlot(pickedSlot ?? null)
            setStep('booking')
          }}
          onMessage={() => { setMessagesInitial(coach.id); setStep('messages') }}
        />
      )}

      {step === 'booking' && coach && (
        <Booking
          coach={coach}
          slots={bookingSlots}
          selected={slot}
          onSelect={setSlot}
          onBack={() => setStep('coach')}
          onContinue={() => openPayment(coach)}
        />
      )}

      {step === 'confirmation' && sessionBooking && sessionCoach && (
        <Confirmation
          booking={sessionBooking}
          coach={sessionCoach}
          onHome={() => setStep('home')}
        />
      )}

      {showNav && (
        <nav className="u3-nav u3-nav5" aria-label="Navigation principale">
          <button type="button" className={'u3-nav-btn' + (step === 'home' ? ' is-on' : '')} onClick={() => setStep('home')} aria-label="Accueil" aria-current={step === 'home' ? 'page' : undefined}>
            <Icon name="home" size={20} strokeWidth={1.7} />
            <span className="u3-nav-label">Accueil</span>
          </button>
          <button type="button" className={'u3-nav-btn' + (step === 'carnet' ? ' is-on' : '')} onClick={() => setStep('carnet')} aria-label="Évolution" aria-current={step === 'carnet' ? 'page' : undefined}>
            <Icon name="evol-ring" size={20} strokeWidth={1.7} />
            <span className="u3-nav-label">Évolution</span>
          </button>
          <button
            type="button"
            className="u3-cam-btn"
            onClick={takePhoto}
            onPointerDown={startCameraPress}
            onPointerUp={endCameraPress}
            onPointerLeave={endCameraPress}
            onPointerCancel={endCameraPress}
            onContextMenu={e => e.preventDefault()}
            aria-label="Prendre une photo. Appui long pour écrire une note."
          >
            <span><Icon name="camera" size={21} strokeWidth={1.7} /></span>
          </button>
          <button type="button" className={'u3-nav-btn' + (step === 'explorer' ? ' is-on' : '')} onClick={() => setStep('explorer')} aria-label="Explorer" aria-current={step === 'explorer' ? 'page' : undefined}>
            <Icon name="compass" size={20} strokeWidth={1.7} />
            <span className="u3-nav-label">Explorer</span>
          </button>
          <button type="button" className={'u3-nav-btn' + (step === 'profile' ? ' is-on' : '')} onClick={() => setStep('profile')} aria-label="Profil" aria-current={step === 'profile' ? 'page' : undefined}>
            <Icon name="user" size={20} strokeWidth={1.7} />
            <span className="u3-nav-label">Profil</span>
          </button>
        </nav>
      )}

      {evaOpen && (
        <EvaLive
          name={displayName}
          onClose={() => setEvaOpen(false)}
          onPickPhoto={file => {
            const url = URL.createObjectURL(file)
            setMealPhoto(url)
            setEvaOpen(false)
            setMealOpen(true)
          }}
          onOpenJournal={() => { setEvaOpen(false); setStep('carnet') }}
          onAddJournal={() => {
            pushJournal('Séance', 'Synthèse de séance · renforcement', '45 min · 3 séries de squats, 2 de fentes, 1 gainage. Énergie 4/5, sommeil 7 h 12.', 'EVA')
            setEvaOpen(false)
            setStep('carnet')
            setNotice('Synthèse ajoutée à votre carnet.')
          }}
          onOpenExplorer={() => { setEvaOpen(false); setStep('explorer') }}
        />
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
          added={mealAdded || mealView}
          photo={mealPhoto ?? evaMealBowl}
          autoAnalyze={Boolean(mealPhoto)}
          onClose={closeMeal}
          onAdd={addMeal}
          onSeeJournal={() => { setMealOpen(false); setMealPhoto(null); setMealView(false); setStep('carnet') }}
        />
      )}

      {domainOpen && (
        <DomainSheet
          domain={domainOpen}
          mealAdded={mealAdded}
          onClose={() => setDomainOpen(null)}
          onAddPhoto={() => { setDomainOpen(null); photoInputRef.current?.click() }}
          onHome={() => { setDomainOpen(null); setStep('home') }}
          onOpenCarnet={() => { setDomainOpen(null); setStep('carnet') }}
          onWork={() => { setDomainOpen(null); setStep('explorer') }}
        />
      )}

      {metricOpen && (
        <MetricSheet
          metric={metricOpen}
          onClose={() => setMetricOpen(null)}
          onAction={m => {
            if (m.key === 'nutrition' || m.key === 'meals' || m.key === 'calories' || m.key === 'balance' || m.key === 'protein') {
              setMetricOpen(null)
              openMeal()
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
            if (p.id === 'nutrition') openMeal()
            else setCameraOpen(true)
          }}
        />
      )}

      {cameraOpen && (
        <CaptureSheet
          photo={capturePhoto}
          initialMode={captureMode}
          onClose={() => { setCameraOpen(false); setCapturePhoto(null); setCaptureMode('menu') }}
          onChoosePhoto={() => { setCapturePhoto(null); setPhotoIntent('capture'); photoInputRef.current?.click() }}
          onFinish={(kind, title, note) => { finishCapture(kind, title, note); setCaptureMode('menu') }}
        />
      )}

      {textOpen && (
        <TextEntrySheet
          onClose={() => setTextOpen(false)}
          onAdd={text => {
            pushJournal('Note', text)
            setTextOpen(false)
            setNotice('Note ajoutée à votre carnet.')
          }}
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
          onJoinCall={() => { setSessionOpen(false); setCallCoach(sessionCoach); setCallOpen(true) }}
          onOpenCoach={() => { setSessionOpen(false); openCoach(sessionCoach) }}
          onCancel={() => {
            cancelCoacheeBooking(sessionBooking)
            setCoacheeBooking(null)
            setConfirmedBooking(null)
            setSessionOpen(false)
            setNotice('Séance annulée. L’agenda de votre coach est à jour.')
          }}
        />
      )}

      {callOpen && callCoach && (
        <CallStage
          coach={callCoach}
          selfName={displayName}
          onClose={() => { setCallOpen(false); setCallCoach(null); setSessionOpen(true) }}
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

/* Orbite : trois anneaux (200, 270, 335 px) et six visages (48, 34, 26 px). */
const ONB_ORBIT = [
  { coach: COACHES[0], size: 48, left: '89.4%', top: '80.8%', duration: '9s', delay: '-1.2s' },
  { coach: COACHES[1], size: 48, left: '10.6%', top: '80.8%', duration: '7.6s', delay: '-3.4s' },
  { coach: COACHES[2], size: 34, left: '70.2%', top: '15.1%', duration: '11s', delay: '-0.6s' },
  { coach: COACHES[3], size: 34, left: '29.8%', top: '15.1%', duration: '8.4s', delay: '-4.8s' },
  { coach: COACHES[4], size: 26, left: '78.4%', top: '40.8%', duration: '10.2s', delay: '-2.2s' },
  { coach: COACHES[5], size: 26, left: '21.6%', top: '40.8%', duration: '7.2s', delay: '-5.6s' },
] as const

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
  const [step, setStep] = useState(() => Math.min(2, Math.max(0, initialStep)))
  const [wantsCoach, setWantsCoach] = useState<boolean | null>(initialWantsCoach)
  const onStepRef = useRef(onStep)
  onStepRef.current = onStep

  useEffect(() => {
    onStepRef.current?.(step, wantsCoach)
  }, [step, wantsCoach])
  const canContinue = name.trim().length > 0

  const goBack = () => setStep(value => Math.max(0, value - 1))

  const close = () => onExit()

  const pickCoach = (now: boolean) => {
    haptic('select')
    setWantsCoach(now)
    onFinish(now ? 'explorer' : 'home', false)
  }

  const nextFromName = () => {
    if (!canContinue) return
    haptic('select')
    setStep(1)
  }

  const nameWidth = `${Math.min(16, Math.max(7, name.length + 2))}ch`

  return (
    <div className="u3-screen onb4">
      <header className="onb4-top">
        {step > 0
          ? <button type="button" className="onb4-nav" onClick={goBack} aria-label="Retour"><Icon name="chevron-left" size={19} /></button>
          : <span className="onb4-top-slot" aria-hidden="true" />}
        <div className="onb4-progress" role="group" aria-label={`Étape ${step + 1} sur 3`}>
          {[0, 1, 2].map(i => <i key={i} className={i === step ? 'is-on' : ''} />)}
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
              <div className="onb4-orbit">
                <span className="onb4-ring is-outer" aria-hidden="true" />
                <span className="onb4-ring is-mid" aria-hidden="true" />
                <span className="onb4-ring is-inner" aria-hidden="true" />
                {ONB_ORBIT.map(face => (
                  <span
                    key={face.coach.id}
                    className={'onb4-face is-' + face.size}
                    style={{ left: face.left, top: face.top, animationDuration: face.duration, animationDelay: face.delay }}
                    aria-hidden="true"
                  >
                    <Avatar hue={face.coach.hue} initials={face.coach.initials} photo={face.coach.photo} size={face.size} />
                  </span>
                ))}
                <p className="onb4-orbit-copy">Un coach,<br />ou <span>plusieurs</span>,<br />autour de vous.</p>
              </div>
            </div>
          </main>
          <footer className="onb4-foot">
            <button type="button" className="onb4-btn is-primary" onClick={() => { haptic('select'); setStep(2) }}>Continuer</button>
          </footer>
        </>
      )}

      {step === 2 && (
        <>
          <main className="onb4-main onb4-main-choice">
            <div className="onb4-choice-block">
              <h1 className="onb4-question-lg">Voulez-vous un coach maintenant ou plus tard ?</h1>
              <div className="onb4-choices" role="group" aria-label="Choisir le moment">
                <button
                  type="button"
                  className={'onb4-choice' + (wantsCoach === true ? ' is-on' : '')}
                  aria-pressed={wantsCoach === true}
                  onClick={() => { haptic('select'); setWantsCoach(true) }}
                >
                  <span className="onb4-choice-icon" aria-hidden="true"><Icon name="compass" size={18} /></span>
                  <span className="onb4-choice-label">Maintenant</span>
                </button>
                <button
                  type="button"
                  className={'onb4-choice' + (wantsCoach === false ? ' is-on' : '')}
                  aria-pressed={wantsCoach === false}
                  onClick={() => { haptic('select'); setWantsCoach(false) }}
                >
                  <span className="onb4-choice-icon" aria-hidden="true"><Icon name="clock" size={18} /></span>
                  <span className="onb4-choice-label">Plus tard</span>
                </button>
              </div>
            </div>
          </main>
          <footer className="onb4-foot">
            <button type="button" className="onb4-btn is-primary" disabled={wantsCoach === null} onClick={() => pickCoach(wantsCoach === true)}>Continuer</button>
          </footer>
        </>
      )}

    </div>
  )
}

/* ============================================================
   2 · ACCUEIL
   ============================================================ */

const TESTIMONIALS = [
  { quote: 'Je me sens plus forte.', name: 'Julie', domain: 'Bien-être', photo: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=480&q=80&auto=format&fit=crop' },
  { quote: 'Enfin régulière !', name: 'Sarah', domain: 'Nutrition', photo: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=480&q=80&auto=format&fit=crop' },
  { quote: 'Un vrai déclic.', name: 'Inès', domain: 'Mobilité', photo: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=480&q=80&auto=format&fit=crop' },
  { quote: 'Mon sommeil s’est calmé.', name: 'Karim', domain: 'Sommeil', photo: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=480&q=80&auto=format&fit=crop' },
  { quote: 'J’ai retrouvé mon souffle.', name: 'Léa', domain: 'Respiration', photo: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=480&q=80&auto=format&fit=crop' },
  { quote: 'Des progrès sans pression.', name: 'Thomas', domain: 'Renforcement', photo: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=480&q=80&auto=format&fit=crop' },
]

type QuoteTheme = 'Mouvement' | 'Sommeil' | 'Nutrition' | 'Mental'

/* Citations courtes, sourcées, trois lignes maximum. */
const HM_QUOTES: { text: string; author: string; work: string; year: number | string; theme: QuoteTheme }[] = [
  { text: 'Un voyage de mille lieues commence par un pas.', author: 'Lao Tseu', work: 'Tao Te King', year: 'IVe siècle av. J.-C.', theme: 'Mouvement' },
  { text: 'On ne voit bien qu’avec le cœur. L’essentiel est invisible pour les yeux.', author: 'Antoine de Saint-Exupéry', work: 'Le Petit Prince', year: 1943, theme: 'Mental' },
  { text: 'Fais de ta vie un rêve, et d’un rêve, une réalité.', author: 'Antoine de Saint-Exupéry', work: 'Lettre à un otage', year: 1943, theme: 'Mouvement' },
  { text: 'La grandeur d’un métier est peut-être avant tout d’unir les hommes.', author: 'Antoine de Saint-Exupéry', work: 'Terre des hommes', year: 1939, theme: 'Mouvement' },
  { text: 'La motivation vous fait démarrer, l’habitude vous fait continuer.', author: 'Jim Rohn', work: 'The Art of Exceptional Living', year: 2001, theme: 'Mouvement' },
  { text: 'La discipline est le pont entre les objectifs et les accomplissements.', author: 'Jim Rohn', work: 'The Art of Exceptional Living', year: 2001, theme: 'Mental' },
  { text: 'L’enthousiasme est courant. La persévérance est rare.', author: 'Angela Duckworth', work: 'Grit', year: 2016, theme: 'Mental' },
  { text: 'J’ai échoué encore et encore. C’est pour cela que je réussis.', author: 'Michael Jordan', work: 'For the Love of the Game', year: 1998, theme: 'Mouvement' },
  { text: 'Le talent gagne des matchs, mais le travail d’équipe gagne des championnats.', author: 'Michael Jordan', work: 'For the Love of the Game', year: 1998, theme: 'Mouvement' },
  { text: 'Faites chaque jour une chose qui vous fait peur.', author: 'Eleanor Roosevelt', work: 'You Learn by Living', year: 1960, theme: 'Mental' },
  { text: 'Personne ne peut vous faire sentir inférieur sans votre consentement.', author: 'Eleanor Roosevelt', work: 'This Is My Story', year: 1937, theme: 'Mental' },
  { text: 'L’éducation est l’arme la plus puissante pour changer le monde.', author: 'Nelson Mandela', work: 'Un long chemin vers la liberté', year: 1994, theme: 'Mental' },
  { text: 'Dans la vie, rien n’est à craindre, tout est à comprendre.', author: 'Marie Curie', work: 'Pierre Curie', year: 1923, theme: 'Mental' },
  { text: 'Tu as pouvoir sur ton esprit, pas sur les événements.', author: 'Marc Aurèle', work: 'Pensées pour moi-même', year: 'IIe siècle', theme: 'Mental' },
  { text: 'Ce n’est pas que nous n’ayons pas le temps, c’est que nous en perdons beaucoup.', author: 'Sénèque', work: 'Lettres à Lucilius', year: 'Ier siècle', theme: 'Sommeil' },
  { text: 'Le courage, c’est de chercher la vérité et de la dire.', author: 'Jean Jaurès', work: 'Discours à la jeunesse', year: 1903, theme: 'Mental' },
  { text: 'Notre plus grande gloire n’est pas de ne jamais tomber, mais de se relever à chaque fois.', author: 'Confucius', work: 'Entretiens', year: 'Ve siècle av. J.-C.', theme: 'Mental' },
  { text: 'Tout ce que tu peux faire ou rêver de faire, commence-le.', author: 'W. H. Murray', work: 'The Scottish Himalayan Expedition', year: 1951, theme: 'Mouvement' },
  { text: 'L’important n’est pas de gagner, mais de participer.', author: 'Pierre de Coubertin', work: 'Mémoires olympiques', year: 1931, theme: 'Mouvement' },
  { text: 'La seule façon de faire du bon travail est d’aimer ce que vous faites.', author: 'Steve Jobs', work: 'Discours de Stanford', year: 2005, theme: 'Nutrition' },
]

function dailyQuoteIndex(length: number) {
  const days = Math.floor(Date.now() / 86_400_000)
  return ((days % length) + length) % length
}

function localIsoDate() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

/* Quatre vidéos Pexels, 720 × 1280, servies depuis /videos. */
const TESTIMONIAL_VIDEOS: Record<string, { src: string; poster: string; duration: string }> = {
  Julie: { src: 'videos/temoignage-1.mp4', poster: 'videos/temoignage-1.jpg', duration: '0:32' },
  Sarah: { src: 'videos/temoignage-2.mp4', poster: 'videos/temoignage-2.jpg', duration: '0:24' },
  'Inès': { src: 'videos/temoignage-3.mp4', poster: 'videos/temoignage-3.jpg', duration: '0:30' },
  Karim: { src: 'videos/temoignage-4.mp4', poster: 'videos/temoignage-4.jpg', duration: '0:30' },
}

function TestimonialCard({ quote, name, domain, photo, duration, onPlay }: {
  quote: string
  name: string
  domain: string
  photo: string
  duration?: string
  onPlay?: () => void
}) {
  return (
    <article className="tst-card" role="listitem" aria-label={`Témoignage de ${name}`}>
      <div className="tst-photo">
        <img src={photo} alt="" loading="lazy" />
        {onPlay && (
          <button
            type="button"
            className="tst-play"
            onClick={onPlay}
            aria-label={`Lire le témoignage de ${name}`}
          >
            <Icon name="play" size={16} />
          </button>
        )}
        {duration && <span className="tst-duration">{duration}</span>}
      </div>
      <div className="tst-body">
        <blockquote className="tst-quote">{quote}</blockquote>
        <p className="tst-person"><strong>{name}</strong><span>{domain}</span></p>
        <span className="tst-stars" aria-label="5 étoiles">
          {[0, 1, 2, 3, 4].map(star => <Icon key={star} name="star" size={10} filled />)}
        </span>
      </div>
    </article>
  )
}

type HomeNotification = { id: string; title: string; body: string; time: string; icon: string; target: string; unread: boolean }

function Home({
  name, sessionBooking, sessionCoach, notifications, unreadCount, entries,
  onNotification, onReadAll, onJoinCall, onOpenSession, onMessages, onOpenJournal,
}: {
  name: string
  sessionBooking: CoacheeBookingRecord | null
  sessionCoach: U3Coach | null
  notifications: HomeNotification[]
  unreadCount: number
  entries: JournalEntry[]
  onNotification: (notification: HomeNotification) => void
  onReadAll: () => void
  onJoinCall: () => void
  onOpenSession: () => void
  onMessages: () => void
  onOpenJournal: () => void
}) {
  const scroll = useTabScroll('home')
  const displayFirst = name === 'Nadila' ? 'Nana' : name
  const quote = HM_QUOTES[dailyQuoteIndex(HM_QUOTES.length)]
  const rawDate = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
  const todayLabel = rawDate.charAt(0).toUpperCase() + rawDate.slice(1)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [playerIndex, setPlayerIndex] = useState<number | null>(null)
  const [, setSessionClock] = useState(0)
  const isToday = sessionBooking ? sessionBooking.date === localIsoDate() : false
  const sessionDomain = sessionCoach ? DOMAIN_LABEL[sessionCoach.u3Domain] : null
  const videoTestimonials = TESTIMONIALS.filter(item => TESTIMONIAL_VIDEOS[item.name])

  useEffect(() => {
    if (!sessionBooking) return
    const timer = window.setInterval(() => setSessionClock(value => value + 1), 15000)
    return () => window.clearInterval(timer)
  }, [sessionBooking])

  useEffect(() => {
    const el = scroll.ref.current
    if (!el) return
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    el.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' })
  }, [scroll.ref])

  const startAt = sessionBooking ? new Date(`${sessionBooking.date}T${sessionBooking.time}:00`) : null
  const minutesToStart = startAt ? (startAt.getTime() - Date.now()) / 60000 : 0
  const sessionPhase: 'soon' | 'live' | 'done' = minutesToStart > 10 ? 'soon' : minutesToStart >= -15 ? 'live' : 'done'
  const openAt = startAt
    ? new Date(startAt.getTime() - 10 * 60000).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
    : ''
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  const tomorrowIso = `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, '0')}-${String(tomorrow.getDate()).padStart(2, '0')}`
  const openDay = sessionBooking
    ? sessionBooking.date === localIsoDate() ? 'aujourd’hui' : sessionBooking.date === tomorrowIso ? 'demain' : dateLabel(sessionBooking.date).toLowerCase()
    : ''

  const sessionCard = sessionBooking ? (
    <section className="hm-session-block" aria-label="Prochaine séance">
      <div className="hm-block-head">
        <span className="hm-eyebrow">PROCHAINE SÉANCE</span>
        <span className="hm-block-note">{isToday ? 'Aujourd’hui' : dateLabel(sessionBooking.date)}</span>
      </div>
      <div className="hm-session">
        <div className="hm-session-row">
          <span className="hm-session-time">{sessionBooking.time}</span>
          <span className="hm-session-who">
            {sessionBooking.photo
              ? <img src={sessionBooking.photo} alt="" />
              : sessionCoach && <img src={sessionCoach.photo} alt="" />}
            <span>
              <strong>{sessionBooking.coachName}</strong>
              <em>{sessionDomain ? `${sessionDomain} · ` : ''}{MODALITY_LABEL[sessionBooking.modality]} · {sessionBooking.durationMin} min · {sessionBooking.price} €</em>
            </span>
          </span>
        </div>
        {sessionBooking.modality === 'visio' ? (
          sessionPhase === 'done' ? (
            <button type="button" className="hm-session-cta is-done" onClick={() => { haptic('light'); onOpenSession() }}>
              Voir le compte rendu
            </button>
          ) : sessionPhase === 'live' ? (
            <button type="button" className="hm-session-cta" onClick={() => { haptic('light'); onJoinCall() }}>
              Rejoindre la visio
            </button>
          ) : (
            <div className="hm-session-wait">
              <button type="button" className="hm-session-cta is-soon" disabled>
                Rejoindre la visio
              </button>
              <span>Ouvre {openDay} à {openAt}</span>
            </div>
          )
        ) : sessionBooking.modality === 'presentiel' ? (
          <button type="button" className="hm-session-cta" onClick={() => { haptic('light'); onOpenSession() }}>
            Voir le lieu
          </button>
        ) : (
          <button type="button" className="hm-session-cta is-done" onClick={() => { haptic('light'); onOpenSession() }}>
            Voir la séance
          </button>
        )}
      </div>
    </section>
  ) : null

  const testimonialBlock = (
    <section className="hm-testimonials-block" aria-label="Témoignages">
      <div className="hm-block-head">
        <span className="hm-eyebrow">TÉMOIGNAGES</span>
      </div>
      <div className="tst-rail hm-tst-rail" role="list" tabIndex={0} aria-label="Témoignages, faites défiler horizontalement">
        {TESTIMONIALS.map(item => {
          const video = TESTIMONIAL_VIDEOS[item.name]
          const videoIndex = videoTestimonials.findIndex(entry => entry.name === item.name)
          return (
            <TestimonialCard
              key={item.name + item.quote}
              quote={item.quote}
              name={item.name}
              domain={item.domain}
              photo={video ? video.poster : item.photo}
              duration={video?.duration}
              onPlay={video ? () => { haptic('light'); setPlayerIndex(videoIndex) } : undefined}
            />
          )
        })}
      </div>
    </section>
  )

  /* Carnet compact : les deux dernières entrées, puis le carnet complet. */
  const journalBlock = (
    <section className="hm-journal-block" aria-label="Carnet d’évolution">
      <div className="hm-block-head">
        <span className="hm-eyebrow">CARNET D’ÉVOLUTION</span>
        <button type="button" className="hm-journal-all" onClick={onOpenJournal}>Tout voir</button>
      </div>
      <div className="hm-journal-card">
        {entries.slice(0, 2).map(entry => (
          <button type="button" className="hm-journal-row" key={entry.id} onClick={onOpenJournal}>
            <span className="hm-journal-date">{entry.date.toUpperCase()}</span>
            <span className="hm-journal-copy">
              <strong>{entry.note ?? entry.title}</strong>
              <em>{entry.domain ?? entry.kind} · {entry.kind}</em>
            </span>
          </button>
        ))}
      </div>
    </section>
  )

  return (
    <div className="u3-screen u3-home hm-home">
      <main ref={scroll.ref} onScroll={scroll.onScroll} className="u3-scroll u3-page hm-scroll">
        <header className="hm-head">
          <div className="hm-head-id">
            <p className="hm-date">{todayLabel}</p>
            <h1 className="hm-greeting">
              <span className="hm-hello">Bonjour</span>
              <span className="hm-name">{displayFirst}</span>
            </h1>
          </div>
          <div className="hm-head-actions">
            <button type="button" className="hm-bell" onClick={() => { haptic('light'); onMessages() }} aria-label="Messages">
              <Icon name="chat" size={17} />
            </button>
            <button
              type="button"
              className="hm-bell"
              onClick={() => { haptic('light'); setNotificationsOpen(true) }}
              aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} non lues` : 'Notifications'}
            >
              <Icon name="bell" size={17} />
              {unreadCount > 0 && <span className="hm-bell-dot" aria-hidden />}
            </button>
          </div>
        </header>

        <section className="hm-quote-block" aria-label="Citation du jour">
          <span className="hm-eyebrow">CITATION DU JOUR</span>
          <figure className="hm-quote">
            <span className="hm-quote-mark" aria-hidden>“</span>
            <blockquote>{quote.text}</blockquote>
            <figcaption><strong>{quote.author}</strong></figcaption>
          </figure>
        </section>

        {sessionCard}

        {testimonialBlock}

        {journalBlock}
      </main>

      {notificationsOpen && (
        <Sheet onClose={() => setNotificationsOpen(false)} label="Notifications">
          <div className="u3-sheet-head hm-notif-head">
            <div><span className="u3-eyebrow">NOTIFICATIONS</span><h2>Vos notifications.</h2></div>
            <button
              type="button"
              className="hm-notif-all"
              onClick={onReadAll}
              disabled={unreadCount === 0}
            >Tout lire</button>
            <button type="button" className="u3-icon-btn" onClick={() => setNotificationsOpen(false)} aria-label="Fermer">
              <Icon name="close" size={17} />
            </button>
          </div>
          <p className="u3-sheet-sub">Ce qui a bougé depuis votre dernière visite.</p>
          <div className="hm-notif-list">
            {notifications.map(notification => (
              <button
                type="button"
                key={notification.id}
                className={'hm-notif' + (notification.unread ? ' is-unread' : '')}
                onClick={() => { setNotificationsOpen(false); onNotification(notification) }}
              >
                <span className="hm-notif-ico"><Icon name={notification.icon} size={14} /></span>
                <span className="hm-notif-main">
                  <span className="hm-notif-top">
                    <strong>{notification.title}</strong>
                    <span className="hm-notif-time">{notification.time}</span>
                  </span>
                  <span className="hm-notif-body">{notification.body}</span>
                </span>
                {notification.unread && <span className="hm-notif-dot" aria-hidden />}
              </button>
            ))}
          </div>
          <p className="u3-privacy"><Icon name="lock" size={11} /> Vos notifications restent privées.</p>
        </Sheet>
      )}

      {playerIndex !== null && (
        <TestimonialPlayer
          items={videoTestimonials}
          index={playerIndex}
          onIndex={setPlayerIndex}
          onClose={() => setPlayerIndex(null)}
        />
      )}
    </div>
  )
}

/* Lecteur plein écran : la vidéo en fond, la citation en bas. */
function TestimonialPlayer({ items, index, onIndex, onClose }: {
  items: typeof TESTIMONIALS
  index: number
  onIndex: (index: number) => void
  onClose: () => void
}) {
  const item = items[index]
  const video = item ? TESTIMONIAL_VIDEOS[item.name] : null
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    const element = videoRef.current
    if (!element) return
    setProgress(0)
    element.currentTime = 0
    element.muted = false
    element.play().catch(() => { /* lecture bloquée par le navigateur */ })
    return () => { element.pause(); element.muted = true }
  }, [index])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  if (!item || !video) return null
  const close = () => {
    const element = videoRef.current
    if (element) { element.pause(); element.muted = true }
    onClose()
  }
  const next = () => onIndex((index + 1) % items.length)

  return (
    <div className="hm-player" role="dialog" aria-modal="true" aria-label={`Témoignage de ${item.name}`}>
      <video
        ref={videoRef}
        className="hm-player-video"
        src={video.src}
        poster={video.poster}
        playsInline
        preload="metadata"
        onTimeUpdate={event => {
          const element = event.currentTarget
          const duration = element.duration
          setProgress(duration > 0 ? Math.min(1, element.currentTime / duration) : 0)
        }}
      />
      <span className="hm-player-veil" aria-hidden />
      <span className="hm-player-progress"><i style={{ transform: `scaleX(${progress})` }} /></span>
      <button type="button" className="hm-player-close" onClick={close} aria-label="Fermer le témoignage">
        <Icon name="close" size={17} />
      </button>
      <div className="hm-player-copy">
        <p>« {item.quote} »</p>
        <strong>{item.name}</strong>
        <span>{item.domain}</span>
        <button type="button" className="hm-player-next" onClick={next}>
          Témoignage suivant <span aria-hidden>→</span>
        </button>
      </div>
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

/* La page Évolution lit une seule source de valeurs pour les anneaux,
   le centre, les cartes et la fiche détaillée d’un domaine. */
type EvolutionPeriod = 'semaine' | 'mois'
type EvolutionValues = Record<EvolutionPeriod, Record<V3Domain, number>>

const EVOLUTION_GOALS: Record<EvolutionPeriod, Record<V3Domain, number>> = {
  semaine: { sport: 210, nutrition: 2100, 'bien-etre': 480, developpement: 120 },
  mois: { sport: 900, nutrition: 2100, 'bien-etre': 480, developpement: 480 },
}

const EVOLUTION_VALUES: EvolutionValues = {
  semaine: { sport: 168, nutrition: 1860, 'bien-etre': 418, developpement: 42 },
  mois: { sport: 680, nutrition: 1910, 'bien-etre': 424, developpement: 190 },
}

/* Bloc de 250 px, centre à 125. Les quatre rayons laissent 141 px libres. */
const EVOLUTION_RING_CENTER = 125
const EVOLUTION_RADII: Record<V3Domain, number> = { sport: 112, nutrition: 99, 'bien-etre': 86, developpement: 74 }

function evolutionPad(value: number) {
  return String(Math.round(value)).padStart(2, '0')
}

function evolutionTime(minutes: number): string {
  const total = Math.max(0, Math.round(minutes))
  const hours = Math.floor(total / 60)
  const rest = total % 60
  if (hours <= 0) return String(rest)
  return rest > 0 ? `${hours} h ${evolutionPad(rest)}` : `${hours} h`
}

function evolutionNumber(value: number): string {
  return Math.round(value).toLocaleString('fr-FR')
}

/* Le texte du centre et la carte lisent exactement la même valeur. */
function evolutionReading(period: EvolutionPeriod, domain: V3Domain, values: EvolutionValues) {
  const value = values[period][domain]
  const goal = EVOLUTION_GOALS[period][domain]
  const unit = domain === 'nutrition' ? 'kcal' : value < 60 && goal <= 120 ? 'min' : undefined
  const display = domain === 'nutrition' ? evolutionNumber(value) : evolutionTime(value)
  const goalText = domain === 'nutrition'
    ? `sur ${evolutionNumber(goal)} par jour`
    : domain === 'bien-etre'
      ? `sur ${evolutionTime(goal)} par nuit`
      : `sur ${evolutionTime(goal)}`
  const centerGoal = domain === 'nutrition' ? `sur ${evolutionNumber(goal)} kcal` : goalText
  return { value, goal, display, unit, goalText, centerGoal, ratio: goal > 0 ? value / goal : 0 }
}

/* Un seul arc continu par anneau, du haut (12 h) dans le sens horaire. */
function evolutionArc(ratio: number, radius: number): string {
  if (ratio <= 0) return ''
  const fraction = Math.min(ratio, 1)
  const end = 360 * fraction - 0.6
  const point = (angle: number) => {
    const radians = ((angle - 90) * Math.PI) / 180
    return [
      EVOLUTION_RING_CENTER + radius * Math.cos(radians),
      EVOLUTION_RING_CENTER + radius * Math.sin(radians),
    ]
  }
  const [x1, y1] = point(0)
  const [x2, y2] = point(end)
  return `M ${x1} ${y1} A ${radius} ${radius} 0 ${end > 180 ? 1 : 0} 1 ${x2} ${y2}`
}

function evolutionDomainForEntry(entry: JournalEntry): V3Domain | null {
  if (entry.kind === 'Repas') return 'nutrition'
  if (entry.kind === 'Séance') return 'sport'
  if (entry.kind === 'Habitude') return 'developpement'
  if (entry.kind === 'Humeur') return 'bien-etre'
  const source = `${entry.domain ?? ''} ${entry.title}`.toLowerCase()
  if (/nutrition|repas|déjeuner|dîner|petit-déj/.test(source)) return 'nutrition'
  if (/mouvement|marche|sport|séance|course|natation|renforcement/.test(source)) return 'sport'
  if (/développement|habitude|objectif|confiance/.test(source)) return 'developpement'
  if (/sommeil|réveil|humeur|bien|stress|calme|énergie/.test(source)) return 'bien-etre'
  return null
}

function entryMinutes(entry: JournalEntry): number | null {
  const match = `${entry.value ?? ''} ${entry.title}`.match(/(\d{1,3})\s*min\b/i)
  if (!match) return null
  const minutes = Number(match[1])
  return Number.isFinite(minutes) && minutes > 0 ? minutes : null
}

function entrySleep(entry: JournalEntry): { hours: number; minutes: number } | null {
  const match = `${entry.value ?? ''} ${entry.title}`.match(/(\d{1,2})\s*h\s*(\d{1,2})\b/i)
  if (!match) return null
  const hours = Number(match[1])
  const minutes = Number(match[2])
  if (!Number.isFinite(hours) || !Number.isFinite(minutes) || minutes > 59) return null
  return { hours, minutes }
}

/* Une entrée ajoutée au carnet met à jour la valeur du même domaine.
   Le calcul reste le même pour la carte et pour la fiche détaillée. */
function applyJournalToEvolution(values: EvolutionValues, entry: JournalEntry): EvolutionValues {
  const target = evolutionDomainForEntry(entry)
  if (!target) return values
  let add = 0
  let set: number | null = null
  if (target === 'sport') {
    add = entryMinutes(entry) ?? 20
  } else if (target === 'nutrition') {
    const kcal = `${entry.note ?? ''} ${entry.title}`.match(/(\d{3,4})\s*kcal/i)
    add = kcal ? Number(kcal[1]) : 320
  } else if (target === 'bien-etre') {
    const sleep = entrySleep(entry)
    set = sleep ? sleep.hours * 60 + sleep.minutes : null
  } else {
    add = entryMinutes(entry) ?? 20
  }
  const bump = (current: number) => (target === 'bien-etre' && set !== null ? set : current + add)
  return {
    semaine: { ...values.semaine, [target]: bump(values.semaine[target]) },
    mois: { ...values.mois, [target]: bump(values.mois[target]) },
  }
}

function coachV3Domains(coach: Coach): V3Domain[] {
  const result = new Set<V3Domain>()
  coach.domains.forEach(domain => {
    if (domain === 'Nutrition') result.add('nutrition')
    if (domain === 'Sommeil' || domain === 'Stress' || domain === 'Mental') result.add('bien-etre')
    if (domain === 'Mouvement' || domain === 'Sport') result.add('sport')
    if (domain === 'Organisation' || domain === 'Confiance') result.add('developpement')
  })
  return [...result]
}

const MONTHS_LONG = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']
const MONTHS_SHORT = ['janv', 'févr', 'mars', 'avr', 'mai', 'juin', 'juil', 'août', 'sept', 'oct', 'nov', 'déc']

function entryMonth(date: string): string {
  const now = new Date()
  if (/hier/i.test(date)) {
    const yesterday = new Date(now)
    yesterday.setDate(now.getDate() - 1)
    return MONTHS_LONG[yesterday.getMonth()].replace(/^./, c => c.toUpperCase()) + ' ' + yesterday.getFullYear()
  }
  if (/aujourd/i.test(date)) {
    return MONTHS_LONG[now.getMonth()].replace(/^./, c => c.toUpperCase()) + ' ' + now.getFullYear()
  }
  const match = date.match(/([a-zéûôî]{3,})/i)
  if (match) {
    const key = match[1].toLowerCase().slice(0, 4)
    const index = MONTHS_SHORT.findIndex(month => month.startsWith(key.slice(0, 3)))
    if (index >= 0) return MONTHS_LONG[index].replace(/^./, c => c.toUpperCase()) + ' ' + now.getFullYear()
  }
  return MONTHS_LONG[now.getMonth()].replace(/^./, c => c.toUpperCase()) + ' ' + now.getFullYear()
}

function entryOrigin(entry: JournalEntry): string {
  if (entry.origin) return entry.origin
  if (entry.source === 'eva-voice') return 'Note vocale'
  if (entry.photo) return 'Photo'
  if (entry.kind === 'Repas') return 'EVA'
  return 'Manuelle'
}

function usePrefersReducedMotion() {
  const [reduce, setReduce] = useState(false)
  useEffect(() => {
    const query = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    if (!query) return
    setReduce(query.matches)
    const onChange = (event: MediaQueryListEvent) => setReduce(event.matches)
    query.addEventListener?.('change', onChange)
    return () => query.removeEventListener?.('change', onChange)
  }, [])
  return reduce
}

/* Les chiffres montent en 500 ms, sans rebond. */
function CountUp({ value, format, reduce }: { value: number; format: (n: number) => string; reduce: boolean }) {
  const [shown, setShown] = useState(reduce || document.hidden ? value : 0)
  useEffect(() => {
    if (reduce || document.hidden) { setShown(value); return }
    let frame = 0
    const start = performance.now()
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / 500)
      const eased = 1 - Math.pow(1 - progress, 3)
      setShown(value * eased)
      if (progress < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [value, reduce])
  return <>{format(shown)}</>
}

function Carnet({ entries, coachIds, domains, values, onSetDomains, onOpenJournal, onOpenDomain, onExplore }: {
  entries: JournalEntry[]
  coachIds: string[]
  domains: V3Domain[]
  values: EvolutionValues
  onSetDomains: (ids: V3Domain[]) => void
  onOpenJournal: () => void
  onOpenDomain: (domain: V3Domain, period: EvolutionPeriod) => void
  onExplore: () => void
}) {
  const [selected, setSelected] = useState<V3Domain | null>(null)
  const [addOpen, setAddOpen] = useState(false)
  const [period, setPeriod] = useState<EvolutionPeriod>(() => {
    try { return window.localStorage.getItem('evol-evolution-period') === 'mois' ? 'mois' : 'semaine' } catch { return 'semaine' }
  })
  const reduce = usePrefersReducedMotion()
  const scroll = useTabScroll('carnet')
  const followedCoaches = coachIds
    .map(id => COACH_BY_ID.get(id))
    .filter((coach): coach is Coach => Boolean(coach))
  const latest = entries.slice(0, 3)
  const visibleDomains = DOMAINS.filter(domain => domains.includes(domain.id))
  const readings = visibleDomains.map(domain => ({ domain, ...evolutionReading(period, domain.id, values) }))
  const selectedReading = readings.find(reading => reading.domain.id === selected) ?? null

  /* Un domaine retiré ne peut pas rester sélectionné. */
  useEffect(() => {
    if (selected && !domains.includes(selected)) setSelected(null)
  }, [domains, selected])

  const choosePeriod = (next: EvolutionPeriod) => {
    if (next === period) return
    haptic('select')
    setPeriod(next)
    try { window.localStorage.setItem('evol-evolution-period', next) } catch { /* stockage indisponible */ }
  }

  const toggleDomain = (id: V3Domain) => {
    haptic('select')
    setSelected(current => (current === id ? null : id))
  }

  const openDomain = (id: V3Domain) => {
    haptic('light')
    setSelected(id)
    onOpenDomain(id, period)
  }

  const domainCoach = (id: V3Domain) => followedCoaches.find(coach => coachV3Domains(coach).includes(id)) ?? null

  return (
    <div className="u3-screen u3-carnet u3-evolution" onClick={() => setSelected(null)}>
      <span className="ev2-blob is-a" aria-hidden />
      <span className="ev2-blob is-b" aria-hidden />

      <main ref={scroll.ref} onScroll={scroll.onScroll} className="u3-scroll u3-page u3-carnet-scroll ev2-scroll">
        <header className="ev2-head">
          <h1>Évolution</h1>
          <div className="ev2-period" role="group" aria-label="Période affichée">
            <button
              type="button"
              className={period === 'semaine' ? 'is-on' : ''}
              aria-pressed={period === 'semaine'}
              onClick={event => { event.stopPropagation(); choosePeriod('semaine') }}
            >Semaine</button>
            <button
              type="button"
              className={period === 'mois' ? 'is-on' : ''}
              aria-pressed={period === 'mois'}
              onClick={event => { event.stopPropagation(); choosePeriod('mois') }}
            >Mois</button>
          </div>
        </header>

        <div className="ev2-coaches" aria-label="Coachs suivis">
          {followedCoaches.slice(0, 4).map(coach => (
            <div className="ev2-coach" key={coach.id}>
              <span className="ev2-coach-face"><img src={coach.photo} alt="" /></span>
              <span className="ev2-coach-name">{firstName(coach.name)}</span>
            </div>
          ))}
          <button
            type="button"
            className="ev2-coach ev2-coach-add"
            onClick={event => { event.stopPropagation(); onExplore() }}
            aria-label="Ajouter un coach"
          >
            <span className="ev2-coach-plus">+</span>
            <span className="ev2-coach-name">Ajouter</span>
          </button>
        </div>

        {followedCoaches.length > 0 && (
          <section
            className="ev2-mycoaches"
            aria-labelledby="ev2-mycoaches-title"
            onClick={event => event.stopPropagation()}
          >
            <h2 className="ev2-mycoaches-title" id="ev2-mycoaches-title">Mes coachs</h2>
            <div className="ev2-mycoaches-row">
              {followedCoaches.map(coach => {
                const active = selected !== null && coachV3Domains(coach).includes(selected)
                return (
                  <div className={'ev2-mycoach' + (active ? ' is-on' : '')} key={coach.id}>
                    <span className="ev2-mycoach-face"><img src={coach.photo} alt="" /></span>
                    <span className="ev2-mycoach-name">{firstName(coach.name)}</span>
                  </div>
                )
              })}
            </div>
          </section>
        )}

        <div className="ev2-period-body" key={period}>
          <div className="ev2-ring-wrap">
            <svg className="ev2-rings" width="250" height="250" viewBox="0 0 250 250" aria-hidden="true">
              <defs>
                {visibleDomains.flatMap(domain => {
                  const radius = EVOLUTION_RADII[domain.id]
                  return [
                    <linearGradient
                      key={`ev2-light-${domain.id}`}
                      id={`ev2-light-${domain.id}`}
                      gradientUnits="userSpaceOnUse"
                      x1={EVOLUTION_RING_CENTER - radius}
                      y1={EVOLUTION_RING_CENTER + radius}
                      x2={EVOLUTION_RING_CENTER + radius}
                      y2={EVOLUTION_RING_CENTER - radius}
                    >
                      <stop offset="0%" stopColor="var(--evo-tagline-a)" />
                      <stop offset="52%" stopColor="var(--evo-tagline-b)" />
                      <stop offset="100%" stopColor="var(--evo-tagline-c)" />
                    </linearGradient>,
                    <linearGradient
                      key={`ev2-dark-${domain.id}`}
                      id={`ev2-dark-${domain.id}`}
                      gradientUnits="userSpaceOnUse"
                      x1={EVOLUTION_RING_CENTER - radius}
                      y1={EVOLUTION_RING_CENTER + radius}
                      x2={EVOLUTION_RING_CENTER + radius}
                      y2={EVOLUTION_RING_CENTER - radius}
                    >
                      <stop offset="0%" stopColor="var(--evo-tagline-a)" />
                      <stop offset="50%" stopColor="var(--evo-tagline-b)" />
                      <stop offset="100%" stopColor="var(--evo-tagline-c)" />
                    </linearGradient>,
                  ]
                })}
              </defs>
              {readings.map(reading => {
                const domain = reading.domain.id
                const radius = EVOLUTION_RADII[domain]
                const dimmed = selected !== null && selected !== domain
                return (
                  <g
                    key={domain}
                    className={'ev2-ring' + (selected === domain ? ' is-focus' : '') + (dimmed ? ' is-dim' : '')}
                    role="button"
                    tabIndex={0}
                    aria-label={`${reading.domain.label} : ${reading.display}${reading.unit ? ` ${reading.unit}` : ''}, ${reading.goalText}`}
                    onClick={event => { event.stopPropagation(); toggleDomain(domain) }}
                    onKeyDown={event => {
                      if (event.key !== 'Enter' && event.key !== ' ') return
                      event.preventDefault()
                      event.stopPropagation()
                      toggleDomain(domain)
                    }}
                  >
                    <circle className="ev2-ring-track" cx={EVOLUTION_RING_CENTER} cy={EVOLUTION_RING_CENTER} r={radius} fill="none" strokeWidth="7" />
                    {reading.ratio > 0 && (
                      <>
                        <path
                          className="ev2-ring-arc is-light"
                          d={evolutionArc(reading.ratio, radius)}
                          pathLength={100}
                          fill="none"
                          stroke={`url(#ev2-light-${domain})`}
                          strokeWidth="7"
                          strokeLinecap="round"
                        />
                        <path
                          className="ev2-ring-arc is-dark"
                          d={evolutionArc(reading.ratio, radius)}
                          pathLength={100}
                          fill="none"
                          stroke={`url(#ev2-dark-${domain})`}
                          strokeWidth="7"
                          strokeLinecap="round"
                        />
                      </>
                    )}
                    <circle className="ev2-ring-hit" cx={EVOLUTION_RING_CENTER} cy={EVOLUTION_RING_CENTER} r={radius} fill="none" stroke="transparent" strokeWidth="16" />
                  </g>
                )
              })}
            </svg>

            {visibleDomains.length === 0 && <p className="ev2-empty">Aucun domaine suivi.</p>}

            <div className={'ev2-center' + (selectedReading ? ' is-on' : '')} role="status" aria-live="polite">
              <span className="ev2-center-dot" aria-hidden />
              {selectedReading && (
                <span className="ev2-center-read">
                  <span className="ev2-center-dom">{selectedReading.domain.label}</span>
                  <span className={'ev2-center-value' + (selectedReading.display.length > 8 ? ' is-xs' : selectedReading.display.length > 6 ? ' is-sm' : '')}>
                    <CountUp
                      value={selectedReading.value}
                      format={selectedReading.domain.id === 'nutrition' ? evolutionNumber : evolutionTime}
                      reduce={reduce}
                    />
                    {selectedReading.unit && <i>{selectedReading.unit}</i>}
                  </span>
                  <span className="ev2-center-goal">{selectedReading.centerGoal}</span>
                </span>
              )}
            </div>
          </div>

          {selectedReading && (
            <button
              type="button"
              className="ev2-detail"
              onClick={event => { event.stopPropagation(); openDomain(selectedReading.domain.id) }}
            >
              Voir le détail <span aria-hidden>→</span>
            </button>
          )}

          <div className="ev2-grid">
            {readings.map(reading => {
              const domain = reading.domain.id
              const coach = domainCoach(domain) ?? (EVOLUTION_CARD_COACH[domain] ? COACH_BY_ID.get(EVOLUTION_CARD_COACH[domain]!) ?? null : null)
              const isSelected = selected === domain
              const muted = selected ? !isSelected : false
              return (
                <button
                  key={domain}
                  type="button"
                  className={'ev2-card is-' + domain + (isSelected ? ' is-on' : '') + (muted ? ' is-muted' : '')}
                  aria-pressed={isSelected}
                  aria-label={`${reading.domain.label} : ${reading.display}${reading.unit ? ` ${reading.unit}` : ''}, ${reading.goalText}. Afficher les coachs de ce domaine.`}
                  onClick={event => { event.stopPropagation(); toggleDomain(domain) }}
                >
                  <span className="ev2-card-head">
                    <i className="ev2-chip" aria-hidden />
                    <span className="ev2-card-name">{reading.domain.label}</span>
                    <span className={'ev2-card-avatar' + (coach ? '' : ' is-empty')} aria-hidden>
                      {coach ? <img src={coach.photo} alt="" /> : <span className="ev2-card-avatar-plus">+</span>}
                    </span>
                  </span>
                  <span className="ev2-card-value">
                    <CountUp value={reading.value} format={domain === 'nutrition' ? evolutionNumber : evolutionTime} reduce={reduce} />
                    {reading.unit && <em>{reading.unit}</em>}
                  </span>
                  <span className="ev2-card-goal">{reading.goalText}</span>
                </button>
              )
            })}
          </div>
        </div>

        <section className="ev2-book" aria-label="Carnet d’évolution">
          <button
            type="button"
            className="ev2-book-head"
            onClick={event => { event.stopPropagation(); onOpenJournal() }}
          >
            <strong>Carnet d’évolution</strong>
            <span>Tout voir <span aria-hidden>→</span></span>
          </button>
          <div className="ev2-book-list">
            {latest.map(entry => (
              <button
                key={entry.id}
                type="button"
                className="ev2-book-row"
                onClick={event => { event.stopPropagation(); onOpenJournal() }}
                aria-label={`${entry.date} · ${entry.domain ?? entry.kind} : ${entry.value ?? entry.title}. Voir le carnet.`}
              >
                <span className="ev2-book-date">{entry.date}</span>
                <span className="ev2-book-label">{entry.domain && entry.value ? `${entry.domain} · ${entry.value}` : entry.title}</span>
                <span className="ev2-book-time">{entry.time}</span>
              </button>
            ))}
            {latest.length === 0 && <p className="ev2-book-empty">Votre première entrée apparaîtra ici.</p>}
          </div>
        </section>

        <button
          type="button"
          className="ev2-add-domain"
          onClick={event => { event.stopPropagation(); setAddOpen(true) }}
        >
          <span aria-hidden>+</span> Ajouter un domaine
        </button>
      </main>

      {addOpen && (
        <DomainPickerSheet
          active={domains}
          onToggle={id => {
            const next = domains.includes(id) ? domains.filter(item => item !== id) : [...domains, id]
            onSetDomains(next)
          }}
          onClose={() => setAddOpen(false)}
        />
      )}
    </div>
  )
}

function DomainPickerSheet({ active, onToggle, onClose }: {
  active: V3Domain[]
  onToggle: (id: V3Domain) => void
  onClose: () => void
}) {
  return (
    <Sheet onClose={onClose} label="Ajouter un domaine">
      <SheetHead eyebrow="VOS DOMAINES" title="Ajouter un domaine" onClose={onClose} />
      <p className="u3-sheet-sub">Tous les domaines restent visibles d’un seul coup d’œil. Choisissez ceux qui comptent.</p>
      <div className="u3-setting-section">
        {DOMAINS.map(domain => {
          const on = active.includes(domain.id)
          return (
            <button
              key={domain.id}
              type="button"
              className="u3-setting-row"
              onClick={() => onToggle(domain.id)}
              role="switch"
              aria-checked={on}
            >
              <span className="u3-setting-ico"><Icon name={domain.icon} size={17} /></span>
              <span><strong>{domain.label}</strong><em>{domain.desc}</em></span>
              <span className={'u3-switch' + (on ? ' is-on' : '')} aria-hidden><i /></span>
            </button>
          )
        })}
      </div>
    </Sheet>
  )
}

/* Fiche « cockpit » d’un domaine : les métriques propres au domaine. */
type CockpitInfo = {
  bars: number[]
  average: string
  note: string
  action: { label: string; sub: string; icon: string; kind: 'photo' | JournalEntry['kind'] }
  sources: { id: 'watch' | 'scale' | 'health'; name: string; brings: string; icon: string }[]
}

const COCKPIT_INFO: Record<V3Domain, CockpitInfo> = {
  sport: {
    bars: [58, 74, 42, 88, 66, 34, 80],
    average: '42 min',
    note: 'Belle régularité cette semaine. Gardez une séance courte demain, et une marche lente après.',
    action: { label: 'Ajouter une séance', sub: 'EVA la range dans votre carnet', icon: 'dumbbell', kind: 'Séance' },
    sources: [
      { id: 'watch', name: 'Montre', brings: 'Séances, allure et FC', icon: 'watch' },
      { id: 'health', name: 'Santé', brings: 'Sommeil et récupération', icon: 'heart' },
    ],
  },
  nutrition: {
    bars: [85, 91, 88, 97, 85, 89, 86],
    average: '1 860',
    note: '',
    action: { label: 'Photographier mon plat', sub: 'EVA analyse votre repas', icon: 'camera', kind: 'photo' },
    sources: [
      { id: 'scale', name: 'Balance', brings: 'Poids, heure', icon: 'scale' },
      { id: 'health', name: 'Santé', brings: 'Eau et sommeil', icon: 'heart' },
    ],
  },
  'bien-etre': {
    bars: [42, 64, 58, 82, 70, 46, 74],
    average: '6 h 58',
    note: 'Le sommeil revient. Couchez-vous à la même heure trois soirs de suite : la régularité fait le reste.',
    action: { label: 'Faire un check-in', sub: 'Humeur, énergie, sommeil', icon: 'sun', kind: 'Humeur' },
    sources: [
      { id: 'watch', name: 'Montre', brings: 'Sommeil, VFC et FC', icon: 'watch' },
      { id: 'scale', name: 'Balance', brings: 'Poids et composition', icon: 'scale' },
    ],
  },
  developpement: {
    bars: [30, 52, 44, 68, 56, 36, 62],
    average: '5 / 7',
    note: 'Une petite note chaque jour vaut mieux qu’un long bilan. Notez ce qui a marché, pas ce qui manque.',
    action: { label: 'Noter une habitude', sub: 'Une ligne de plus dans votre carnet', icon: 'check', kind: 'Habitude' },
    sources: [],
  },
}

const EVOLUTION_WEEKDAYS = ['L', 'M', 'M', 'J', 'V', 'S', 'D']

/* Trois chiffres en tête — un héros, deux secondaires — puis les détails.
   Chaque métrique porte sa source et sa condition d’affichage. */
type CockpitMetricSource = 'saisie' | 'appareil' | 'calcul'

type CockpitMetric = {
  id: string
  label: string
  unit: string
  source: CockpitMetricSource
  condition: string
  value: string | null
  sub?: string
  percent?: number
}

type CockpitMetricGroup = {
  id: string
  title?: string
  kicker: string
  hero: CockpitMetric
  secondary: CockpitMetric[]
  rows: CockpitMetric[]
}

const COCKPIT_SOURCE_LABEL: Record<CockpitMetricSource, string> = {
  saisie: 'Saisie',
  appareil: 'Appareil',
  calcul: 'Calcul',
}

function cockpitMetric(
  id: string,
  label: string,
  unit: string,
  source: CockpitMetricSource,
  condition: string,
  value: string | null,
  sub?: string,
  percent?: number,
): CockpitMetric {
  return { id, label, unit, source, condition, value, sub, percent }
}

function cockpitMetricTitle(metric: CockpitMetric) {
  return `${metric.label} · ${COCKPIT_SOURCE_LABEL[metric.source]} · ${metric.condition}`
}

/* Nutrition : une journée réelle par barre. Aucune valeur inventée si un jour manque. */
const NUTRITION_TARGET = 2100
const NUTRITION_WEIGHT_KG = 68.4

type NutritionDay = {
  short: string
  label: string
  calories: number
  protein: number
  carbs: number
  fat: number
  fiber: number
  water: number
  meals: number
}

const NUTRITION_DAYS: NutritionDay[] = [
  { short: 'L', label: 'Lundi', calories: 1780, protein: 78, carbs: 190, fat: 58, fiber: 26, water: 1.8, meals: 3 },
  { short: 'M', label: 'Mardi', calories: 1920, protein: 84, carbs: 205, fat: 62, fiber: 29, water: 2.0, meals: 4 },
  { short: 'M', label: 'Mercredi', calories: 1840, protein: 80, carbs: 198, fat: 55, fiber: 24, water: 1.6, meals: 3 },
  { short: 'J', label: 'Jeudi', calories: 2030, protein: 88, carbs: 210, fat: 66, fiber: 31, water: 2.1, meals: 4 },
  { short: 'V', label: 'Vendredi', calories: 1790, protein: 79, carbs: 186, fat: 57, fiber: 27, water: 1.9, meals: 3 },
  { short: 'S', label: 'Samedi', calories: 1860, protein: 82, carbs: 202, fat: 60, fiber: 28, water: 1.7, meals: 4 },
  { short: 'D', label: 'Dimanche', calories: 1800, protein: 80, carbs: 192, fat: 56, fiber: 25, water: 1.8, meals: 3 },
]

const nutritionTotal = (key: keyof Omit<NutritionDay, 'short' | 'label'>) =>
  NUTRITION_DAYS.reduce((sum, day) => sum + day[key], 0)

/* La semaine et le jour lisent les mêmes calories que la carte Évolution.
   Un jour sans repas noté n’affiche pas de valeur inventée. */
function nutritionGroup(day: NutritionDay | null, calories: number): CockpitMetricGroup {
  const pick = (key: keyof Omit<NutritionDay, 'short' | 'label'>) =>
    day ? day[key] : Math.round((nutritionTotal(key) / NUTRITION_DAYS.length) * 10) / 10
  const proteinPerKg = (pick('protein') / NUTRITION_WEIGHT_KG).toFixed(1).replace('.', ',')
  return {
    id: 'nutrition',
    kicker: day ? day.label : 'Cette semaine',
    hero: cockpitMetric(
      'calories',
      'Calories',
      'kcal',
      'saisie',
      'repas ou plat photographié',
      evolutionNumber(calories),
      `sur ${evolutionNumber(NUTRITION_TARGET)} par jour`,
    ),
    secondary: [
      cockpitMetric(
        'protein_kg',
        'Protéines',
        'g/kg',
        'calcul',
        'poids et repas saisis',
        proteinPerKg,
        'objectif 1,6 g/kg',
        Math.round((pick('protein') / NUTRITION_WEIGHT_KG / 1.6) * 100),
      ),
      cockpitMetric(
        'carbs',
        'Glucides',
        'g',
        'saisie',
        'repas saisis',
        String(Math.round(pick('carbs'))),
        'sur 230 g',
        Math.round((pick('carbs') / 230) * 100),
      ),
    ],
    rows: [
      cockpitMetric('fat', 'Lipides', 'g', 'saisie', 'repas saisis', String(Math.round(pick('fat')))),
      cockpitMetric('fiber', 'Fibres', 'g', 'saisie', 'repas saisis', String(Math.round(pick('fiber')))),
      cockpitMetric('water', 'Eau', 'L', 'saisie', 'eau saisie', pick('water').toFixed(1).replace('.', ',')),
    ],
  }
}

/* Sport : les pratiques viennent des coachs suivis, jamais du domaine générique. */
type SportPractice = 'hyrox' | 'force' | 'endurance' | 'mobilite' | 'cardio'

const SPORT_PRACTICE_ORDER: SportPractice[] = ['hyrox', 'force', 'endurance', 'mobilite', 'cardio']

const SPORT_PRACTICE_GROUPS: Record<SportPractice, CockpitMetricGroup> = {
  hyrox: {
    id: 'hyrox',
    title: 'Hyrox',
    kicker: 'Temps de référence',
    hero: cockpitMetric('hyrox_ref', 'Temps de référence', '', 'appareil', 'séance Hyrox enregistrée', '1 h 12', 'progression sur 6 semaines'),
    secondary: [
      cockpitMetric('hyrox_best', 'Meilleure station', '', 'calcul', 'splits enregistrés', '4:18', 'course 1 km', 78),
      cockpitMetric('hyrox_worst', 'Pire station', '', 'calcul', 'splits enregistrés', '5:52', 'sled push', 52),
    ],
    rows: [
      cockpitMetric('hyrox_splits', 'Splits', '', 'appareil', 'splits enregistrés', '8 × 1 km · 4:35 /km'),
      cockpitMetric('hyrox_load', 'Charge', 'kg', 'saisie', 'charge saisie', '24'),
    ],
  },
  force: {
    id: 'force',
    title: 'Force',
    kicker: 'Volume soulevé',
    hero: cockpitMetric('force_volume', 'Volume', 't', 'calcul', 'séances de force saisies', '12,4', 'cette semaine'),
    secondary: [
      cockpitMetric('force_e1rm', 'e1RM · squat', 'kg', 'calcul', 'meilleure série saisie', '102', 'estimé sur 5 reps', 82),
      cockpitMetric('force_rir', 'Proches de l’échec', 'séries', 'saisie', 'séries et RIR saisis', '3', 'sur 12 séries', 25),
    ],
    rows: [],
  },
  endurance: {
    id: 'endurance',
    title: 'Endurance',
    kicker: 'Allure moyenne',
    hero: cockpitMetric('endurance_pace', 'Allure moyenne', '/km', 'appareil', 'sortie enregistrée', '5:42', 'cette semaine'),
    secondary: [
      cockpitMetric('endurance_distance', 'Distance', 'km', 'appareil', 'sortie enregistrée', '18,2', 'cette semaine', 76),
      cockpitMetric('endurance_hr', 'FC moyenne', 'bpm', 'appareil', 'sortie enregistrée', '148', 'sur la sortie', 82),
    ],
    rows: [
      cockpitMetric('endurance_zone2', 'Zone 2', '%', 'calcul', 'cardio-fréquence enregistrée', '64'),
    ],
  },
  mobilite: {
    id: 'mobilite',
    title: 'Mobilité',
    kicker: 'Temps de pratique',
    hero: cockpitMetric('mobility_minutes', 'Minutes', 'min', 'saisie', 'séances de mobilité saisies', '84', 'cette semaine'),
    secondary: [
      cockpitMetric('mobility_sessions', 'Séances', '', 'saisie', 'séances de mobilité saisies', '4', 'cette semaine', 80),
      cockpitMetric('mobility_gain', 'Amplitude', 'cm', 'saisie', 'tests d’amplitude saisis', '+3,2', '2 mouvements', 64),
    ],
    rows: [],
  },
  cardio: {
    id: 'cardio',
    title: 'Cardio',
    kicker: 'FC de repos',
    hero: cockpitMetric('cardio_rest', 'FC de repos', 'bpm', 'appareil', 'montre connectée', '58', 'moyenne 7 jours'),
    secondary: [
      cockpitMetric('cardio_vo2', 'VO₂ max', 'ml/kg/min', 'calcul', 'montre connectée', '42', 'estimé', 72),
      cockpitMetric('cardio_zone2', 'Zone 2', '%', 'calcul', 'zones cardiaques', '64', 'du temps', 64),
    ],
    rows: [
      cockpitMetric('cardio_zones', 'Répartition', '%', 'calcul', 'zones cardiaques', '18 / 64 / 18'),
    ],
  },
}

function coachSportPractices(coach: Coach): SportPractice[] {
  const text = `${coach.role} ${coach.tags.join(' ')} ${coach.bio} ${coach.domains.join(' ')}`
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
  const practices: SportPractice[] = []
  if (text.includes('hyrox')) practices.push('hyrox')
  if (/force|renfo|muscu|preparation physique/.test(text)) practices.push('force')
  if (/mobilite|yoga|amplitude|assouplissement|mouvement|reathletisation/.test(text)) practices.push('mobilite')
  if (/endurance|course|running|natation|trail|allure/.test(text)) practices.push('endurance')
  if (/cardio|boxe|danse|hiit|conditionnement/.test(text)) practices.push('cardio')
  return practices
}

function sportGroups(coachIds: string[]): CockpitMetricGroup[] {
  const followed = new Set<SportPractice>()
  coachIds.forEach(id => {
    const coach = COACH_BY_ID.get(id)
    if (coach) coachSportPractices(coach).forEach(practice => followed.add(practice))
  })
  return SPORT_PRACTICE_ORDER.filter(practice => followed.has(practice)).map(practice => SPORT_PRACTICE_GROUPS[practice])
}

/* Bien-être : sommeil, énergie, mental et poids gardent chacun leurs chiffres. */
function wellbeingGroups(reading: ReturnType<typeof evolutionReading>): CockpitMetricGroup[] {
  return [
    {
      id: 'sleep',
      title: 'Sommeil',
      kicker: 'Durée',
      hero: cockpitMetric(
        'sleep_duration',
        'Durée',
        '',
        'appareil',
        'nuit mesurée',
        reading.value > 0 ? evolutionTime(reading.value) : null,
        `sur ${evolutionTime(reading.goal)} par nuit`,
      ),
      secondary: [
        cockpitMetric('sleep_regularity', 'Régularité', 'min', 'calcul', 'coucher et lever saisis', '± 18', 'écart coucher / lever', 75),
        cockpitMetric('sleep_deep', 'Profond', '', 'appareil', 'nuit mesurée', '1 h 48', 'cette nuit', 63),
      ],
      rows: [
        cockpitMetric('sleep_efficiency', 'Efficacité', '%', 'appareil', 'nuit mesurée', '91'),
        cockpitMetric('sleep_awakenings', 'Réveils', '', 'appareil', 'nuit mesurée', '2'),
      ],
    },
    {
      id: 'energy',
      title: 'Énergie',
      kicker: 'Récupération',
      hero: cockpitMetric('recovery', 'Récupération', '%', 'appareil', 'montre ou bague connectée', '78', 'score du jour'),
      secondary: [
        cockpitMetric('vfc', 'VFC', 'ms', 'appareil', 'montre ou bague connectée', '64', '↗ +4 ms sur 7 jours', 64),
        cockpitMetric('resting_hr', 'FC de repos', 'bpm', 'appareil', 'montre ou bague connectée', '58', '↘ −2 bpm sur 7 jours', 72),
      ],
      rows: [
        cockpitMetric('resp_rate', 'Fréquence respiratoire', '/min', 'appareil', 'alerte', null),
        cockpitMetric('skin_temp', 'Température cutanée', '°C', 'appareil', 'alerte', null),
      ],
    },
    {
      id: 'mental',
      title: 'Mental',
      kicker: 'Humeur',
      hero: cockpitMetric('mood', 'Humeur', '/5', 'saisie', 'check-in saisi', '4', 'aujourd’hui'),
      secondary: [
        cockpitMetric('stress', 'Stress perçu', '/5', 'saisie', 'check-in saisi', '2', 'aujourd’hui', 40),
        cockpitMetric('breathing', 'Respiration', 'min', 'saisie', 'séance de calme saisie', '12', 'aujourd’hui', 60),
      ],
      rows: [],
    },
    {
      id: 'weight',
      title: 'Poids et composition',
      kicker: 'Tendance 7 jours',
      hero: cockpitMetric('weight_trend', 'Poids', 'kg', 'calcul', 'pesées sur 7 jours', '68,4', 'moyenne mobile', 98),
      secondary: [
        cockpitMetric('weight_change', 'Variation', 'kg', 'calcul', 'pesées sur 7 jours', '−0,4', 'sur 7 jours'),
        cockpitMetric('body_fat', 'Masse grasse', '%', 'saisie', 'masse grasse saisie', null),
      ],
      rows: [
        cockpitMetric('waist', 'Tour de taille', 'cm', 'saisie', 'tour de taille saisi', null),
      ],
    },
  ]
}

function developmentGroup(): CockpitMetricGroup {
  return {
    id: 'developpement',
    title: 'Votre semaine',
    kicker: 'Objectifs',
    hero: cockpitMetric('goals', 'Objectifs', '/ 3', 'saisie', 'objectifs saisis', '2', 'cette semaine'),
    secondary: [
      cockpitMetric('notes', 'Notes', '/ 7', 'saisie', 'notes saisies', '4', 'cette semaine', 57),
      cockpitMetric('regularity', 'Régularité', '/ 7', 'calcul', 'jours notés', '5', 'cette semaine', 71),
    ],
    rows: [],
  }
}

function CockpitMetricGroupView({ group, first }: { group: CockpitMetricGroup; first: boolean }) {
  const rows = group.rows.filter(metric => metric.condition !== 'alerte')
  const secondary = group.secondary.filter(metric => metric.condition !== 'alerte')
  if (group.hero.condition === 'alerte') return null
  return (
    <section className={'ev3-metric-group' + (first ? ' is-lead' : '')}>
      {group.title && <div className="ev3-group-head"><strong>{group.title}</strong></div>}
      <div className={'ev3-hero' + (first ? '' : ' is-sub')} title={cockpitMetricTitle(group.hero)}>
        <span className="ev3-kicker">{group.kicker}</span>
        {group.hero.value !== null ? (
          <span className="ev3-big">{group.hero.value}{group.hero.unit && <i>{group.hero.unit}</i>}</span>
        ) : (
          <span className="ev3-big is-empty">À saisir</span>
        )}
        {group.hero.sub && <span className="ev3-sub">{group.hero.sub}</span>}
      </div>
      <div className="ev3-tiles">
        {secondary.map(metric => (
          <div className="ev3-tile" key={metric.id} title={cockpitMetricTitle(metric)}>
            <span className="ev3-tile-label">{metric.label}</span>
            {metric.value !== null ? (
              <span className="ev3-tile-value">{metric.value}{metric.unit && <i>{metric.unit}</i>}</span>
            ) : (
              <span className="ev3-tile-value is-empty">À saisir</span>
            )}
            {metric.sub && <span className="ev3-tile-sub">{metric.sub}</span>}
            {metric.percent !== undefined && metric.value !== null && (
              <span className="ev3-tile-bar"><i style={{ width: `${Math.min(100, Math.max(0, metric.percent))}%` }} /></span>
            )}
          </div>
        ))}
      </div>
      {rows.length > 0 && (
        <div className="ev3-metric-rows">
          {rows.map(metric => (
            <div className="ev3-metric-row" key={metric.id} title={cockpitMetricTitle(metric)}>
              <span>{metric.label}</span>
              {metric.value !== null ? (
                <strong>{metric.value}{metric.unit && <i>{metric.unit}</i>}</strong>
              ) : (
                <strong className="is-empty">À saisir</strong>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

/* Le binôme par défaut, le même que dans la fiche d’un domaine. */
const EVOLUTION_CARD_COACH: Record<V3Domain, string | null> = {
  sport: 'camille',
  nutrition: 'camille',
  'bien-etre': 'marc',
  developpement: null,
}

function DomainCockpit({
  domain, reading, coachIds, nutritionWeek, connectedSources, healthConnected,
  onToggleSource, onFollowCoach, onClose, onChat, onCapture, onPhoto, onManual,
}: {
  domain: V3Domain
  reading: ReturnType<typeof evolutionReading>
  coachIds: string[]
  nutritionWeek: number
  connectedSources: string[]
  healthConnected: boolean
  onToggleSource: (id: 'watch' | 'scale' | 'health') => void
  onFollowCoach: (id: string) => void
  onClose: () => void
  onChat: (coachId: string) => void
  onCapture: (kind: JournalEntry['kind']) => void
  onPhoto: () => void
  onManual: () => void
}) {
  const info = COCKPIT_INFO[domain]
  const action = info.action
  const title = DOMAIN_LABEL[domain]
  const [selectedDay, setSelectedDay] = useState<number | null>(null)
  const duoIds = coachIds.length > 0 ? coachIds.slice(0, 2) : ['camille', 'marc']
  const duo = duoIds.map(id => COACH_BY_ID.get(id)).filter((coach): coach is Coach => Boolean(coach))
  const sportCoach = COACH_BY_ID.get('marc')
  const todayIndex = (new Date().getDay() + 6) % 7
  const isNutrition = domain === 'nutrition'
  const selectedNutrition = isNutrition && selectedDay !== null ? (NUTRITION_DAYS[selectedDay] ?? null) : null
  /* La valeur saisie aujourd’hui alimente le jour courant et la semaine. */
  const nutritionCalories = selectedNutrition
    ? (selectedDay === todayIndex ? nutritionWeek : selectedNutrition.calories)
    : nutritionWeek
  const groups = domain === 'sport'
    ? sportGroups(coachIds)
    : domain === 'nutrition'
      ? [nutritionGroup(selectedNutrition, nutritionCalories)]
      : domain === 'bien-etre'
        ? wellbeingGroups(reading)
        : [developmentGroup()]
  const weekTitle = selectedNutrition ? selectedNutrition.label : 'Cette semaine'
  const remaining = NUTRITION_TARGET - nutritionCalories
  const note = domain === 'nutrition'
    ? remaining >= 0
      ? `Il vous reste ${evolutionNumber(remaining)} kcal. Ajoutez une portion de légumes ce soir, et un yaourt grec pour les protéines.`
      : `Vous êtes ${evolutionNumber(-remaining)} kcal au-dessus de la cible. Une marche et un dîner léger suffisent.`
    : info.note
  const isOn = (id: 'watch' | 'scale' | 'health') => id === 'health' ? healthConnected : connectedSources.includes(id)

  useEffect(() => { setSelectedDay(null) }, [domain])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="ev3-cockpit" role="dialog" aria-modal="true" aria-label={`Détail ${title}`}>
      <span className="ev3-blob is-a" aria-hidden />
      <span className="ev3-blob is-b" aria-hidden />
      <main className="ev3-scroll">
        <header className="ev3-bar">
          <button type="button" className="ev3-back" onClick={onClose} aria-label="Retour à Évolution">
            <Icon name="chevron-left" size={18} />
          </button>
          <h2>{title}</h2>
          <span className="ev3-more" aria-hidden>•••</span>
        </header>

        <div className="ev3-duo">
          <span className="ev3-duo-faces">
            {duo.map(coach => <img key={coach.id} src={coach.photo} alt="" />)}
          </span>
          <span className="ev3-duo-copy">
            <b>{duo.map(coach => firstName(coach.name)).join(' & ') || 'Votre coach'}</b>
            <span>{duo.length > 1 ? 'Binôme' : 'Coach'}</span>
          </span>
          <button
            type="button"
            className="ev3-msg"
            onClick={() => onChat(duo[0]?.id ?? 'camille')}
            aria-label="Écrire au coach"
          >
            <Icon name="send" size={14} />
          </button>
        </div>

        {groups.map((group, index) => (
          <CockpitMetricGroupView key={group.id} group={group} first={index === 0} />
        ))}

        {domain === 'sport' && groups.length > 0 && (
          <div className="ev3-regularity" title="Régularité · Calcul · semaines sans trou">
            <span>Régularité</span>
            <strong>6 semaines d’affilée sans trou</strong>
          </div>
        )}

        {domain === 'sport' && groups.length === 0 && (
          <div className="ev3-domain-empty">
            <span className="ev3-kicker">Aucune pratique suivie</span>
            <strong>Ajoutez un coach de sport</strong>
            <p>Vos métriques Hyrox, force, endurance, mobilité ou cardio apparaîtront ici.</p>
            <button
              type="button"
              className="ev3-domain-cta"
              onClick={() => { haptic('success'); onFollowCoach('marc') }}
            >
              Suivre {sportCoach ? firstName(sportCoach.name) : 'un coach de sport'}
            </button>
          </div>
        )}

        {domain !== 'sport' && (
          <>
            <div className="ev3-week-head">
              <strong>{isNutrition ? weekTitle : 'Cette semaine'}</strong>
              <span>{isNutrition ? (selectedNutrition ? `${selectedNutrition.meals} repas notés` : `Moyenne ${evolutionNumber(nutritionWeek)} kcal`) : `Moyenne ${info.average}`}</span>
            </div>
            <div className="ev3-week" aria-label={isNutrition ? 'Choisir un jour de la semaine' : 'Sept derniers jours'}>
              {isNutrition ? NUTRITION_DAYS.map((day, index) => {
                const selected = selectedDay === index
                const className = 'ev3-bar-day' + (index === todayIndex ? ' is-today' : '') + (selected ? ' is-selected' : '') + (selectedDay !== null && !selected ? ' is-dim' : '')
                return (
                  <button
                    key={day.label}
                    type="button"
                    className={className}
                    aria-pressed={selected}
                    aria-label={`${day.label}${index === todayIndex ? ' · aujourd’hui' : ''}`}
                    onClick={() => {
                      haptic('light')
                      setSelectedDay(current => current === index ? null : index)
                    }}
                  >
                    <i style={{ height: `${Math.min(100, Math.round(day.calories / NUTRITION_TARGET * 100))}%` }} />
                    <em>{day.short}</em>
                  </button>
                )
              }) : info.bars.map((height, index) => (
                <span className={'ev3-bar-day' + (index === todayIndex ? ' is-today' : '')} key={index}>
                  <i style={{ height: `${height}%` }} />
                  <em>{EVOLUTION_WEEKDAYS[index]}</em>
                </span>
              ))}
            </div>
          </>
        )}

        <button
          type="button"
          className="ev3-action"
          onClick={() => {
            haptic('light')
            if (action.kind === 'photo') onPhoto()
            else onCapture(action.kind)
          }}
        >
          <span className="ev3-action-ico"><Icon name={action.icon} size={18} /></span>
          <span className="ev3-action-copy"><b>{action.label}</b><span>{action.sub}</span></span>
          <span className="ev3-action-arrow" aria-hidden>›</span>
        </button>

        <div className="ev3-note">
          {duo[0] && <img src={duo[0].photo} alt="" />}
          <p><b>{duo[0] ? firstName(duo[0].name) : 'Votre coach'}</b> — {note}</p>
        </div>

        <div className="ev3-sources-head">
          <strong>Mes sources</strong>
          <span>{info.sources.length === 0 ? 'Saisie manuelle' : info.sources.every(source => isOn(source.id)) ? 'Tout est relié' : 'À relier'}</span>
        </div>
        {info.sources.length > 0 ? (
          <div className="ev3-sources">
            {info.sources.map(source => {
              const on = isOn(source.id)
              return (
                <div className={'ev3-source' + (on ? ' is-on' : '')} key={source.id}>
                  <span className="ev3-source-ico"><Icon name={source.icon} size={13} /></span>
                  <span className="ev3-source-copy">
                    <b>{source.name} <span className="ev3-source-dash">—</span></b>
                    <span>{source.brings}</span>
                  </span>
                  <span className="ev3-source-actions">
                    {on ? (
                      <span className="ev3-source-state">Connectée<i /></span>
                    ) : (
                      <>
                        <span className="ev3-source-state is-off">Non connectée</span>
                        <button type="button" className="ev3-source-link" onClick={() => onToggleSource(source.id)}>Connecter</button>
                      </>
                    )}
                  </span>
                </div>
              )
            })}
          </div>
        ) : (
          <p className="ev3-nosource">Aucune source connectée. Vos valeurs viennent de votre saisie.</p>
        )}

        <button type="button" className="ev3-manual" onClick={onManual}>+ Saisir une valeur</button>
      </main>
    </div>
  )
}

function TextEntrySheet({ onClose, onAdd }: { onClose: () => void; onAdd: (text: string) => void }) {
  const [text, setText] = useState('')
  const submit = () => {
    const value = text.trim()
    if (!value) return
    haptic('success')
    onAdd(value)
  }
  return (
    <Sheet onClose={onClose} label="Saisie texte">
      <SheetHead eyebrow="SAISIE TEXTE" title="Écrire une note" onClose={onClose} />
      <p className="u3-sheet-sub">Ajoutez un mot à votre carnet. Il reste privé par défaut.</p>
      <label className="u3-checkin ev-text-entry">
        <textarea
          value={text}
          onChange={e => setText(e.target.value)}
          placeholder="Ce que vous voulez retenir…"
          aria-label="Votre note"
          rows={4}
          autoFocus
        />
      </label>
      <button type="button" className="u3-btn u3-sheet-btn" disabled={!text.trim()} onClick={submit}>
        Ajouter à mon carnet
      </button>
    </Sheet>
  )
}

const VALUE_CONFIG: Record<V3Domain, { title: string; hint: string; unit: string; placeholder: string }> = {
  sport: { title: 'Minutes actives', hint: 'Le total de la semaine reste identique sur la carte.', unit: 'min', placeholder: '45' },
  nutrition: { title: 'Calories', hint: 'La valeur du jour remonte dans Nutrition.', unit: 'kcal', placeholder: '620' },
  'bien-etre': { title: 'Heures de sommeil', hint: 'Entrez vos heures, par exemple 7,5.', unit: 'h', placeholder: '7,5' },
  developpement: { title: 'Minutes avec le coach', hint: 'Une séance ou un échange compte.', unit: 'min', placeholder: '60' },
}

function ValueSheet({ domain, onClose, onAdd }: {
  domain: V3Domain
  onClose: () => void
  onAdd: (value: number) => void
}) {
  const config = VALUE_CONFIG[domain]
  const [value, setValue] = useState('')
  const parsed = Number(value.replace(',', '.'))
  const valid = value.trim().length > 0 && Number.isFinite(parsed) && parsed > 0
  return (
    <Sheet onClose={onClose} label={`Saisir une valeur · ${DOMAIN_LABEL[domain]}`}>
      <SheetHead eyebrow="SAISIE MANUELLE" title={DOMAIN_LABEL[domain]} onClose={onClose} />
      <p className="u3-sheet-sub">{config.hint}</p>
      <label className="ev3-value-field">
        <span>{config.title}</span>
        <div>
          <input
            value={value}
            onChange={event => setValue(event.target.value)}
            inputMode="decimal"
            placeholder={config.placeholder}
            aria-label={config.title}
            autoFocus
          />
          <em>{config.unit}</em>
        </div>
      </label>
      <button type="button" className="u3-btn u3-sheet-btn" disabled={!valid} onClick={() => valid && onAdd(parsed)}>
        Enregistrer la valeur
      </button>
    </Sheet>
  )
}

function EvolutionJournal({ entries, onAdd, onBack }: {
  entries: JournalEntry[]
  onAdd: (e: JournalEntry) => void
  onBack: () => void
}) {
  const [domain, setDomain] = useState('all')
  const [coach, setCoach] = useState('all')
  const [voiceOpen, setVoiceOpen] = useState(false)
  const [photosOpen, setPhotosOpen] = useState(false)
  const [photosUnlocked, setPhotosUnlocked] = useState(false)
  const [photosDeleted, setPhotosDeleted] = useState(false)
  const scroll = useTabScroll('journal')

  const domainOptions = [...new Set(entries.map(e => e.domain).filter((d): d is string => Boolean(d)))]
  const coachOptions = [...new Set(entries.map(e => e.coach).filter((c): c is string => Boolean(c)))]
  const filtered = entries.filter(e =>
    (domain === 'all' || e.domain === domain) &&
    (coach === 'all' || e.coach === coach),
  )
  const groups: { label: string; items: JournalEntry[] }[] = []
  filtered.forEach(entry => {
    const label = entryMonth(entry.date)
    const group = groups.find(item => item.label === label)
    if (group) group.items.push(entry)
    else groups.push({ label, items: [entry] })
  })

  return (
    <div className="u3-screen u3-carnet ev-journal">
      <span className="u3-halo" aria-hidden />
      <main ref={scroll.ref} onScroll={scroll.onScroll} className="u3-scroll u3-page ev-journal-scroll">
        <button type="button" className="u3-quiet-link ev-journal-back" onClick={onBack}>
          <Icon name="chevron-left" size={15} /> Retour
        </button>

        <div className="u3-page-head ev-journal-title">
          <div>
            <span className="u3-eyebrow">VOTRE HISTOIRE</span>
            <h1>Carnet d’évolution</h1>
          </div>
        </div>

        <div className="ev-journal-filters">
          <label className="ev-filter">
            <span className="u3-eyebrow">DOMAINE</span>
            <select value={domain} onChange={e => setDomain(e.target.value)} aria-label="Filtrer par domaine">
              <option value="all">Domaine</option>
              {domainOptions.map(item => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>
          <label className="ev-filter">
            <span className="u3-eyebrow">COACH</span>
            <select value={coach} onChange={e => setCoach(e.target.value)} aria-label="Filtrer par coach">
              <option value="all">Coach</option>
              {coachOptions.map(item => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>
        </div>

        {filtered.length === 0 && (
          <div className="u3-empty ev-journal-empty">
            <Icon name="leaf" size={18} />
            <p>Aucune entrée pour ce filtre.</p>
          </div>
        )}

        {groups.map(group => (
          <section key={group.label} className="ev-month-group" aria-label={group.label}>
            <h2 className="ev-month">{group.label}</h2>
            {group.items.map(entry => (
              <article className="u3-journal-entry" key={entry.id}>
                <span className="u3-journal-ico">
                  <Icon name={entry.kind === 'Repas' ? 'utensils' : entry.kind === 'Séance' ? 'dumbbell' : entry.kind === 'Transformation' ? 'camera' : entry.kind === 'Habitude' ? 'check' : entry.kind === 'Note' ? 'mic' : 'sun'} size={15} />
                </span>
                <div>
                  <span className="u3-journal-meta">{entry.date} · {entry.domain ?? entry.kind}</span>
                  <strong>{entry.value ?? entry.title}</strong>
                  <em>{entryOrigin(entry)}</em>
                </div>
                {entry.photo && <img src={entry.photo} alt="" />}
              </article>
            ))}
          </section>
        ))}

        <div className="u3-quiet-links">
          <button type="button" className="u3-quiet-link" onClick={() => setVoiceOpen(true)}>
            <Icon name="mic" size={14} /> Dicter une note
          </button>
        </div>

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
            <div className="u3-transform-locked">
              <span><Icon name="camera" size={18} /></span>
              <div><strong>Aucune photo pour l’instant.</strong><p>Ajoutez une première photo quand vous le souhaitez.</p></div>
            </div>
          ) : (
            <div className="u3-transform-locked">
              <span><Icon name="lock" size={18} /></span>
              <div><strong>Vos photos restent privées.</strong><p>Elles n’apparaissent qu’après votre accord.</p></div>
            </div>
          )}
          <button type="button" className="u3-btn is-secondary" onClick={() => { if (photosDeleted) setPhotosDeleted(false); setPhotosOpen(true) }}>
            {photosDeleted ? 'Importer de nouvelles photos' : 'Gérer mes photos'} <U3Arrow />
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
                coach: entry.domain === 'Nutrition' ? 'Nora Benali' : entry.domain === 'Sommeil' || entry.domain === 'Humeur' ? 'Camille Renard' : '',
                origin: 'Note vocale',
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
      </main>
    </div>
  )
}

type InboxThread = {
  id: string
  coach: Coach
  seed: { text: string; time: string } | null
  note: string
  booking: CoacheeBookingRecord | null
  bookedAt: number
}

function bookingPreview(booking: CoacheeBookingRecord) {
  const day = new Date(`${booking.date}T${booking.time}:00`).toLocaleDateString('fr-FR', { weekday: 'long' })
  return `Séance réservée · ${day.toLowerCase()} ${booking.time}`
}

function MessagesScreen({ bookings, sent, initialThread, unreadThreads, onThreadRead, onReadAll, onSend, onOpenCoach, onCall }: {
  bookings: CoacheeBookingRecord[]
  sent: { id: string; text: string; time: string }[]
  initialThread: string | null
  unreadThreads: string[]
  onThreadRead: (coachId: string) => void
  onReadAll: () => void
  onSend: (text: string) => void
  onOpenCoach: (coach: Coach) => void
  onCall: (coach: Coach) => void
}) {
  const scroll = useTabScroll('messages')
  const [draft, setDraft] = useState('')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<'all' | 'unread'>('all')
  const [activeId, setActiveId] = useState<string | null>(initialThread)
  const camille = COACH_BY_ID.get('camille') ?? null
  const marc = COACH_BY_ID.get('marc') ?? null

  const baseThreads: InboxThread[] = [
    ...(camille ? [{
      id: 'camille',
      coach: camille,
      seed: { text: 'Bonjour, j’ai regardé votre assiette de midi. Belle densité de protéines. On ajuste les légumes ce soir ?', time: '08:12' },
      note: 'Binôme · Évolution',
      booking: null,
      bookedAt: 0,
    }] : []),
    ...(marc ? [{
      id: 'marc',
      coach: marc,
      seed: { text: 'Votre séance de jeudi est confirmée. On garde le même rythme jusqu’au rendez-vous.', time: 'hier' },
      note: 'Binôme · Évolution',
      booking: null,
      bookedAt: 0,
    }] : []),
  ]

  const upcoming = getUpcomingBookings(bookings)
  const bookingByCoach = new Map<string, { next: CoacheeBookingRecord; bookedAt: number }>()
  upcoming.forEach(booking => {
    const createdAt = new Date(booking.createdAt).getTime()
    const bookedAt = Number.isFinite(createdAt) ? createdAt : 0
    const current = bookingByCoach.get(booking.coachId)
    if (!current) bookingByCoach.set(booking.coachId, { next: booking, bookedAt })
    else current.bookedAt = Math.max(current.bookedAt, bookedAt)
  })

  const threads: InboxThread[] = baseThreads.map(thread => {
    const booked = bookingByCoach.get(thread.id)
    return {
      ...thread,
      booking: booked?.next ?? null,
      bookedAt: booked?.bookedAt ?? 0,
    }
  })

  bookingByCoach.forEach((booked, coachId) => {
    if (threads.some(thread => thread.id === coachId)) return
    const coach = COACH_BY_ID.get(coachId)
    if (!coach) return
    threads.push({
      id: coachId,
      coach,
      seed: null,
      note: `Votre coach · séance du ${dateLabel(booked.next.date)}`,
      booking: booked.next,
      bookedAt: booked.bookedAt,
    })
  })

  threads.sort((a, b) => {
    if (a.booking && !b.booking) return -1
    if (!a.booking && b.booking) return 1
    if (a.booking && b.booking) return b.bookedAt - a.bookedAt
    return 0
  })

  const active = threads.find(thread => thread.id === activeId) ?? null
  const needle = query.trim().toLowerCase()
  const shownThreads = threads.filter(thread =>
    (filter === 'all' || unreadThreads.includes(thread.id)) &&
    (!needle || thread.coach.name.toLowerCase().includes(needle)),
  )
  const [, setSessionClock] = useState(0)

  useEffect(() => {
    if (upcoming.length === 0) return
    const timer = window.setInterval(() => setSessionClock(value => value + 1), 15000)
    return () => window.clearInterval(timer)
  }, [upcoming.length])

  useEffect(() => {
    if (!initialThread) return
    setActiveId(initialThread)
    onThreadRead(initialThread)
    // Seul un changement de conversation demandée relance l’ouverture.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialThread])

  const start = () => {
    const text = draft.trim()
    if (!text) return
    haptic('light')
    onSend(text)
    setDraft('')
  }

  const openThread = (id: string) => {
    haptic('light')
    setActiveId(id)
    onThreadRead(id)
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
          {active && (
            <button type="button" className="u3-icon-btn" onClick={() => setActiveId(null)} aria-label="Retour à la boîte de réception">
              <Icon name="chevron-left" size={18} />
            </button>
          )}
        </header>

        {active ? (
          <>
            <section className="u3-msg-head">
              <img src={active.coach.photo} alt="" />
              <span>
                <strong>{active.coach.name}</strong>
                <em><span className="u3-status-dot is-on" aria-label="En ligne" />En ligne</em>
              </span>
              <span className="u3-msg-actions">
                <button type="button" className="u3-msg-act" onClick={() => onCall(active.coach)} aria-label={`Appeler ${active.coach.name}`}>
                  <Icon name="phone" size={15} />
                </button>
                <button type="button" className="u3-msg-act" onClick={() => onOpenCoach(active.coach)} aria-label={`Voir le profil de ${active.coach.name}`}>
                  <Icon name="user" size={15} />
                </button>
                <button type="button" className="u3-msg-act" onClick={() => setActiveId(null)} aria-label="Fermer la conversation">
                  <Icon name="close" size={15} />
                </button>
              </span>
            </section>

            <section className="u3-msg-thread" aria-label={`Conversation avec ${active.coach.name}`}>
              <div className="u3-msg-date">Aujourd’hui</div>
              {active.seed && (
                <div className="u3-msg-bubble is-coach">
                  <p>{active.seed.text}</p>
                  <em>{active.seed.time} · {firstName(active.coach.name)}</em>
                </div>
              )}
              {sent.map(m => (
                <div className="u3-msg-bubble is-me" key={m.id}>
                  <p>{m.text}</p>
                  <em>{m.time} · Vous</em>
                </div>
              ))}
              {active.booking && (
                <div
                  className="u3-msg-session"
                  role="note"
                  aria-label={`Séance réservée, ${dateLabel(active.booking.date)} à ${active.booking.time}`}
                >
                  <span>SÉANCE RÉSERVÉE</span>
                  <strong>{dateLabel(active.booking.date)} · {active.booking.time}</strong>
                  <em>{MODALITY_LABEL[active.booking.modality]} · {active.booking.durationMin} min · {active.booking.price} €</em>
                </div>
              )}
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
          <section className="u3-msg-inbox" aria-label="Boîte de réception">
            <div className="u3-msg-tools">
              <label className="u3-msg-search">
                <Icon name="search" size={15} />
                <input
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  placeholder="Rechercher une conversation"
                  aria-label="Rechercher une conversation"
                />
              </label>
              <div className="u3-msg-filters">
                <div className="u3-seg" role="group" aria-label="Filtrer les conversations">
                  <button type="button" className={filter === 'all' ? 'is-on' : ''} onClick={() => { haptic('select'); setFilter('all') }}>Tous</button>
                  <button type="button" className={filter === 'unread' ? 'is-on' : ''} onClick={() => { haptic('select'); setFilter('unread') }}>Non lus</button>
                </div>
                <button type="button" className="u3-msg-readall" onClick={onReadAll} disabled={unreadThreads.length === 0}>Tout lire</button>
              </div>
            </div>
            {shownThreads.map(thread => (
              <button
                type="button"
                className="u3-msg-head is-row"
                key={thread.id}
                onClick={() => openThread(thread.id)}
              >
                <img src={thread.coach.photo} alt="" />
                <span>
                  <strong>{thread.coach.name}</strong>
                  <em>{thread.booking ? bookingPreview(thread.booking) : thread.seed?.text ?? ''}</em>
                </span>
                {unreadThreads.includes(thread.id) && <span className="u3-msg-unread" aria-label="Non lu">1</span>}
                <U3Arrow size={13} />
              </button>
            ))}
            {shownThreads.length === 0 && <p className="u3-soft-note">Aucune conversation ne correspond.</p>}
            <p className="u3-msg-privacy"><Icon name="shield" size={12} /> Canal privé · vous contrôlez les participants et les données partagées</p>
            <p className="u3-msg-crypto">Vos échanges restent chiffrés de bout en bout</p>
          </section>
        )}
      </main>
    </div>
  )
}

function Profile({
  name, memberSince, goal, domains, health, theme, onName, onGoal, onToggleDomain, onToggleHealth, onOpenWeight, onExit,   onOpenSettings, onTheme, onExportData, onDeleteAccount,
}: {
  name: string
  memberSince: number
  goal: string
  domains: V3Domain[]
  health: boolean
  theme: 'dark' | 'light'
  onName: (v: string) => void
  onGoal: (v: string) => void
  onToggleDomain: (d: V3Domain) => void
  onToggleHealth: () => void
  onOpenWeight: () => void
  onExit: () => void
  onOpenSettings: () => void
  onTheme: (t: 'dark' | 'light') => void
  onExportData: () => void
  onDeleteAccount: () => void
}) {
  const [editing, setEditing] = useState(false)
  const [notif, setNotif] = useState(true)
  const [units, setUnits] = useState<'Métrique' | 'Impérial'>('Métrique')
  const [language, setLanguage] = useState<'Français' | 'English'>('Français')
  const [healthOpen, setHealthOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const scroll = useTabScroll('profile')

  return (
    <div className="u3-screen u3-profile">
      <span className="u3-halo" aria-hidden />
      <main ref={scroll.ref} onScroll={scroll.onScroll} className="u3-scroll u3-page u3-carnet-scroll">
        <header className="u3-page-head">
          <div>
            <span className="u3-eyebrow">VOTRE ESPACE</span>
            <h1>{name || 'Profil'}</h1>
          </div>
          <button
            type="button"
            className={'u3-chip ev-edit-toggle' + (editing ? ' is-on' : '')}
            onClick={() => setEditing(v => !v)}
            aria-pressed={editing}
          >
            <Icon name={editing ? 'check' : 'edit'} size={13} /> {editing ? 'Terminer' : 'Modifier'}
          </button>
        </header>

        <section className="u3-profile-card">
          <img className="u3-profile-photo" src="https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=300&q=80&auto=format&fit=crop" alt="Votre photo de profil" />
          {editing ? (
            <div className="u3-profile-edit">
              <label>Prénom<input value={name} onChange={e => onName(e.target.value)} /></label>
            </div>
          ) : (
            <div className="u3-profile-id">
              <p>Membre depuis {memberSince} · {goal ? `Objectif : ${goal.toLowerCase()}` : 'Objectif à définir'}</p>
            </div>
          )}
        </section>

        <section className="ev-profile-stats" aria-label="Votre activité">
          <span className="ev-profile-stat"><strong>28</strong><em>séances</em></span>
          <span className="ev-profile-stat"><strong>3</strong><em>coachs</em></span>
          <span className="ev-profile-stat"><strong>16</strong><em>jours actifs</em></span>
        </section>

        <span className="u3-field-label ev-section-label">Compte</span>
        <section className="u3-settings-card ev-section-card">
          <span className="u3-eyebrow">OBJECTIF PRINCIPAL</span>
          <label className="v4-goal-select">
            <select value={goal} onChange={e => onGoal(e.target.value)} aria-label="Changer mon objectif principal">
              <option value="">Choisir un objectif</option>
              {GOALS.map(item => <option key={item.title} value={item.title}>{item.title}</option>)}
            </select>
            <Icon name="chevron-right" size={15} />
          </label>
          <p className="u3-soft-note ev-goal-hint">Choisissez un objectif pour adapter votre accueil.</p>

          <div className="ev-profile-domains">
            <span className="u3-eyebrow">DOMAINES SUIVIS</span>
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
          </div>

          <button type="button" className="u3-setting-row" onClick={() => setHealthOpen(true)} aria-pressed={health}>
            <span><Icon name="activity" size={15} /> Appareils et montres connectés</span>
            <em>{health ? 'Apple Watch · connectée' : 'Aucun appareil'}</em>
          </button>
          <button type="button" className="u3-setting-row" onClick={onOpenWeight}>
            <span><Icon name="scale" size={15} /> Poids & corps</span>
            <em>À renseigner <Icon name="chevron-right" size={11} /></em>
          </button>
        </section>

        <span className="u3-field-label ev-section-label">Préférences</span>
        <section className="u3-settings-card ev-section-card">
          <button type="button" className="u3-setting-row" onClick={() => setNotif(v => !v)} aria-pressed={notif}>
            <span><Icon name="bell" size={15} /> Notifications</span>
            <span className={'u3-switch' + (notif ? ' is-on' : '')}><i /></span>
          </button>
          <button type="button" className="u3-setting-row" onClick={() => setUnits(units === 'Métrique' ? 'Impérial' : 'Métrique')}>
            <span><Icon name="scale" size={15} /> Unités et mesures</span><em>{units}</em>
          </button>
          <button type="button" className="u3-setting-row" onClick={() => setLanguage(language === 'Français' ? 'English' : 'Français')}>
            <span><Icon name="grid" size={15} /> Langue</span><em>{language}</em>
          </button>
          <button type="button" className="u3-setting-row" onClick={() => onTheme(theme === 'dark' ? 'light' : 'dark')}>
            <span><Icon name={theme === 'dark' ? 'moon' : 'sun'} size={15} /> Apparence</span><em>{theme === 'dark' ? 'Sombre' : 'Clair'}</em>
          </button>
        </section>

        <span className="u3-field-label ev-section-label">Confidentialité et données</span>
        <section className="u3-settings-card ev-section-card">
          <button type="button" className="u3-setting-row" onClick={onOpenSettings}>
            <span><Icon name="lock" size={15} /> Données partagées avec les coachs</span>
            <em>Privé <Icon name="chevron-right" size={11} /></em>
          </button>
          <button type="button" className="u3-setting-row" onClick={() => setHealthOpen(true)} aria-pressed={health}>
            <span><Icon name="heart" size={15} /> Gérer mes données de santé</span>
            <em>{health ? 'Connectées' : 'Non connectées'}</em>
          </button>
          <button type="button" className="u3-setting-row" onClick={onExportData}>
            <span><Icon name="share" size={15} /> Exporter mes données</span>
            <em>JSON <Icon name="chevron-right" size={11} /></em>
          </button>
        </section>

        <span className="u3-field-label ev-section-label">Compte et sécurité</span>
        <section className="u3-settings-card ev-section-card">
          <button type="button" className="u3-setting-row" onClick={onExit}>
            <span><Icon name="chevron-left" size={15} /> Se déconnecter</span>
          </button>
          <button type="button" className="u3-setting-row is-danger" onClick={() => setDeleteOpen(true)}>
            <span><Icon name="trash" size={15} /> Supprimer mon compte</span>
            <Icon name="chevron-right" size={11} />
          </button>
        </section>
      </main>

      {healthOpen && (
        <Sheet onClose={() => setHealthOpen(false)} label="Données de santé">
          <SheetHead
            eyebrow="CONFIDENTIALITÉ ET DONNÉES"
            title={health ? 'Vos données de santé' : 'Connecter vos données de santé'}
            onClose={() => setHealthOpen(false)}
          />
          <p className="u3-sheet-sub">EVOL lit votre sommeil et votre activité pour adapter vos recommandations. Ces données restent privées et vous pouvez les retirer à tout moment.</p>
          <p className="u3-soft-note">Rien n’est partagé avec vos coachs sans votre accord.</p>
          <button type="button" className="u3-btn u3-sheet-btn" onClick={() => { onToggleHealth(); setHealthOpen(false) }}>
            {health ? 'Déconnecter mes données' : 'Autoriser la connexion'}
          </button>
          <button type="button" className="u3-quiet-link" onClick={() => setHealthOpen(false)}>Plus tard</button>
        </Sheet>
      )}

      {deleteOpen && (
        <DeleteAccountSheet
          onClose={() => setDeleteOpen(false)}
          onDelete={() => { setDeleteOpen(false); onDeleteAccount() }}
        />
      )}
    </div>
  )
}

function DeleteAccountSheet({ onClose, onDelete }: { onClose: () => void; onDelete: () => void }) {
  const [step, setStep] = useState<1 | 2>(1)
  return (
    <Sheet onClose={onClose} label="Supprimer mon compte">
      <SheetHead
        eyebrow="COMPTE ET SÉCURITÉ"
        title={step === 1 ? 'Supprimer mon compte' : 'Confirmer la suppression'}
        onClose={onClose}
      />
      {step === 1 ? (
        <>
          <p className="u3-sheet-sub">Cette action supprime votre profil, votre carnet et vos partages. Elle est définitive.</p>
          <p className="u3-soft-note">Vous pouvez exporter vos données avant de continuer.</p>
          <button type="button" className="u3-btn u3-sheet-btn" onClick={() => setStep(2)}>
            Continuer
          </button>
          <button type="button" className="u3-quiet-link" onClick={onClose}>Annuler</button>
        </>
      ) : (
        <>
          <p className="u3-sheet-sub">Dernière étape. Votre compte et vos données seront supprimés maintenant.</p>
          <button type="button" className="u3-btn u3-sheet-btn" onClick={onDelete}>
            Confirmer la suppression
          </button>
          <button type="button" className="u3-quiet-link" onClick={() => setStep(1)}>Retour</button>
        </>
      )}
    </Sheet>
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
        <p>Dictez naturellement. La date, le domaine et la valeur sont prêts à être validés — jamais de retranscription brute.</p>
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
          <em>Parlez naturellement, la note est structurée ensuite.</em>
          <button type="button" className="u3-btn u3-sheet-btn" onClick={() => setPhase('structuring')}>Arrêter la note</button>
        </div>
      )}

      {phase === 'structuring' && (
        <div className="u3-voice-idle">
          <span className="u3-voice-spinner" aria-hidden />
          <strong>La note est structurée…</strong>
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

function CaptureSheet({ photo, initialMode = 'menu', onClose, onChoosePhoto, onFinish }: {
  photo: string | null
  initialMode?: 'menu' | 'session' | 'mood' | 'habit'
  onClose: () => void
  onChoosePhoto: () => void
  onFinish: (kind: JournalEntry['kind'], title?: string, note?: string) => void
}) {
  const [mode, setMode] = useState<'menu' | 'session' | 'mood' | 'habit'>(initialMode)
  const [sessionType, setSessionType] = useState<string | null>(null)
  const [duration, setDuration] = useState<number | null>(null)

  if (photo) {
    return (
      <ImmersiveSheet
        image={photo}
        alt="Photo que vous venez de prendre"
        eyebrow="PHOTO AJOUTÉE"
        title="C’est quoi, cette photo ?"
        onClose={onClose}
        full
      >
        <div className="u3-capture-choices ev-capture-choices">
          <button type="button" className="u3-capture-choice is-primary" onClick={() => onFinish('Transformation', 'Photo de transformation', 'Visible seulement par vous.')}>
            <span><Icon name="camera" size={19} /></span>
            <strong>Photo simple</strong>
            <em>Privée, pour vous ou un partage choisi.</em>
          </button>
        </div>
        <button type="button" className="u3-quiet-link ev-capture-close" onClick={onClose}>Fermer</button>
      </ImmersiveSheet>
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

function ExplorerViewToggle({ view, onChange }: { view: 'map' | 'list'; onChange: (view: 'map' | 'list') => void }) {
  return (
    <div className="xp5-switch" role="group" aria-label="Affichage de l’explorateur">
      <button
        type="button"
        className={view === 'map' ? 'is-on' : ''}
        aria-label="Voir les cartes"
        aria-pressed={view === 'map'}
        onClick={() => onChange('map')}
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
          <rect x="3.5" y="3.5" width="7" height="7" rx="1.6" />
          <rect x="13.5" y="3.5" width="7" height="7" rx="1.6" />
          <rect x="3.5" y="13.5" width="7" height="7" rx="1.6" />
          <rect x="13.5" y="13.5" width="7" height="7" rx="1.6" />
        </svg>
      </button>
      <button
        type="button"
        className={view === 'list' ? 'is-on' : ''}
        aria-label="Voir la liste"
        aria-pressed={view === 'list'}
        onClick={() => onChange('list')}
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      </button>
    </div>
  )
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
  const [filterMenu, setFilterMenu] = useState<'domain' | 'price' | 'format' | null>(null)
  const [listActive, setListActive] = useState<string | null>(null)
  const [mapReady, setMapReady] = useState(false)
  const [loaderGone, setLoaderGone] = useState(false)
  const listScroll = useTabScroll('explorer-list')

  const normalizedQuery = normalizeText(query.trim())
  const searched = normalizedQuery
    ? coaches.filter(c =>
        normalizeText([c.name, c.role, c.xpCategory, c.city, c.tags.join(' ')].join(' ')).includes(normalizedQuery),
      )
    : coaches
  const pinned = searched.filter(c => c.u3Formats.includes('presentiel'))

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

  const chooseFormat = (value: 'all' | Modality) => {
    haptic('select')
    setFilterMenu(null)
    onPick(null)
    onFormat(value)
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

  const renderCard = (c: U3Coach) => {
    const presentiel = c.u3Formats.includes('presentiel')
    return (
      <article
        key={c.id}
        role="listitem"
        className={'xp5-card' + (listActive === c.id || pick === c.id ? ' is-on' : '')}
        onPointerDown={() => { setListActive(c.id); onPick(c.id) }}
      >
        <button
          type="button"
          className="xp5-card-open"
          onClick={() => { haptic('select'); onOpenCoach(c) }}
        >
          <span className="xp5-card-top">
            <span className="xp5-card-avatar">
              <img
                src={c.photo}
                alt=""
                onError={e => {
                  const img = e.currentTarget
                  if (img.dataset.fallback === '1') return
                  img.dataset.fallback = '1'
                  img.src = COACH_FALLBACK_PHOTO
                }}
              />
            </span>
            <span className="xp5-card-id">
              <span className="xp5-card-line">
                <strong>{firstName(c.name)}</strong>
                <span className="xp5-card-price">{formatEuro(c.price)}</span>
              </span>
              <em>{c.role}</em>
              <span className="xp5-card-meta-line">
                <span>★ {formatRating(c.rating)}</span>
                <span>{formatCity(c.city)}</span>
                <span>{presentiel ? 'Présentiel ou à distance' : 'À distance'}</span>
              </span>
            </span>
          </span>
        </button>

        <span className="xp5-card-foot">
          <button
            type="button"
            className="xp5-card-reserve"
            onClick={() => { haptic('select'); onOpenCoach(c) }}
          >
            Réserver
          </button>
        </span>
      </article>
    )
  }

  const renderControls = () => (
    <div className="xp5-controls">
      <label className="xp5-search">
        <Icon name="search" size={15} />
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
      </label>

      <div className="xp5-filters" role="group" aria-label="Filtres">
        <button
          type="button"
          className={chip(format !== 'all')}
          onClick={() => {
            if (format !== 'all') chooseFormat('all')
            else setFilterMenu(filterMenu === 'format' ? null : 'format')
          }}
          aria-pressed={format !== 'all'}
          aria-expanded={filterMenu === 'format'}
          aria-label={format !== 'all' ? 'Retirer le filtre de séance' : 'Filtrer par type de séance'}
        >
          <span>{format === 'all' ? 'Tous' : format === 'presentiel' ? 'Présentiel' : 'Distanciel'}</span>
          <Icon name="chevron-down" size={10} />
        </button>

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
          <span>{maxPrice < 999 ? `≤ ${maxPrice} €` : 'Tarif'}</span>
          <Icon name="chevron-down" size={10} />
        </button>
      </div>

      {filterMenu && (
        <div
          className="xp5-filter-menu xp5-filter-inline"
          role="group"
          aria-label={filterMenu === 'domain' ? 'Filtrer par domaine' : filterMenu === 'format' ? 'Filtrer par type de séance' : 'Filtrer par prix'}
        >
          <span className="xp5-filter-menu-title">{filterMenu === 'domain' ? 'Domaine' : filterMenu === 'format' ? 'Type de séance' : 'Prix maximum'}</span>
          <div className="xp5-filter-menu-options">
            {filterMenu === 'domain' ? (
              <>
                <button type="button" className={chip(category === 'all')} onClick={() => chooseCategory('all')} aria-pressed={category === 'all'}>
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
            ) : filterMenu === 'format' ? (
              <>
                <button type="button" className={chip(format === 'all')} onClick={() => chooseFormat('all')} aria-pressed={format === 'all'}>
                  Tous
                </button>
                {([['presentiel', 'Présentiel'], ['visio', 'Distanciel']] as const).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    className={chip(format === value)}
                    onClick={() => chooseFormat(value)}
                    aria-pressed={format === value}
                  >
                    {label}
                  </button>
                ))}
                <button type="button" className={chip(availableOnly)} onClick={toggleAvailable} aria-pressed={availableOnly}>
                  Aujourd’hui
                </button>
              </>
            ) : (
              <>
                <button type="button" className={chip(maxPrice === 999)} onClick={() => choosePrice(999)} aria-pressed={maxPrice === 999}>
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
      )}
    </div>
  )

  return (
    <div className={'u3-screen xp5 ' + (view === 'list' ? 'is-list' : 'is-map')}>
      <div className="xp5-map-layer" aria-hidden={view === 'list' ? true : undefined}>
        <CoachMap
          coaches={pinned.map(c => ({
            id: c.id,
            name: c.name,
            photo: c.photo,
            price: c.price,
            domain: c.xpCategory,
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

      {view === 'map' && (
        <header className="xp5-top">
          <div className="xp5-head">
            <div className="xp5-head-copy">
              <h1>Explorer</h1>
              <p className="xp5-sub">Trouvez votre coach, près de chez vous ou en visio.</p>
            </div>
          </div>
          {renderControls()}
        </header>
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
          {searched.length === 0 && loaderGone && (
            <div className="xp5-map-empty">
              <strong>Aucun coach ne correspond.</strong>
              <p>Retirez un filtre ou élargissez la recherche.</p>
              <button type="button" onClick={resetAll}>Réinitialiser</button>
            </div>
          )}

          <section className="xp5-sheet" aria-label="Autour de vous">
            <div className="xp5-sheet-head">
              <div>
                <h2>Autour de vous</h2>
                <p>{searched.length} coach{searched.length === 1 ? '' : 's'} · {pinned.length} sur la carte</p>
              </div>
              <ExplorerViewToggle view={view} onChange={changeView} />
            </div>
            {searched.length > 0 && (
              <div className="xp5-cards" role="list" aria-label="Coachs autour de vous">
                {searched.map(renderCard)}
              </div>
            )}
          </section>
        </>
      )}

      {view === 'list' && (
        <main
          ref={listScroll.ref}
          onScroll={listScroll.onScroll}
          className="xp5-list"
          aria-label="Liste des coachs autour de vous"
        >
          <div className="xp5-list-head">
            <div className="xp5-list-copy">
              <span className="xp5-list-eyebrow">Explorer</span>
              <h2>Autour de vous</h2>
            </div>
            <ExplorerViewToggle view={view} onChange={changeView} />
          </div>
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

          {renderControls()}

          {searched.length === 0 ? (
            <div className="xp5-empty">
              <span className="xp5-empty-icon"><Icon name="search" size={17} /></span>
              <strong>Aucun coach ne correspond.</strong>
              <p>Retirez un filtre ou élargissez la recherche.</p>
              <button type="button" onClick={resetAll}>Réinitialiser</button>
            </div>
          ) : (
            <div className="xp5-cards" role="list" aria-label="Coachs à la une">
              {searched.map(renderCard)}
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
  coach, picked, onPick, onBack, onReserve, onMessage,
}: {
  coach: U3Coach
  picked: U3Slot | null
  onPick: (s: U3Slot) => void
  onBack: () => void
  onReserve: () => void
  onMessage: () => void
}) {
  const allSlots = [...upcomingSlots(coach.u3Slots), ...extraSlots(coach)]
  const programs = coachPrograms(coach.xpCategory, coach.price)
  const freebie = coachFreebie(coach.xpCategory, coach.price)
  const reviews = coachReviews(coach.xpCategory, coach.testimonial)
  const heroPhoto = coach.photo.replace(/w=\d+&h=\d+/, 'w=900&h=900')
  const poster = coach.photo.replace(/w=\d+&h=\d+/, 'w=1200&h=675')
  const shortBio = coach.bio.split('. ')[0].replace(/\.$/, '') + '.'
  const studentsCount = coach.students > 0 ? coach.students : 320
  const showFooter = coach.available && allSlots.length > 0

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

  return (
    <div className={'u3-screen xp6-profile' + (showFooter ? ' has-footer' : '')}>
      <button type="button" className="xp6-back" onClick={onBack} aria-label="Retour à l’explorateur">
        <Icon name="chevron-left" size={18} />
      </button>

      <main className="u3-scroll xp6-scroll" ref={scrollRef}>
        <header className="xp6-hero">
          <img className="xp6-photo" src={heroPhoto} alt={`Portrait de ${coach.name}`} />
          <span className="xp6-verified"><Icon name="shield" size={11} /> Vérifié</span>
        </header>

        <div className="xp6-content">
          <div className="xp6-id">
            <h1 className="xp6-name">{firstName(coach.name)}</h1>
            <p className="xp6-sub">{coach.role} · {coach.city}</p>
            <p className="xp6-facts">
              <span className="xp6-rating"><Icon name="star" size={11} filled />{coach.rating}</span>
              <i aria-hidden>·</i>
              <span>{coach.reviews} avis</span>
              <i aria-hidden>·</i>
              <span>{studentsCount} élèves</span>
            </p>
            <ul className="xp6-tags">
              {coach.tags.slice(0, 3).map(tag => <li key={tag}>{tag}</li>)}
            </ul>
          </div>
          <p className="xp6-bio">{shortBio}</p>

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

          <section className="xp6-section xp6-programs-section">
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
          <section className="xp6-section xp6-reviews-section">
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
            <div className="tst-rail xp6-tst-rail" role="list" aria-label="Avis vérifiés">
              {(reviewsOpen ? reviews : reviews.slice(0, 2)).map(review => (
                <TestimonialCard
                  key={`${review.name}-${review.text.slice(0, 12)}`}
                  quote={review.text}
                  name={review.name}
                  domain={DOMAIN_LABEL[coach.u3Domain]}
                  photo={review.photo}
                />
              ))}
            </div>
          </section>

        </div>
      </main>

      {showFooter && (
        <footer className="u3-footer xp6-footer">
          <button type="button" className="xp6-cta" onClick={onReserve}>
            Réserver une séance
            {selected && <em> · {shortDate(selected.date).toLocaleLowerCase('fr-FR')} · {selected.time}</em>}
          </button>
          <button type="button" className="xp6-cta is-secondary" onClick={onMessage}>
            Envoyer un message
          </button>
        </footer>
      )}
    </div>
  )
}

/* ============================================================
   6 · RÉSERVATION
   ============================================================ */

function Booking({
  coach, slots, selected, onSelect, onBack, onContinue,
}: {
  coach: U3Coach
  slots: U3Slot[]
  selected: U3Slot | null
  onSelect: (s: U3Slot) => void
  onBack: () => void
  onContinue: () => void
}) {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone
  const ordered = [...slots].sort((a, b) =>
    new Date(`${a.date}T${a.time}`).getTime() - new Date(`${b.date}T${b.time}`).getTime()
  )
  const groups: { date: string; slots: U3Slot[] }[] = []
  ordered.forEach(slot => {
    const group = groups.find(item => item.date === slot.date)
    if (group) group.slots.push(slot)
    else groups.push({ date: slot.date, slots: [slot] })
  })

  return (
    <div className="u3-screen u3-booking">
      <header className="u3-topbar">
        <button type="button" className="u3-icon-btn" onClick={onBack} aria-label="Retour au profil">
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

        <div className="u3-booking-reminder">
          <span><Icon name="bell" size={15} /></span>
          <p><strong>Rappel 24 h avant</strong><em>Notification et e-mail, avec le lien visio ou l’adresse.</em></p>
        </div>

        <p className="u3-booking-zone"><Icon name="calendar" size={11} /> {new Date().getFullYear()} · {tz}</p>

        {groups.map(group => (
          <section className="u3-book-day" key={group.date} aria-label={dateLabel(group.date)}>
            <h2 className="u3-book-day-label">{dateLabel(group.date)}</h2>
            <div className="u3-book-slots">
              {group.slots.map(slot => {
                const on = selected?.id === slot.id
                return (
                  <button
                    key={slot.id}
                    type="button"
                    className={'u3-slot-block' + (on ? ' is-on' : '')}
                    onClick={() => onSelect(slot)}
                    aria-pressed={on}
                  >
                    <strong>{slot.time}</strong>
                    <em>{MODALITY_LABEL[slot.modality]} · {slot.price} €</em>
                    {on && <span className="u3-slot-tick" aria-hidden><U3Check size={10} /></span>}
                  </button>
                )
              })}
            </div>
          </section>
        ))}

        {slots.length === 0 && (
          <div className="u3-empty">
            <span className="u3-empty-ico"><Icon name="calendar" size={21} /></span>
            <p>Aucun créneau disponible.</p>
          </div>
        )}

        <p className="u3-privacy">
          <Icon name="lock" size={12} /> Paiement sécurisé · rappel 24 h avant · annulation gratuite jusqu’à 24 h avant.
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
  booking, coach, onHome,
}: {
  booking: CoacheeBooking
  coach: U3Coach
  onHome: () => void
}) {
  return (
    <div className="u3-screen u3-confirm">
      <span className="u3-halo" aria-hidden />
      <main className="u3-scroll u3-confirm-body">
        <span className="u3-confirm-icon"><U3Check size={24} /></span>
        <span className="u3-eyebrow">RÉSERVATION CONFIRMÉE</span>
        <h1>C’est <span className="u3-grad-text">réservé.</span></h1>
        <div className="u3-confirm-card">
          <img src={coach.photo} alt="" />
          <span>
            <strong>{coach.name}</strong>
            <em>{dateLabel(booking.date)} · {booking.time}</em>
            <em>{MODALITY_LABEL[booking.modality]} · {FORMAT_LABEL[booking.format]} · {booking.price} €</em>
          </span>
        </div>

        <p className="u3-confirm-share-note">
          Vous pouvez partager vos données avec ce coach à tout moment, depuis Profil.
        </p>

        <p className="u3-confirm-note">
          <Icon name="calendar" size={12} /> Un rappel vous sera envoyé 24 h avant.
        </p>
      </main>

      <footer className="u3-footer">
        <button type="button" className="u3-btn" onClick={onHome}>Retour à mon accueil</button>
      </footer>
    </div>
  )
}

/* ============================================================
   FEUILLES
   ============================================================ */

function Sheet({ children, onClose, label }: { children: ReactNode; onClose: () => void; label: string }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])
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

function ImmersiveSheet({ image, alt, eyebrow, title, onClose, children, photoOverlay, full }: {
  image?: string
  alt?: string
  eyebrow: string
  title: string
  onClose: () => void
  children: ReactNode
  photoOverlay?: ReactNode
  full?: boolean
}) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className="v4-immersive-backdrop" onClick={onClose}>
      <div className={'v4-immersive' + (full ? ' is-full' : '')} role="dialog" aria-modal="true" aria-label={title} onClick={event => event.stopPropagation()}>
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
          {photoOverlay}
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

function DomainSheet({ domain, mealAdded, onClose, onAddPhoto, onHome, onOpenCarnet, onWork }: {
  domain: HomeDomainKey
  mealAdded: boolean
  onClose: () => void
  onAddPhoto: () => void
  onHome: () => void
  onOpenCarnet: () => void
  onWork: () => void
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
          {domain === 'nutrition' && <NutritionDetail mealAdded={mealAdded} />}
          {domain === 'sleep' && <SleepDetail />}
          {domain === 'calm' && <CalmDetail />}
          {domain === 'development' && <DevelopmentDetail onOpenCarnet={onOpenCarnet} />}
          {domain === 'weight' && <WeightDetail onAddPhoto={onAddPhoto} onHome={onHome} />}
        </div>
        <footer className="v4-domain-foot">
          <button type="button" className="u3-btn u3-sheet-btn" onClick={onWork}>
            Travailler ce domaine <U3Arrow size={14} />
          </button>
        </footer>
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

function NutritionDetail({ mealAdded }: { mealAdded: boolean }) {
  const target = 2200
  const consumed = mealAdded ? 1660 : 1040
  const remaining = target - consumed
  return (
    <div className="v4-calorie-hero">
      <CalorieRing consumed={consumed} target={target} remaining={remaining} />
      <div className="v4-calorie-compare"><TrendPill trend={mealAdded ? '+ 12 g de protéines' : '3 repas sur 4'} tone={mealAdded ? 'up' : 'flat'} /><span>{consumed} consommées · objectif 2 200 kcal</span></div>
      <p className="v4-detail-sentence">{mealAdded ? 'Votre apport suit votre objectif.' : 'Votre journée est en cours.'}</p>
    </div>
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

function SleepMonthChart() {
  const nights = [6.4, 6.8, 7.1, 6.2, 7.4, 7.6, 7.2, 6.9, 7.8, 7.1, 6.6, 7.3, 7.5, 7.0, 6.8, 7.6, 7.9, 7.2, 7.4, 6.9, 7.1, 7.7, 7.3, 7.0, 7.5, 7.8, 7.2, 7.4, 7.1, 7.2]
  const points = nights.map((value, index) => `${4 + index * 10.4},${92 - (value - 6) * 32}`).join(' ')
  return (
    <div className="v4-chart-card">
      <svg className="v4-chart" viewBox="0 0 320 104" role="img" aria-label="Durée du sommeil sur les trente dernières nuits">
        <g className="v4-chart-grid">
          <line x1="0" y1="28" x2="320" y2="28" />
          <line x1="0" y1="60" x2="320" y2="60" />
          <line x1="0" y1="92" x2="320" y2="92" />
        </g>
        <polyline className="v4-chart-line" points={points} />
        <circle className="v4-chart-dot" cx="306" cy={92 - (7.2 - 6) * 32} r="4" />
      </svg>
      <div className="v4-chart-axis"><span>il y a 30 nuits</span><span>moyenne 7 h 12</span><span>cette nuit</span></div>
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

      <DetailSection title="30 derniers jours" hint="Durée par nuit">
        <SleepMonthChart />
      </DetailSection>

      <div className="v4-detail-tips">
        <span className="u3-eyebrow">CONSEILS D’EVA</span>
        <p><strong>Même heure, trois soirs.</strong> Couchez-vous à 23 h 15 trois soirs de suite : la régularité pèse plus que la durée.</p>
        <p><strong>Écrans coupés 30 minutes avant.</strong> Lisez plutôt quelques pages : l’endormissement sera plus court.</p>
      </div>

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

function WeightDetail({ onAddPhoto, onHome }: { onAddPhoto: () => void; onHome: () => void }) {
  return (
    <>
      <button type="button" className="u3-quiet-link ev-weight-home" onClick={onHome}>
        <Icon name="chevron-left" size={14} /> Retour à l’accueil
      </button>

      <DetailHero label="Poids lissé" value="72,4" unit="kg" meta="Tendance 7 jours · objectif 68 kg" trend="− 0,6 kg / 7 j" tone="up" />
      <span className="v4-device-badge"><Icon name="scale" size={12} /> Balance connectée · Withings</span>

      <DetailSection title="Tendance" hint="Jamais le bruit du jour">
        <WeightChart />
      </DetailSection>

      <DetailSection title="Vos photos" hint="Quand vous serez prêt">
        <BeforeAfter onAddPhoto={onAddPhoto} />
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

function BeforeAfter({ onAddPhoto }: { onAddPhoto: () => void }) {
  return (
    <div className="v4-ba-empty">
      <span className="v4-ba-empty-ico"><Icon name="camera" size={22} /></span>
      <strong>Vos photos, à votre rythme.</strong>
      <p>Ajoutez une première photo quand vous le souhaitez.</p>
      <button type="button" className="v4-detail-action" onClick={onAddPhoto}>
        Ajouter une photo <U3Arrow size={14} />
      </button>
      <small><Icon name="lock" size={11} /> Privé par défaut, visible par vous seule.</small>
    </div>
  )
}

function MealSheet({ added, photo, autoAnalyze, onClose, onAdd, onSeeJournal }: {
  added: boolean
  photo: string
  autoAnalyze: boolean
  onClose: () => void
  onAdd: (kcal: number) => void
  onSeeJournal: () => void
}) {
  const [state, setState] = useState<'idle' | 'analyzing' | 'done'>(autoAnalyze ? 'analyzing' : added ? 'done' : 'idle')
  const [kcal, setKcal] = useState(620)
  const [correcting, setCorrecting] = useState(false)

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="eva-plate-backdrop" onClick={onClose}>
      <div className="eva-plate-sheet" role="dialog" aria-modal="true" aria-label="Analyse du plat" onClick={event => event.stopPropagation()}>
        <div className="eva-plate-photo">
          <img src={photo} alt="Photo du plat analysé" />
          <span className="eva-plate-tag">Déjeuner · 12:30</span>
          <button type="button" className="eva-plate-close" onClick={onClose} aria-label="Fermer">
            <Icon name="close" size={18} />
          </button>
        </div>

        <div className="eva-plate-body">
          <div className="eva-plate-signature">
            <span className="eva-plate-mark" aria-hidden>
              <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="3.2" />
                <path d="M4 12c0-3.2 3.6-5.6 8-5.6s8 2.4 8 5.6-3.6 5.6-8 5.6S4 15.2 4 12Z" />
              </svg>
            </span>
            <span className="eva-plate-word">Eva</span>
          </div>

          {state === 'done' ? (
            <>
              <p className="eva-plate-analysis">Bonne densité de protéines et de fibres. Un fruit frais suffit pour compléter les glucides.</p>

              <div className="eva-plate-stats">
                <div>
                  <span>Calories</span>
                  <strong>{kcal}<em>kcal</em></strong>
                </div>
                <div>
                  <span>Protéines</span>
                  <strong>38<em>g</em></strong>
                </div>
                <div>
                  <span>Glucides</span>
                  <strong>58<em>g</em></strong>
                </div>
              </div>

              <div className="eva-plate-rows">
                <div><span>Lipides</span><strong>24 g</strong></div>
                <div><span>Part de l’apport du jour</span><strong>26 %</strong></div>
                <div><span>Repas</span><strong>Déjeuner</strong></div>
              </div>

              {correcting && (
                <div className="eva-plate-correct">
                  <span>Estimation modifiable · ± 15 %</span>
                  <div>
                    <button type="button" onClick={() => { haptic('light'); setKcal(value => Math.max(100, value - 20)) }} aria-label="Retirer vingt kilocalories">− 20</button>
                    <button type="button" onClick={() => { haptic('light'); setKcal(value => value + 20) }} aria-label="Ajouter vingt kilocalories">+ 20</button>
                  </div>
                </div>
              )}

              <div className="eva-plate-actions">
                <button
                  type="button"
                  className="eva-plate-btn is-ghost"
                  onClick={() => setCorrecting(value => !value)}
                  aria-expanded={correcting}
                >Corriger</button>
                <button
                  type="button"
                  className="eva-plate-btn is-primary"
                  onClick={() => added ? onSeeJournal() : onAdd(kcal)}
                >Enregistrer</button>
              </div>

              <p className="eva-plate-note">Eva estime à partir de la photo, on peut corriger la portion avant d’enregistrer.</p>
            </>
          ) : (
            <>
              <p className="eva-plate-analysis">
                {state === 'analyzing'
                  ? 'EVA lit votre assiette…'
                  : 'EVA reconnaît les aliments, estime les calories et répartit les macronutriments. Vous ajustez la portion avant d’enregistrer.'}
              </p>
              {state === 'idle' && (
                <button type="button" className="eva-plate-action" onClick={() => setState('analyzing')}>
                  Lancer l’analyse EVA
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {state === 'analyzing' && <AnalyzeTimer onDone={() => setState('done')} />}
    </div>
  )
}

function AnalyzeTimer({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, 1400)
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

function CallStage({ coach, selfName, onClose }: { coach: U3Coach; selfName: string; onClose: () => void }) {
  const [micOn, setMicOn] = useState(true)
  const [camOn, setCamOn] = useState(true)
  const initials = coach.name.trim().split(/\s+/).map(part => part[0]).join('').slice(0, 2).toUpperCase()
  const selfInitials = selfName.trim().split(/\s+/).map(part => part[0]).join('').slice(0, 2).toUpperCase() || 'Vous'
  return (
    <div className="ev-call" role="dialog" aria-modal="true" aria-label={`Appel avec ${coach.name}`}>
      <header className="ev-call-head">
        <strong>{coach.name}</strong>
        <span>Séance de 1 h</span>
      </header>

      <div className="ev-call-stage">
        {coach.photo
          ? <img src={coach.photo} alt="" />
          : <span className="ev-call-initials">{initials}</span>}
        <span className="ev-call-local" aria-label="Votre caméra">
          <b>{selfInitials}</b>
          <em>Vous</em>
        </span>
      </div>

      <p className="ev-call-wait">En attente du coach</p>

      <div className="ev-call-controls">
        <button
          type="button"
          className={'ev-call-btn' + (micOn ? '' : ' is-off')}
          onClick={() => setMicOn(value => !value)}
          aria-pressed={!micOn}
          aria-label={micOn ? 'Couper le micro' : 'Activer le micro'}
        >
          <Icon name="mic" size={22} />
        </button>
        <button
          type="button"
          className={'ev-call-btn' + (camOn ? '' : ' is-off')}
          onClick={() => setCamOn(value => !value)}
          aria-pressed={!camOn}
          aria-label={camOn ? 'Couper la caméra' : 'Activer la caméra'}
        >
          <Icon name="video" size={22} />
        </button>
        <button type="button" className="ev-call-btn is-end" onClick={onClose} aria-label="Quitter l’appel">
          <Icon name="phone" size={22} />
        </button>
      </div>
    </div>
  )
}

function SessionSheet({ booking, coach, onClose, onOpenCoach, onCancel, onJoinCall }: {
  booking: CoacheeBooking
  coach: U3Coach
  onClose: () => void
  onOpenCoach: () => void
  onCancel: () => void
  onJoinCall: () => void
}) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15000)
    return () => window.clearInterval(timer)
  }, [])
  const joinOpenAt = new Date(`${booking.date}T${booking.time}:00`).getTime() - 10 * 60000
  const canJoin = Number.isFinite(joinOpenAt) && now >= joinOpenAt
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
        <span>{MODALITY_LABEL[booking.modality]} · {booking.duration} min</span>
      </div>
      <p className="u3-sheet-sub">La séance est confirmée. Un rappel vous sera envoyé 24 h avant. Vous pouvez retrouver {firstName(coach.name)} dans vos messages.</p>
      {booking.modality === 'presentiel' ? (
        booking.address ? (
          <button type="button" className="u3-session-address" onClick={() => window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(booking.address ?? '')}`, '_blank', 'noopener,noreferrer')}>
            <span className="u3-session-pin"><Icon name="pin" size={15} /></span>
            <span><strong>{booking.address}</strong><em>Ouvrir dans le plan</em></span>
            <U3Arrow size={13} />
          </button>
        ) : (
          <p className="u3-soft-note">L’adresse vous sera communiquée par votre coach.</p>
        )
      ) : booking.modality === 'visio' ? (
        <button
          type="button"
          className={'u3-btn u3-sheet-btn' + (canJoin ? '' : ' is-soon')}
          onClick={onJoinCall}
          disabled={!canJoin}
        >
          Rejoindre la visio <U3Arrow />
        </button>
      ) : (
        <p className="u3-soft-note">Votre coach vous appellera à l’heure prévue. Vérifiez que votre téléphone est joignable.</p>
      )}
      <button type="button" className="u3-btn u3-sheet-btn is-secondary" onClick={onOpenCoach}>
        Voir le profil de {firstName(coach.name)}
      </button>
      <button type="button" className="u3-btn u3-sheet-btn is-secondary" onClick={onClose}>Fermer</button>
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
      <p className="u3-pay-note">Dont {Math.round(slot.price * 0.18)} € de frais de service. Rappel 24 h avant · annulation gratuite jusqu’à 24 h avant.</p>

      <button type="button" className="u3-btn u3-sheet-btn" onClick={onPay} disabled={paying}>
        {paying ? 'Paiement en cours…' : `Payer ${slot.price} €`} {!paying && <U3Arrow />}
      </button>
      <p className="u3-stripe"><Icon name="lock" size={11} /> Paiement sécurisé par Stripe Connect.</p>
    </Sheet>
  )
}
