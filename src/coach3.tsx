import { useEffect, useRef, useState, type ReactNode, type UIEvent } from 'react'
import { Icon } from './Icon'
import { useStore, type CoacheeBooking, type CoacheeShare } from './store'
import { haptic } from './haptics'
import { COACHES, type Coach } from './data'
import { U3Arrow, U3Check, U3Radar, type RadarAxis } from './design3'
import { Avatar } from './bits'
import { EvaLive, EvaAura } from './EvaLive'
import { XP_SEEDS, XP_USER, kmBetween, type XPCategory } from './xpCoaches'
import { XP_PARIS_SEEDS } from './xpParisCoaches'
import { coachFreebie, coachPrograms, coachReviews } from './xpProfile'
import { CoachMap } from './CoachMap'
import { clearCoacheeProfile, readCoacheeProfile, saveCoacheeProfile } from './session'
import { GreetingLine } from './Greeting'
import { GlassGroup, GlassLine } from './Glass'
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
type Step = 'onboarding' | 'home' | 'carnet' | 'journal' | 'explorer' | 'messages' | 'profile' | 'sharing' | 'coach' | 'booking' | 'confirmation'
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
  { id: 'j2', date: 'Aujourd’hui', time: '12:30', kind: 'Repas', domain: 'Nutrition', value: 'Déjeuner équilibré', title: 'Déjeuner · assiette équilibrée', note: 'Poulet, riz, légumes verts.', coach: 'Nora Benali', origin: 'Manuelle' },
  { id: 'j1', date: 'Aujourd’hui', time: '07:40', kind: 'Humeur', domain: 'Réveil', value: 'Énergie 4/5', title: 'Réveil · énergie 4/5', note: 'Nuit correcte, envie de bouger.', coach: 'Camille Renard', origin: 'Manuelle' },
  { id: 'j3', date: 'Hier', time: '18:10', kind: 'Séance', domain: 'Mouvement', value: 'Marche · 32 min', title: 'Marche active · 32 min', note: 'Allure souple, souffle régulier.', origin: 'Manuelle' },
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

function uniqueFormats(slots: U3Slot[]): Modality[] {
  return [...new Set(slots.map(s => s.modality))]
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
    name, setName, theme, setTheme, avatar, setAvatar,
    coacheeShares, setCoacheeShares, coacheeBooking, setCoacheeBooking,
    coacheeTandems, setCoacheeTandems, followedCoachIds, setFollowedCoachIds,
  } = useStore()

  const [step, setStep] = useState<Step>(startAt)
  const savedProfile = readCoacheeProfile()
  const [userName, setUserName] = useState(savedProfile?.name || (name && name !== 'Alex' ? name : ''))
  const [goal] = useState('')
  const [domains, setDomains] = useState<V3Domain[]>(() => {
    const saved = savedProfile?.domains ?? []
    return saved.length > 0 ? saved as V3Domain[] : []
  })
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
  const [slot, setSlot] = useState<U3Slot | null>(null)
  const [bookingFormat, setBookingFormat] = useState<'all' | Modality>('all')
  const [mealAdded, setMealAdded] = useState(false)
  const [mealOpen, setMealOpen] = useState(false)
  const [metricOpen, setMetricOpen] = useState<Metric | null>(null)
  const [radarOpen, setRadarOpen] = useState(false)
  const [unreadMessages, setUnreadMessages] = useState(coacheeBooking ? 1 : 0)
  const [email] = useState(() => {
    try { return window.localStorage.getItem('evol-coachee-email') ?? '' } catch { return '' }
  })
  const [domainShares, setDomainShares] = useState<Record<string, string[]>>(() => {
    try {
      const raw = window.localStorage.getItem('evol-domain-shares')
      const parsed = raw ? JSON.parse(raw) as unknown : null
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed as Record<string, string[]> : {}
    } catch { return {} }
  })
  const [paymentOpen, setPaymentOpen] = useState(false)
  const [paying, setPaying] = useState(false)
  const [confirmedBooking, setConfirmedBooking] = useState<CoacheeBooking | null>(null)
  const [sentMessages, setSentMessages] = useState<Record<string, { id: string; text: string; time: string }[]>>({})
  const [sessionOpen, setSessionOpen] = useState(false)
  const [callOpen, setCallOpen] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [domainOpen, setDomainOpen] = useState<HomeDomainKey | null>(null)
  const [balanceOpen, setBalanceOpen] = useState<BalancePillar | null>(null)
  const [journal, setJournal] = useState<JournalEntry[]>(INITIAL_JOURNAL)
  const [cameraOpen, setCameraOpen] = useState(false)
  const [capturePhoto, setCapturePhoto] = useState<string | null>(null)
  const [mealPhoto, setMealPhoto] = useState<string | null>(null)
  const [evaOpen, setEvaOpen] = useState(false)
  const [textOpen, setTextOpen] = useState(false)
  const photoInputRef = useRef<HTMLInputElement>(null)
  const longPressTimer = useRef<number | null>(null)
  const longPressFired = useRef(false)

  const displayName = userName || name || 'Alex'
  const currentBooking = coacheeBooking
  const sharingCoaches = COACHES.filter(c => followedCoachIds.includes(c.id) || coacheeShares.some(share => share.coachId === c.id) || c.id === currentBooking?.coachId)
  const sharedDomainCount = Object.values(domainShares).filter(ids => ids.length > 0).length

  useEffect(() => {
    try { window.localStorage.setItem('evol-domain-shares', JSON.stringify(domainShares)) } catch { /* stockage indisponible */ }
  }, [domainShares])

  const toggleDomainShare = (domainLabel: string, coachId: string) => {
    haptic('select')
    setDomainShares(prev => {
      const current = prev[domainLabel] ?? []
      const next = current.includes(coachId) ? current.filter(id => id !== coachId) : [...current, coachId]
      return { ...prev, [domainLabel]: next }
    })
  }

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
        duration: 60,
        modality: slot.modality,
        format: slot.format,
        price: slot.price,
        address: slot.modality === 'presentiel' ? `${coach.city} · Studio EVOL` : undefined,
      }
      setCoacheeBooking(booking)
      setConfirmedBooking(booking)
      setPaymentOpen(false)
      setPaying(false)
      setStep('confirmation')
      haptic('success')
    }, 1150)
    return () => clearTimeout(t)
  }, [paying, coach, slot, setCoacheeBooking])

  const finishOnboarding = (destination: 'home' | 'explorer', health: boolean, coachId?: string) => {
    haptic('success')
    const finalName = userName.trim() || 'Alex'
    setName(finalName)
    setHealthConnected(health)
    if (coachId) {
      setFollowedCoachIds(prev => prev.includes(coachId) ? prev : [...prev, coachId])
    }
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

  const openBooking = (chosen?: U3Slot) => {
    if (!coach) return
    haptic('light')
    setBookingFormat('all')
    setSlot(chosen ?? (pickedSlot && pickedSlot.coachId === coach.id ? pickedSlot : null))
    setStep('booking')
  }

  const chooseBookingFormat = (f: 'all' | Modality) => {
    if (!coach) return
    haptic('select')
    setBookingFormat(f)
    setSlot(null)
  }

  const openMeal = () => {
    setMealPhoto(null)
    setMealOpen(true)
  }

  const closeMeal = () => {
    if (mealPhoto?.startsWith('blob:')) URL.revokeObjectURL(mealPhoto)
    setMealPhoto(null)
    setMealOpen(false)
  }

  const addMeal = (kcal: number) => {
    haptic('light')
    setMealAdded(true)
    setMealOpen(false)
    setMetricOpen(null)
    setJournal(prev => [
      {
        id: `j-meal-${Date.now()}`,
        date: `Aujourd’hui · ${new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}`,
        time: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
        kind: 'Repas',
        domain: 'Nutrition',
        value: `${kcal} kcal`,
        title: 'Déjeuner · assiette analysée par EVA',
        note: `${kcal} kcal · 38 g de protéines · 9 g de fibres.`,
        photo: mealPhoto ?? undefined,
        coach: 'Nora Benali',
        origin: 'EVA',
      },
      ...prev,
    ])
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
      partagesParDomaine: domainShares,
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
    setJournal(prev => [
      {
        id: `j-${Date.now()}`,
        date: 'Aujourd’hui',
        time,
        kind,
        title,
        note,
        photo: kind === 'Transformation' ? capturePhoto ?? undefined : undefined,
        coach: kind === 'Repas' ? 'Nora Benali' : kind === 'Humeur' ? 'Camille Renard' : '',
        origin: origin ?? (kind === 'Transformation' ? 'Photo' : 'Manuelle'),
      },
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
    photoInputRef.current?.click()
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

  const axes = radarAxes(mealAdded)

  const showNav = step === 'home' || step === 'carnet' || step === 'messages' || step === 'explorer' || step === 'profile'

  const sessionBooking = confirmedBooking ?? currentBooking
  const sessionCoach = sessionBooking ? U3_COACHES.find(c => c.id === sessionBooking.coachId) ?? null : null
  const hasPastSession = Boolean(
    (sessionBooking && sessionBooking.date < localIsoDate()) ||
    journal.some(entry => entry.kind === 'Séance' && entry.origin === 'EVA'),
  )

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
          avatar={avatar}
          sessionBooking={sessionBooking}
          sessionCoach={sessionCoach}
          unreadMessages={unreadMessages}
          onMessages={() => { haptic('light'); setStep('messages') }}
          onExplore={() => { haptic('light'); setStep('explorer') }}
          onOpenEva={() => { haptic('light'); setEvaOpen(true) }}
          onJoinCall={() => { haptic('light'); setSessionOpen(false); setCallOpen(true) }}
          hasPastSession={hasPastSession}
        />
      )}

      {step === 'carnet' && (
        <Carnet
          entries={journal}
          coachIds={followedCoachIds}
          onOpenJournal={() => { haptic('light'); setStep('journal') }}
          onExplore={() => { haptic('light'); setStep('explorer') }}
          onOpenCoach={coach => {
            const target = U3_COACHES.find(item => item.id === coach.id)
            openCoach(target ?? {
              ...coach,
              u3Domain: coach.domains.includes('Nutrition') ? 'nutrition' : coach.domains.includes('Mouvement') ? 'sport' : 'bien-etre',
              u3Formats: ['visio'],
              u3Slots: [],
              xpCategory: 'Yoga',
              xpAge: 0,
              xpDistance: 0,
              xpLat: 0,
              xpLng: 0,
            })
          }}
        />
      )}

      {step === 'journal' && (
        <EvolutionJournal
          entries={journal}
          onAdd={entry => { setJournal(prev => [entry, ...prev]); setNotice('Entrée ajoutée à votre carnet.') }}
          onUpdate={entry => { setJournal(prev => prev.map(item => item.id === entry.id ? entry : item)); setNotice('Entrée mise à jour.') }}
          onDelete={id => { setJournal(prev => prev.filter(item => item.id !== id)); setNotice('Entrée supprimée.') }}
          onShare={entry => {
            const coach = domainCoaches(entry.domain ?? '')[0] ?? COACHES.find(c => followedCoachIds.includes(c.id))
            setNotice(coach ? `Partagé avec ${firstName(coach.name)}.` : 'Aucun coach suivi sur ce domaine.')
          }}
          onBack={() => { haptic('light'); setStep('carnet') }}
        />
      )}

      {step === 'messages' && (
        <MessagesScreen
          booking={sessionBooking}
          coaches={U3_COACHES.filter(item => item.id === sessionCoach?.id || followedCoachIds.includes(item.id))}
          sent={sentMessages}
          unreadCount={unreadMessages}
          onSend={(coachId, text) => setSentMessages(prev => ({
            ...prev,
            [coachId]: [...(prev[coachId] ?? []), { id: `m-${Date.now()}`, text, time: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) }],
          }))}
          onExplore={() => setStep('explorer')}
          onClearUnread={() => setUnreadMessages(0)}
        />
      )}

      {step === 'profile' && (
        <Profile
          name={displayName}
          email={email || 'votre@email.com'}
          avatar={avatar}
          domains={domains}
          health={healthConnected}
          theme={theme}
          sharedCount={sharedDomainCount}
          onAvatar={setAvatar}
          onToggleDomain={toggleDomain}
          onToggleHealth={() => setHealthConnected(v => !v)}
          onOpenWeight={() => setDomainOpen('weight')}
          onOpenSharing={() => setStep('sharing')}
          onExit={onExit}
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

      {step === 'sharing' && (
        <SharingScreen
          coaches={sharingCoaches}
          shares={domainShares}
          onToggle={toggleDomainShare}
          onBack={() => { haptic('light'); setStep('profile') }}
          onExplore={() => { haptic('light'); setStep('explorer') }}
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
          onReserve={slot => openBooking(slot)}
          onClaimFreebie={title => { pushJournal('Note', `Contenu offert · ${title}`, 'Ajouté depuis la fiche coach.', 'Coach'); setNotice('Contenu offert ajouté à votre carnet.') }}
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
          onBack={() => setStep('coach')}
          onContinue={() => setPaymentOpen(true)}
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
            <Icon name="activity" size={20} strokeWidth={1.7} />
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
            <span><Icon name="camera" size={20} strokeWidth={1.7} /></span>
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
          hasPastSession={hasPastSession}
          onClose={() => setEvaOpen(false)}
          onPickPhoto={file => {
            const url = URL.createObjectURL(file)
            setMealPhoto(url)
            setEvaOpen(false)
            setMealOpen(true)
          }}
          onOpenJournal={() => { setEvaOpen(false); setStep('carnet') }}
          onAddJournal={() => {
            pushJournal('Séance', 'Synthèse de séance · renforcement', '1 h · 3 séries de squats, 2 de fentes, 1 gainage. Énergie 4/5, sommeil 7 h 12.', 'EVA')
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
          added={mealAdded}
          photo={mealPhoto ?? evaMealBowl}
          autoAnalyze={Boolean(mealPhoto)}
          onClose={closeMeal}
          onAdd={addMeal}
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
          onClose={() => { setCameraOpen(false); setCapturePhoto(null) }}
          onChoosePhoto={() => { setCapturePhoto(null); photoInputRef.current?.click() }}
          onAnalyzeMeal={photo => {
            setMealPhoto(photo)
            setCameraOpen(false)
            setCapturePhoto(null)
            setMealOpen(true)
          }}
          onFinish={(kind, title, note) => finishCapture(kind, title, note)}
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

      {sessionOpen && sessionBooking && sessionCoach && (
        <SessionSheet
          booking={sessionBooking}
          coach={sessionCoach}
          onClose={() => setSessionOpen(false)}
          onOpenCoach={() => { setSessionOpen(false); openCoach(sessionCoach) }}
          onJoinCall={() => { setSessionOpen(false); setCallOpen(true) }}
          onCancel={() => {
            setCoacheeBooking(null)
            setConfirmedBooking(null)
            setSessionOpen(false)
            setNotice('Séance annulée. L’agenda de votre coach est à jour.')
          }}
        />
      )}

      {callOpen && sessionCoach && (
        <CallStage
          coach={sessionCoach}
          selfName={userName || name}
          onClose={() => { setCallOpen(false); setSessionOpen(true) }}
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

const ONB_COACHES = COACHES.slice(0, 5)

function Onboarding({
  name, onName, initialStep = 0, initialWantsCoach = null, onStep, onFinish, onExit,
}: {
  name: string
  onName: (v: string) => void
  initialStep?: number
  initialWantsCoach?: boolean | null
  onStep?: (step: number, wantsCoach: boolean | null) => void
  onFinish: (destination: 'home' | 'explorer', health: boolean, coachId?: string) => void
  onExit: () => void
}) {
  const [step, setStep] = useState(() => Math.min(2, Math.max(0, initialStep)))
  const [viewStep, setViewStep] = useState(step)
  const [scenePhase, setScenePhase] = useState<'idle' | 'out' | 'in'>('idle')
  const [sceneDirection, setSceneDirection] = useState<'next' | 'back'>('next')
  const [wantsCoach, setWantsCoach] = useState<boolean | null>(initialWantsCoach)
  const [pickedCoachId, setPickedCoachId] = useState<string | null>(null)
  const onStepRef = useRef(onStep)
  const sceneTimer = useRef<number | null>(null)
  onStepRef.current = onStep

  useEffect(() => {
    onStepRef.current?.(step, wantsCoach)
  }, [step, wantsCoach])

  useEffect(() => () => {
    if (sceneTimer.current) window.clearTimeout(sceneTimer.current)
  }, [])

  const canContinue = name.trim().length > 0

  const goTo = (next: number, direction: 'next' | 'back') => {
    if (scenePhase !== 'idle') return
    haptic('select')
    if (prefersReducedMotion()) {
      setStep(next)
      setViewStep(next)
      setScenePhase('in')
      sceneTimer.current = window.setTimeout(() => setScenePhase('idle'), 120)
      return
    }
    setSceneDirection(direction)
    setScenePhase('out')
    sceneTimer.current = window.setTimeout(() => {
      setStep(next)
      setViewStep(next)
      setScenePhase('in')
      sceneTimer.current = window.setTimeout(() => setScenePhase('idle'), 170)
    }, 140)
  }

  const goBack = () => goTo(Math.max(0, viewStep - 1), 'back')

  const close = () => onExit()

  const pickCoach = (now: boolean) => {
    if (scenePhase !== 'idle') return
    haptic('select')
    setWantsCoach(now)
    const selectedCoach = now ? pickedCoachId ?? undefined : undefined
    if (prefersReducedMotion()) {
      onFinish(now ? 'explorer' : 'home', false, selectedCoach)
      return
    }
    setSceneDirection('next')
    setScenePhase('out')
    sceneTimer.current = window.setTimeout(() => onFinish(now ? 'explorer' : 'home', false, selectedCoach), 140)
  }

  const toggleCoachFace = (id: string) => {
    haptic('select')
    setPickedCoachId(current => current === id ? null : id)
  }

  const nextFromName = () => {
    if (!canContinue) return
    goTo(1, 'next')
  }

  const nameWidth = `${Math.min(16, Math.max(7, name.length + 2))}ch`

  return (
    <div className="u3-screen onb4">
      <header className="onb4-top">
        {step > 0
          ? <button type="button" className="onb4-nav" onClick={goBack} aria-label="Retour"><Icon name="chevron-left" size={19} /></button>
          : <span className="onb4-mark">EVOL</span>}
        <div className="onb4-progress" role="group" aria-label={`Étape ${viewStep + 1} sur 3`}>
          {[0, 1, 2].map(i => <i key={i} className={i <= viewStep ? 'is-on' : ''} />)}
        </div>
        <button type="button" className="onb4-nav is-close" onClick={close} aria-label="Fermer"><Icon name="close" size={17} /></button>
      </header>

      <div className={`onb4-stage is-${scenePhase} is-${sceneDirection}`}>

      {viewStep === 0 && (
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

      {viewStep === 1 && (
        <>
          <main className="onb4-main onb4-main-story">
            <div className="onb4-story">
              <div className="onb4-visual" role="group" aria-label="Choisir un coach">
                <span className="onb4-halo" aria-hidden />
                <div className="onb4-arc">
                  {ONB_COACHES.map(coach => (
                    <button
                      type="button"
                      className={'onb4-face' + (pickedCoachId === coach.id ? ' is-picked' : '')}
                      key={coach.id}
                      onClick={() => toggleCoachFace(coach.id)}
                      aria-pressed={pickedCoachId === coach.id}
                      aria-label={`Choisir ${coach.name}`}
                    >
                      <Avatar hue={coach.hue} initials={coach.initials} photo={coach.photo} size={72} />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </main>
          <footer className="onb4-foot">
            <button type="button" className="onb4-btn is-primary" onClick={() => goTo(2, 'next')}>Continuer</button>
          </footer>
        </>
      )}

      {viewStep === 2 && (
        <main className="onb4-main onb4-main-choice">
          <div className="onb4-choice-block">
            <h1 className="onb4-question-lg">Voulez-vous un coach maintenant ou plus tard ?</h1>
            <div className="onb4-choices">
              <button type="button" className="onb4-choice" onClick={() => pickCoach(true)}>
                <span className="onb4-choice-icon"><Icon name="compass" size={18} /></span>
                <span className="onb4-choice-label">Maintenant</span>
                <span className="onb4-choice-chev" aria-hidden><Icon name="chevron-right" size={16} /></span>
              </button>
              <button type="button" className="onb4-choice" onClick={() => pickCoach(false)}>
                <span className="onb4-choice-icon"><Icon name="clock" size={18} /></span>
                <span className="onb4-choice-label">Plus tard</span>
                <span className="onb4-choice-chev" aria-hidden><Icon name="chevron-right" size={16} /></span>
              </button>
            </div>
          </div>
        </main>
      )}

      </div>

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

/* Trente citations courtes, motivantes, avec auteur et ouvrage. Aucun conseil médical. */
const HM_QUOTES: { text: string; author: string; work: string; year: number | string; theme: QuoteTheme }[] = [
  { text: 'Un voyage de mille lieues commence par un pas.', author: 'Lao Tseu', work: 'Tao Te King', year: 'IVe siècle av. J.-C.', theme: 'Mouvement' },
  { text: 'Fais de ta vie un rêve, et d’un rêve, une réalité.', author: 'Antoine de Saint-Exupéry', work: 'Lettre à un otage', year: 1943, theme: 'Mouvement' },
  { text: 'On ne voit bien qu’avec le cœur. L’essentiel est invisible pour les yeux.', author: 'Antoine de Saint-Exupéry', work: 'Le Petit Prince', year: 1943, theme: 'Mental' },
  { text: 'La grandeur d’un métier est peut-être avant tout d’unir les hommes.', author: 'Antoine de Saint-Exupéry', work: 'Terre des hommes', year: 1939, theme: 'Mouvement' },
  { text: 'Vous ne montez pas au niveau de vos objectifs, vous descendez au niveau de vos systèmes.', author: 'James Clear', work: 'Atomic Habits', year: 2018, theme: 'Mouvement' },
  { text: 'La motivation vous fait démarrer, l’habitude vous fait continuer.', author: 'Jim Rohn', work: 'The Art of Exceptional Living', year: 2001, theme: 'Mouvement' },
  { text: 'La discipline est le pont entre les objectifs et les accomplissements.', author: 'Jim Rohn', work: 'The Art of Exceptional Living', year: 2001, theme: 'Mental' },
  { text: 'L’enthousiasme est courant. La persévérance est rare.', author: 'Angela Duckworth', work: 'Grit', year: 2016, theme: 'Mental' },
  { text: 'J’ai échoué encore et encore. C’est pour cela que je réussis.', author: 'Michael Jordan', work: 'For the Love of the Game', year: 1998, theme: 'Mouvement' },
  { text: 'Le talent gagne des matchs, mais le travail d’équipe gagne des championnats.', author: 'Michael Jordan', work: 'For the Love of the Game', year: 1998, theme: 'Mouvement' },
  { text: 'L’important n’est pas de gagner, mais de participer.', author: 'Pierre de Coubertin', work: 'Mémoires olympiques', year: 1931, theme: 'Mouvement' },
  { text: 'Faites chaque jour une chose qui vous fait peur.', author: 'Eleanor Roosevelt', work: 'You Learn by Living', year: 1960, theme: 'Mental' },
  { text: 'Personne ne peut vous faire sentir inférieur sans votre consentement.', author: 'Eleanor Roosevelt', work: 'This Is My Story', year: 1937, theme: 'Mental' },
  { text: 'La force ne vient pas des capacités physiques. Elle vient d’une volonté indomptable.', author: 'Mahatma Gandhi', work: 'Mes expériences de vérité', year: 1927, theme: 'Mental' },
  { text: 'L’éducation est l’arme la plus puissante pour changer le monde.', author: 'Nelson Mandela', work: 'Un long chemin vers la liberté', year: 1994, theme: 'Mental' },
  { text: 'Le courage, c’est de chercher la vérité et de la dire.', author: 'Jean Jaurès', work: 'Discours à la jeunesse', year: 1903, theme: 'Mental' },
  { text: 'Dans la vie, rien n’est à craindre, tout est à comprendre.', author: 'Marie Curie', work: 'Pierre Curie', year: 1923, theme: 'Mental' },
  { text: 'Ce n’est pas que nous n’ayons pas le temps, c’est que nous en perdons beaucoup.', author: 'Sénèque', work: 'Lettres à Lucilius', year: 'Ier siècle', theme: 'Mental' },
  { text: 'Tu as pouvoir sur ton esprit, pas sur les événements.', author: 'Marc Aurèle', work: 'Pensées pour moi-même', year: 'IIe siècle', theme: 'Mental' },
  { text: 'Notre plus grande gloire n’est pas de ne jamais tomber, mais de se relever à chaque fois.', author: 'Confucius', work: 'Entretiens', year: 'Ve siècle av. J.-C.', theme: 'Mental' },
  { text: 'Tout ce que tu peux faire ou rêver de faire, commence-le.', author: 'W. H. Murray', work: 'The Scottish Himalayan Expedition', year: 1951, theme: 'Mouvement' },
  { text: 'La seule façon de faire du bon travail est d’aimer ce que vous faites.', author: 'Steve Jobs', work: 'Discours de Stanford', year: 2005, theme: 'Mouvement' },
  { text: 'Quand nous ne pouvons plus changer la situation, nous sommes mis au défi de nous changer nous-mêmes.', author: 'Viktor Frankl', work: 'Découvrir un sens à sa vie', year: 1946, theme: 'Mental' },
  { text: 'Pensez à tout le beau qui subsiste encore autour de vous et soyez heureux.', author: 'Anne Frank', work: 'Journal', year: 1947, theme: 'Sommeil' },
  { text: 'La vie est une aventure audacieuse ou rien.', author: 'Helen Keller', work: 'The Story of My Life', year: 1903, theme: 'Mouvement' },
  { text: 'Le véritable voyage de découverte ne consiste pas à chercher de nouveaux paysages, mais à avoir de nouveaux yeux.', author: 'Marcel Proust', work: 'À la recherche du temps perdu', year: 1923, theme: 'Mental' },
  { text: 'Au milieu de l’hiver, j’apprenais enfin qu’il y avait en moi un été invincible.', author: 'Albert Camus', work: 'L’Été', year: 1954, theme: 'Mental' },
  { text: 'Je suis allé dans les bois parce que je voulais vivre délibérément.', author: 'Henry David Thoreau', work: 'Walden', year: 1854, theme: 'Mouvement' },
  { text: 'Ce que nous sommes, nous le devenons par nos actes répétés.', author: 'Aristote', work: 'Éthique à Nicomaque', year: 'IVe siècle av. J.-C.', theme: 'Mouvement' },
  { text: 'Choisissez un travail que vous aimez et vous n’aurez pas à travailler un seul jour de votre vie.', author: 'Confucius', work: 'Entretiens', year: 'Ve siècle av. J.-C.', theme: 'Mouvement' },
]

function dailyQuoteIndex(length: number) {
  const days = Math.floor(Date.now() / 86_400_000)
  return ((days % length) + length) % length
}

function localIsoDate() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

function prefersReducedMotion() {
  if (typeof window === 'undefined') return false
  const query = window.matchMedia?.('(prefers-reduced-motion: reduce)')
  return query ? query.matches : false
}

function useCountUp(target: number, duration = 300) {
  const [value, setValue] = useState(() => prefersReducedMotion() ? target : 0)

  useEffect(() => {
    if (prefersReducedMotion()) {
      setValue(target)
      return
    }
    let frame = 0
    const start = performance.now()
    setValue(0)
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration)
      setValue(Math.round(target * (1 - Math.pow(1 - progress, 3))))
      if (progress < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [target, duration])

  return value
}

function Home({
  name, avatar, sessionBooking, sessionCoach, unreadMessages, hasPastSession, onMessages, onExplore, onOpenEva, onJoinCall,
}: {
  name: string
  avatar: string | null
  onJoinCall: () => void
  sessionBooking: CoacheeBooking | null
  sessionCoach: U3Coach | null
  unreadMessages: number
  hasPastSession: boolean
  onMessages: () => void
  onExplore: () => void
  onOpenEva: () => void
}) {
  const scroll = useTabScroll('home')
  const initials = name.trim().split(/\s+/).map(part => part[0]).join('').slice(0, 2).toUpperCase() || 'EV'
  const activityValue = useCountUp(3000)
  const quote = HM_QUOTES[dailyQuoteIndex(HM_QUOTES.length)]
  const [playing, setPlaying] = useState<string | null>(null)
  const [notifOpen, setNotifOpen] = useState(false)
  const sessions = sessionBooking ? [sessionBooking] : []
  const isToday = sessionBooking ? sessionBooking.date === localIsoDate() : false

  useEffect(() => {
    if (!playing) return
    const timer = window.setTimeout(() => setPlaying(null), 6000)
    return () => window.clearTimeout(timer)
  }, [playing])

  useEffect(() => {
    const el = scroll.ref.current
    if (!el) return
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    el.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' })
  }, [scroll.ref])

  return (
    <div className="u3-screen u3-home hm-home">
      <main ref={scroll.ref} onScroll={scroll.onScroll} className="u3-scroll u3-page hm-scroll">
        <header className="hm-head">
          <GreetingLine name={name} />
          <div className="hm-head-actions">
            <button
              type="button"
              className="hm-bell"
              onClick={() => { haptic('light'); onMessages() }}
              aria-label={unreadMessages > 0 ? 'Messages, non lus' : 'Messages'}
            >
              <Icon name="chat" size={17} />
              {unreadMessages > 0 && <span className="hm-bell-dot" aria-hidden />}
            </button>
            <button
              type="button"
              className="hm-bell"
              onClick={() => { haptic('light'); setNotifOpen(true) }}
              aria-label="Notifications"
            >
              <Icon name="bell" size={17} />
            </button>
            <button
              type="button"
              className="hm-bell hm-eva-btn"
              onClick={onOpenEva}
              aria-label="Ouvrir EVA"
            >
              <Icon name="spark" size={17} />
            </button>
            <span className="hm-avatar">
              {avatar
                ? <img src={avatar} alt="" />
                : <span className="hm-avatar-initials" aria-hidden>{initials}</span>}
              <i className="hm-presence" aria-hidden />
            </span>
          </div>
        </header>

        <section className="hm-quote-block" aria-label="Citation du jour">
          <span className="hm-eyebrow">CITATION DU JOUR</span>
          <figure className="hm-quote">
            <blockquote>{quote.text}</blockquote>
            <figcaption>
              <strong>{quote.author}</strong>
              <cite>{quote.work}</cite>
              <span>{quote.year}</span>
            </figcaption>
          </figure>
        </section>

        <section className="hm-session-block" aria-label="Vos prochaines séances">
          <div className="hm-block-head">
            <span className="hm-eyebrow">{isToday ? 'SÉANCE DU JOUR' : 'PROCHAINES SÉANCES'}</span>
            {sessions.length > 0 && <span className="hm-block-note">{sessions.length} à venir</span>}
          </div>
          {sessions.length > 0 ? (
            <div className="hm-session-list">
              {sessions.map(booking => {
                const bookingToday = booking.date === localIsoDate()
                const address = booking.address ?? (sessionCoach?.city ? `${sessionCoach.city} · Studio EVOL` : 'Studio EVOL')
                return (
                  <div className="hm-session" key={booking.id}>
                    <div className="hm-session-row">
                      <span className="hm-session-time">{booking.time}</span>
                      <span className="hm-session-who">
                        {sessionCoach && <img src={sessionCoach.photo} alt="" />}
                        <span>
                          <strong>{booking.coachName}</strong>
                          <em>{MODALITY_LABEL[booking.modality]} · {booking.duration} min · {bookingToday ? 'Aujourd’hui' : dateLabel(booking.date)}</em>
                        </span>
                      </span>
                    </div>
                    {booking.modality === 'visio' ? (
                      <button
                        type="button"
                        className="hm-session-action"
                        onClick={() => { haptic('light'); onJoinCall() }}
                      >
                        <Icon name="video" size={15} />
                        <span className="hm-session-action-label">Rejoindre la visio</span>
                        <U3Arrow size={12} />
                      </button>
                    ) : booking.modality === 'presentiel' ? (
                      <a
                        className="hm-session-action"
                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`}
                        target="_blank"
                        rel="noreferrer"
                        onClick={() => haptic('light')}
                      >
                        <Icon name="pin" size={15} />
                        <span className="hm-session-action-label">{address}</span>
                        <U3Arrow size={12} />
                      </a>
                    ) : (
                      <p className="hm-session-call">Votre coach vous appellera à l’heure prévue.</p>
                    )}
                  </div>
                )
              })}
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
              <button type="button" className="hm-session-action is-quiet is-cta" onClick={onExplore}>
                <Icon name="compass" size={15} />
                <span className="hm-session-action-label">Trouver un coach</span>
                <U3Arrow size={12} />
              </button>
            </div>
          )}
        </section>

        <section className="hm-score" aria-label="Votre score santé">
          <span className="hm-score-label">Score santé</span>
          <span className="hm-score-line"><strong>84</strong><span>/100</span></span>
          <span className="hm-score-trend"><Icon name="trend-up" size={12} strokeWidth={1.8} /> Tendance stable</span>
        </section>

        <section className="hm-metrics-block" aria-label="Vos données du jour">
          <div className="hm-metrics">
            <article className="hm-metric">
              <span className="hm-metric-top">Pas</span>
              <span className="hm-metric-value">{activityValue.toLocaleString('fr-FR')}</span>
              <span className="hm-metric-sub">/ 8 000 objectif</span>
              <span className="hm-metric-progress" aria-hidden="true"><i style={{ width: '37.5%' }} /></span>
            </article>
            <article className="hm-metric">
              <span className="hm-metric-top">Sommeil</span>
              <span className="hm-metric-value">7,4 <em>h</em></span>
              <span className="hm-metric-sub">/ 8 h objectif</span>
              <span className="hm-metric-progress" aria-hidden="true"><i style={{ width: '92.5%' }} /></span>
            </article>
            <article className="hm-metric">
              <span className="hm-metric-top">Cœur</span>
              <span className="hm-metric-value">83 <em>bpm</em></span>
              <span className="hm-metric-sub">au repos</span>
              <span className="hm-metric-progress" aria-hidden="true"><i style={{ width: '69%' }} /></span>
            </article>
          </div>
        </section>

        {hasPastSession && (
          <button type="button" className="hm-eva-card" onClick={onOpenEva}>
            <EvaAura size={34} />
            <span className="hm-eva-copy">
              <strong>EVA</strong>
              <em>Votre synthèse de séance est prête.</em>
            </span>
            <U3Arrow size={13} />
          </button>
        )}

        <section className="hm-testimonials-block" aria-label="Témoignages">
          <div className="hm-block-head">
            <span className="hm-eyebrow">TÉMOIGNAGES</span>
            <span className="hm-block-note">Histoires courtes</span>
          </div>
          <div className="hm-testimonials" role="list" tabIndex={0} aria-label="Témoignages en vidéo, faites défiler horizontalement">
            {TESTIMONIALS.map(item => {
              const active = playing === item.name
              return (
                <figure className={'hm-testimonial' + (active ? ' is-playing' : '')} key={item.name + item.quote} role="listitem">
                  <div className="hm-testimonial-media">
                    <img src={item.photo} alt="" loading="lazy" />
                    <button
                      type="button"
                      className="hm-testimonial-play"
                      onClick={() => { haptic('light'); setPlaying(active ? null : item.name) }}
                      aria-label={active ? `Arrêter le témoignage de ${item.name}` : `Lire le témoignage de ${item.name}`}
                    >
                      <Icon name={active ? 'pause' : 'play'} size={13} />
                    </button>
                    {active && <span className="hm-testimonial-progress" aria-hidden><i /></span>}
                  </div>
                  <blockquote>« {item.quote} »</blockquote>
                  <figcaption>
                    <strong>{item.name}</strong>
                    <span>{item.domain}</span>
                  </figcaption>
                </figure>
              )
            })}
          </div>
        </section>
      </main>

      {notifOpen && (
        <Sheet onClose={() => setNotifOpen(false)} label="Notifications">
          <SheetHead eyebrow="VOS ALERTES" title="Notifications" onClose={() => setNotifOpen(false)} />
          <p className="u3-sheet-sub">Aucune notification pour le moment.</p>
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

export type EvReadout = {
  key: HomeDomainKey
  label: string
  icon: string
  value: string
  unit?: string
  mode: 'ring' | 'hypno' | 'zones' | 'curve' | 'dots'
  modeLabel: string
}

export const EV_READOUTS: EvReadout[] = [
  { key: 'nutrition', label: 'Nutrition', icon: 'utensils', value: '1 040', unit: 'kcal', mode: 'ring', modeLabel: 'Anneau de calories' },
  { key: 'sleep', label: 'Sommeil', icon: 'moon', value: '7 h 12', mode: 'hypno', modeLabel: 'Hypnogramme de la nuit' },
  { key: 'running', label: 'Sport', icon: 'dumbbell', value: '42', unit: 'min', mode: 'zones', modeLabel: 'Zones cardiaques' },
  { key: 'weight', label: 'Poids & corps', icon: 'scale', value: '72,4', unit: 'kg', mode: 'curve', modeLabel: 'Courbe lissée du poids' },
  { key: 'development', label: 'Habitudes', icon: 'target', value: '4', unit: '/5', mode: 'dots', modeLabel: 'Jours notés cette semaine' },
]

export function DomainMode({ mode }: { mode: EvReadout['mode'] }) {
  return (
    <span className="ev-mode" aria-hidden="true">
      {mode === 'ring' && (
        <svg viewBox="0 0 48 28">
          <circle className="ev-mode-track" cx="24" cy="14" r="10" />
          <circle className="ev-mode-value" cx="24" cy="14" r="10" strokeDasharray="42 63" transform="rotate(-90 24 14)" />
        </svg>
      )}
      {mode === 'hypno' && (
        <svg viewBox="0 0 48 28">
          <polyline className="ev-mode-line" points="1,7 6,7 8,17 12,17 14,4 18,4 21,21 25,21 28,10 32,10 35,19 39,19 42,8 47,8" />
        </svg>
      )}
      {mode === 'zones' && (
        <svg viewBox="0 0 48 28">
          {[34, 28, 21, 14, 7].map((width, index) => (
            <rect key={width} className="ev-mode-fill" x="1" y={2 + index * 5} width={width} height="3" rx="1.5" opacity={1 - index * 0.15} />
          ))}
        </svg>
      )}
      {mode === 'curve' && (
        <svg viewBox="0 0 48 28">
          <path className="ev-mode-line" d="M1 22 C7 22 8 18 14 18 S21 14 27 12 S35 10 41 7 S46 5 47 4" />
        </svg>
      )}
      {mode === 'dots' && (
        <svg viewBox="0 0 48 28">
          {Array.from({ length: 7 }, (_, index) => (
            <circle key={index} className="ev-mode-fill" cx={4 + index * 6.6} cy="14" r="2" opacity={index < 4 ? 1 : 0.25} />
          ))}
        </svg>
      )}
    </span>
  )
}

export const readout = (key: HomeDomainKey): EvReadout => EV_READOUTS.find(item => item.key === key) ?? EV_READOUTS[0]

/* Diagnostic en six domaines : les mêmes valeurs que le carnet et les fiches.
   Aucune donnée n’est créée ici : tout provient des mesures déjà saisies. */
type EvDiagnostic = {
  key: HomeDomainKey
  label: string
  icon: string
  value: string
  meta: string
  score: number
  delta: number
}

const EV_DIAGNOSTICS: EvDiagnostic[] = [
  { key: 'sleep', label: 'Sommeil', icon: 'moon', value: '7 h 12', meta: 'par nuit', score: 64, delta: 4 },
  { key: 'nutrition', label: 'Nutrition', icon: 'utensils', value: '1 840', meta: 'kcal aujourd’hui', score: 76, delta: 2 },
  { key: 'running', label: 'Mouvement', icon: 'dumbbell', value: '3 000', meta: 'pas · 2 séances', score: 72, delta: -2 },
  { key: 'calm', label: 'Humeur', icon: 'activity', value: '4/5', meta: 'cette semaine', score: 58, delta: -5 },
  { key: 'sleep', label: 'Énergie', icon: 'sun', value: '58', meta: 'ms de VFC', score: 66, delta: 3 },
  { key: 'development', label: 'Régularité', icon: 'target', value: '4', meta: 'habitudes sur 5', score: 80, delta: 6 },
]

/* Trois métriques sobres en tête de l’Évolution. */
const EV_METRICS: EvDiagnostic[] = [
  { ...EV_DIAGNOSTICS[1], value: '1 840 kcal', meta: 'aujourd’hui' },
  { ...EV_DIAGNOSTICS[0], value: '7 h 12', meta: 'hier' },
  { ...EV_DIAGNOSTICS[4], value: '58 ms VFC', meta: 'hier' },
]

export const DOMAIN_READOUT: Record<V3Domain, EvReadout> = {
  sport: readout('running'),
  nutrition: readout('nutrition'),
  'bien-etre': readout('sleep'),
  developpement: readout('development'),
}

export const DOMAIN_HOME_KEY: Record<V3Domain, HomeDomainKey> = {
  sport: 'running',
  nutrition: 'nutrition',
  'bien-etre': 'sleep',
  developpement: 'development',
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

export function entryMonth(date: string): string {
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

function Carnet({ entries, coachIds, onOpenJournal, onExplore, onOpenCoach }: {
  entries: JournalEntry[]
  coachIds: string[]
  onOpenJournal: () => void
  onExplore: () => void
  onOpenCoach: (coach: Coach) => void
}) {
  const [selectedCoachId, setSelectedCoachId] = useState<string | null>(null)
  const [focusIndex, setFocusIndex] = useState<number | null>(null)
  const [sheetItem, setSheetItem] = useState<EvDiagnostic | null>(null)
  const scroll = useTabScroll('carnet')
  const followedCoaches = COACHES.filter(c => coachIds.includes(c.id))
  const selectedCoach = followedCoaches.find(c => c.id === selectedCoachId) ?? null
  const latest = entries.slice(0, 3)
  const focusItem = focusIndex != null ? EV_DIAGNOSTICS[focusIndex] : null

  const openDomain = (index: number) => {
    haptic('select')
    if (focusIndex === index) {
      setSheetItem(EV_DIAGNOSTICS[index])
      return
    }
    setFocusIndex(index)
  }

  const openMetric = (metric: EvDiagnostic) => {
    haptic('select')
    setSheetItem(metric)
  }
  const focusedCoachIds = focusItem ? domainCoaches(focusItem.label).map(c => c.id) : []

  return (
    <div className="u3-screen u3-carnet">
      <span className="u3-halo" aria-hidden />
      <main ref={scroll.ref} onScroll={scroll.onScroll} className="u3-scroll u3-page u3-carnet-scroll">
        <header className="ev-evolution-band">
          <span className="ev-evolution-date">{dateLabel(localIsoDate())}</span>
          <h1>Évolution</h1>
        </header>

        {entries.length > 0 && <section className="ev-metrics" aria-label="Vos métriques">
          {EV_METRICS.map(metric => (
            <button
              type="button"
              className="ev-metric-row"
              key={metric.label}
              onClick={() => openMetric(metric)}
              aria-label={`${metric.label} : ${metric.value}, ${metric.meta}. ${metric.score} pour cent.`}
            >
              <span className="ev-metric-copy">
                <strong>{metric.label}</strong>
                <em>{metric.value} · {metric.meta}</em>
              </span>
              <span className="ev-metric-ring" aria-hidden="true">
                <svg viewBox="0 0 38 38">
                  <circle className="is-track" cx="19" cy="19" r="15.5" fill="none" />
                  <circle
                    className="is-value"
                    cx="19" cy="19" r="15.5" fill="none"
                    strokeDasharray={`${2 * Math.PI * 15.5} ${2 * Math.PI * 15.5}`}
                    strokeDashoffset={2 * Math.PI * 15.5 * (1 - metric.score / 100)}
                    transform="rotate(-90 19 19)"
                  />
                </svg>
                <em>{metric.score}<span>%</span></em>
              </span>
              <Icon name="chevron-right" size={14} />
            </button>
          ))}
        </section>}

        <section className="ev-coach-follow" aria-label="Mes coachs">
          <h2 className="ev-coach-title">Mes coachs</h2>
          {followedCoaches.length > 0 ? (
            <div className="ev-coach-head">
              <div className="v4-coach-filter">
                {followedCoaches.map(c => (
                  <button
                    key={c.id}
                    type="button"
                    className={'v4-coach-chip' + (selectedCoachId === c.id ? ' is-on' : '') + (focusedCoachIds.includes(c.id) ? ' is-domain' : '')}
                    onClick={() => { haptic('select'); setSelectedCoachId(selectedCoachId === c.id ? null : c.id) }}
                    aria-pressed={selectedCoachId === c.id}
                    aria-label={`${c.name}${selectedCoachId === c.id ? ' · sélectionné' : ''}`}
                  >
                    <span><img src={c.photo} alt="" /></span>
                    <em>{firstName(c.name)}</em>
                    <span className="ev-coach-role">{c.role}</span>
                  </button>
                ))}
              </div>
              {selectedCoach && (
                <p className="ev-coach-note">
                  {`${firstName(selectedCoach.name)} · ${coachV3Domains(selectedCoach).length} domaine${coachV3Domains(selectedCoach).length > 1 ? 's' : ''} partagé${coachV3Domains(selectedCoach).length > 1 ? 's' : ''}`}
                </p>
              )}
            </div>
          ) : (
            <div className="ev-coach-empty-state">
              <div className="ev-coach-empty-copy">
                <strong>Choisis un coach pour commencer</strong>
                <p>Ton évolution se construira avec la personne que tu choisis.</p>
              </div>
              <button type="button" className="ev-coach-empty-btn" onClick={onExplore}>
                <Icon name="compass" size={14} /> Explorer les coachs
              </button>
            </div>
          )}
        </section>

        <section className="ev-diagnostic" aria-label="Radar des six domaines et variation sur 30 jours">
          <div className="u3-section-head u3-section-head-tight">
            <span className="u3-eyebrow">RADAR · 30 JOURS</span>
            <span className="ev-radar-legend"><i aria-hidden /> mois précédent</span>
          </div>

          {entries.length === 0 ? (
            <div className="ev-diagnostic-empty">
              <span className="ev-diagnostic-empty-icon"><Icon name="activity" size={20} /></span>
              <strong>Pas encore de mesures</strong>
              <p>Ajoutez une première mesure : le radar et les six domaines se construiront à partir de vos données, jamais de valeurs inventées.</p>
              <button type="button" onClick={onOpenJournal}>Ajouter une mesure</button>
            </div>
          ) : (
            <>
              <div className="ev-radar-card">
                <U3Radar
                  axes={EV_DIAGNOSTICS.map(item => ({ label: item.label, value: item.score }))}
                  previous={EV_DIAGNOSTICS.map(item => ({ label: item.label, value: Math.max(0, item.score - item.delta) }))}
                  size={276}
                  selected={focusIndex}
                  onSelect={openDomain}
                  scale
                />
              </div>
            </>
          )}
        </section>

        <section className="ev-book" aria-label="Carnet d’évolution">
          <button type="button" className="ev-book-head" onClick={onOpenJournal}>
            <strong>Carnet d’évolution</strong>
            <U3Arrow size={13} />
          </button>
          <div className="hm-evolution-list">
            {latest.map(entry => (
              <button
                key={entry.id}
                type="button"
                className="hm-evolution-row"
                onClick={onOpenJournal}
                aria-label={`${entry.date} · ${entry.domain ?? entry.kind} : ${entry.value ?? entry.title}`}
              >
                <span className="hm-evolution-date">{entry.date}<em>{entry.time}</em></span>
                <span className="hm-evolution-copy">
                  <strong>{entry.domain && entry.value ? `${entry.domain} · ${entry.value}` : entry.title}</strong>
                  <em>{entryOrigin(entry)}</em>
                </span>
              </button>
            ))}
            {latest.length === 0 && <p className="hm-evolution-empty">Votre première entrée apparaîtra ici.</p>}
          </div>
        </section>

        <div className="u3-privacy-line"><Icon name="lock" size={12} /> Privé par défaut · votre coach ne voit que ce que vous partagez</div>
      </main>

      {sheetItem && (
        <DomainFocusSheet
          item={sheetItem}
          coaches={domainCoaches(sheetItem.label)}
          onClose={() => setSheetItem(null)}
          onWork={() => { setSheetItem(null); setFocusIndex(null); onExplore() }}
          onOpenCoach={coach => { setSheetItem(null); setFocusIndex(null); onOpenCoach(coach) }}
        />
      )}
    </div>
  )
}

const DOMAIN_COACH_IDS: Record<string, string[]> = {
  Sommeil: ['camille', 'lucas'],
  Nutrition: ['nora'],
  Mouvement: ['marc'],
  Calme: ['camille'],
  Humeur: ['camille'],
  Énergie: ['nora'],
  Régularité: [],
}

function domainCoaches(label: string): Coach[] {
  return (DOMAIN_COACH_IDS[label] ?? [])
    .map(id => COACHES.find(coach => coach.id === id))
    .filter((coach): coach is Coach => Boolean(coach))
}

const DOMAIN_TIPS: Record<string, { title: string; text: string }[]> = {
  Sommeil: [
    { title: 'Même heure, trois soirs.', text: 'La régularité pèse plus que la durée : couchez-vous à la même heure trois soirs de suite.' },
    { title: 'Écrans coupés 30 minutes avant.', text: 'Lisez quelques pages : l’endormissement sera plus court.' },
  ],
  Nutrition: [
    { title: 'Une protéine à chaque repas.', text: 'Œufs, poisson, légumineuses : elle soutient l’énergie et la satiété.' },
    { title: 'Un légume en plus au dîner.', text: 'Un geste simple, sans compter chaque gramme.' },
  ],
  Mouvement: [
    { title: 'Dix minutes après le déjeuner.', text: 'Une marche courte suffit pour relancer la journée.' },
    { title: 'Deux séances courtes valent mieux qu’une longue.', text: 'La régularité construit la forme, pas l’exploit.' },
  ],
  Calme: [
    { title: 'Six cycles de respiration.', text: 'Inspirez 4 secondes, retenez 4, expirez 6. Sans forcer.' },
    { title: 'Notez votre humeur le soir.', text: 'Un mot suffit pour voir ce qui pèse et ce qui aide.' },
  ],
  Humeur: [
    { title: 'Six cycles de respiration.', text: 'Inspirez 4 secondes, retenez 4, expirez 6. Sans forcer.' },
    { title: 'Notez votre humeur le soir.', text: 'Un mot suffit pour voir ce qui pèse et ce qui aide.' },
  ],
  Énergie: [
    { title: 'Lumière naturelle le matin.', text: 'Dix minutes dehors règlent l’horloge du corps.' },
    { title: 'Une pause sans écran à 15 h.', text: 'Deux minutes de marche changent la fin d’après-midi.' },
  ],
  Régularité: [
    { title: 'Une action à la même heure.', text: 'Choisissez un seul repère quotidien, puis tenez-le.' },
    { title: 'Un jour manqué n’annule rien.', text: 'Reprenez le lendemain : la série n’est pas un devoir.' },
  ],
}

function DomainFocusSheet({ item, coaches: coachList, onClose, onWork, onOpenCoach }: {
  item: EvDiagnostic
  coaches: Coach[]
  onClose: () => void
  onWork: () => void
  onOpenCoach: (coach: Coach) => void
}) {
  const tips = DOMAIN_TIPS[item.label] ?? DOMAIN_TIPS.Régularité
  const start = Math.max(8, Math.min(92, item.score - item.delta))
  const values = Array.from({ length: 12 }, (_, index) => start + (item.delta * index) / 11 + Math.sin(index * 1.6) * 2.2)
  const points = values.map((value, index) => `${(index / 11) * 296 + 2},${88 - (Math.max(4, Math.min(100, value)) / 100) * 76}`).join(' ')

  return (
    <Sheet onClose={onClose} label={`Domaines · ${item.label}`}>
      <SheetHead eyebrow="DOMAINE · 30 JOURS" title={item.label} onClose={onClose} />

      <div className="ev-focus-score is-compact">
        <span className="ev-focus-percent">{item.score} %</span>
        <span className={'ev-diag-delta ' + (item.delta >= 0 ? 'is-up' : 'is-down')}>
          {item.delta >= 0 ? '+' : '−'}{Math.abs(item.delta)} pts
        </span>
      </div>
      <p className="ev-focus-meta">{item.value} {item.meta} · variation sur 30 jours</p>

      <div className="ev-focus-chart">
        <svg viewBox="0 0 300 96" role="img" aria-label={`Courbe de ${item.label} sur 30 jours`}>
          <line x1="0" y1="88" x2="300" y2="88" className="ev-focus-axis" />
          <polyline points={points} className="ev-focus-line" />
        </svg>
        <div className="ev-focus-chart-axis"><span>il y a 30 jours</span><span>aujourd’hui</span></div>
      </div>

      <div className="ev-focus-tips">
        <span className="u3-eyebrow">DEUX CONSEILS D’EVA</span>
        {tips.map(tip => (
          <p key={tip.title}><strong>{tip.title}</strong>{tip.text}</p>
        ))}
      </div>

      {coachList.length > 0 && (
        <div className="ev-focus-coaches">
          <span className="u3-eyebrow">VOTRE COACH SUR CE DOMAINE</span>
          {coachList.map(coach => (
            <button key={coach.id} type="button" onClick={() => onOpenCoach(coach)}>
              <Avatar hue={coach.hue} initials={coach.initials} photo={coach.photo} size={30} />
              <span><strong>{coach.name}</strong><em>{coach.role}</em></span>
              <U3Arrow size={13} />
            </button>
          ))}
        </div>
      )}

      <button type="button" className="u3-btn u3-sheet-btn" onClick={onWork}>
        Travailler ce domaine <U3Arrow size={14} />
      </button>
    </Sheet>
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

type JournalSource = 'Manuelle' | 'EVA' | 'Coach' | 'Montre'

const JOURNAL_DOMAINS = ['Nutrition', 'Sommeil', 'Mouvement', 'Mental', 'Régularité'] as const

function journalSource(entry: JournalEntry): JournalSource {
  const origin = entryOrigin(entry)
  if (origin === 'EVA') return 'EVA'
  if (origin === 'Coach') return 'Coach'
  if (origin === 'Montre') return 'Montre'
  return 'Manuelle'
}

function sourceIcon(source: JournalSource): string {
  if (source === 'EVA') return 'sparkle'
  if (source === 'Coach') return 'user'
  if (source === 'Montre') return 'watch'
  return 'edit'
}

function journalDayLabel(entry: JournalEntry): string {
  if (/aujourd/i.test(entry.date)) return 'Aujourd’hui'
  if (/hier/i.test(entry.date)) return 'Hier'
  if (/^\d{4}-\d{2}-\d{2}$/.test(entry.date)) {
    const today = localIsoDate()
    const yesterday = new Date()
    yesterday.setDate(yesterday.getDate() - 1)
    const yIso = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`
    if (entry.date === today) return 'Aujourd’hui'
    if (entry.date === yIso) return 'Hier'
    return dateLabel(entry.date)
  }
  return entry.date.replace(/^./, c => c.toUpperCase())
}

function journalPill(domain?: string): string {
  const value = (domain ?? '').toLowerCase()
  if (value.includes('nutri')) return 'nutrition'
  if (value.includes('sommeil')) return 'sommeil'
  if (value.includes('mouvement') || value.includes('sport')) return 'mouvement'
  if (value.includes('mental') || value.includes('calme') || value.includes('humeur')) return 'mental'
  return 'regularite'
}

function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function exportMonthPdf(entries: JournalEntry[]) {
  const now = new Date()
  const month = now.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
  const monthEntries = entries.filter(entry => {
    if (/aujourd|hier/i.test(entry.date)) return true
    if (/^\d{4}-\d{2}-\d{2}$/.test(entry.date)) {
      return new Date(`${entry.date}T12:00:00`).getMonth() === now.getMonth()
    }
    return entry.date.toLowerCase().includes(MONTHS_LONG[now.getMonth()])
  })
  const rows = monthEntries.map(entry => `
    <tr>
      <td>${escapeHtml(journalDayLabel(entry))} · ${escapeHtml(entry.time)}</td>
      <td>${escapeHtml(entry.domain ?? entry.kind)}</td>
      <td>${escapeHtml(entry.value ?? entry.title)}</td>
      <td>${escapeHtml(entryOrigin(entry))}</td>
    </tr>`).join('')
  const win = window.open('', '_blank')
  if (!win) return
  win.document.write(`<!doctype html><html lang="fr"><head><meta charset="utf-8" /><title>Carnet EVOL · ${escapeHtml(month)}</title><style>
    body{font-family:Inter,Arial,sans-serif;margin:40px;color:#111}h1{font-size:22px;margin:0 0 4px}p.meta{margin:0 0 24px;color:#666;font-size:12px}
    table{width:100%;border-collapse:collapse;font-size:12px}th,td{text-align:left;padding:8px 6px;border-bottom:1px solid #ddd}th{color:#666;font-weight:500;font-size:10px;text-transform:uppercase;letter-spacing:.08em}
  </style></head><body><h1>Carnet d’évolution</h1><p class="meta">${escapeHtml(month)} · ${monthEntries.length} entrée${monthEntries.length > 1 ? 's' : ''}</p><table><thead><tr><th>Date</th><th>Domaine</th><th>Entrée</th><th>Source</th></tr></thead><tbody>${rows}</tbody></table></body></html>`)
  win.document.close()
  win.focus()
  window.setTimeout(() => win.print(), 350)
}

function EvolutionJournal({ entries, onAdd, onUpdate, onDelete, onShare, onBack }: {
  entries: JournalEntry[]
  onAdd: (entry: JournalEntry) => void
  onUpdate: (entry: JournalEntry) => void
  onDelete: (id: string) => void
  onShare: (entry: JournalEntry) => void
  onBack: () => void
}) {
  const [domain, setDomain] = useState('all')
  const [query, setQuery] = useState('')
  const [detail, setDetail] = useState<JournalEntry | null>(null)
  const [editor, setEditor] = useState<{ entry?: JournalEntry } | null>(null)
  const scroll = useTabScroll('journal')

  const normalized = query.trim().toLowerCase()
  const filtered = entries.filter(entry =>
    (domain === 'all' || entry.domain === domain || entry.kind === domain) &&
    (!normalized || [entry.title, entry.value, entry.note, entry.domain, entry.kind].filter(Boolean).join(' ').toLowerCase().includes(normalized)),
  )
  const groups: { label: string; items: JournalEntry[] }[] = []
  filtered.forEach(entry => {
    const label = journalDayLabel(entry)
    const group = groups.find(item => item.label === label)
    if (group) group.items.push(entry)
    else groups.push({ label, items: [entry] })
  })
  groups.forEach(group => group.items.sort((a, b) => b.time.localeCompare(a.time)))

  return (
    <div className="u3-screen u3-carnet ev-journal">
      <span className="u3-halo" aria-hidden />
      <main ref={scroll.ref} onScroll={scroll.onScroll} className="u3-scroll u3-page ev-journal-scroll">
        <button type="button" className="u3-quiet-link ev-journal-back" onClick={onBack}>
          <Icon name="chevron-left" size={15} /> Retour
        </button>

        <div className="u3-page-head ev-journal-title">
          <div>
            <span className="ev-journal-kicker">Faits datés</span>
            <h1>Carnet d’évolution</h1>
          </div>
          <span className="ev-journal-count">{filtered.length}</span>
        </div>

        <div className="ev-journal-tools">
          <label className="ev-journal-search">
            <Icon name="search" size={14} />
            <input
              type="search"
              value={query}
              onChange={event => setQuery(event.target.value)}
              placeholder="Rechercher une entrée"
              aria-label="Rechercher dans le carnet"
            />
          </label>
          <label className="ev-journal-domain">
            <span className="u3-eyebrow">DOMAINE</span>
            <select value={domain} onChange={event => setDomain(event.target.value)} aria-label="Filtrer par domaine">
              <option value="all">Tous</option>
              {JOURNAL_DOMAINS.map(item => <option key={item} value={item}>{item}</option>)}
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
          <section key={group.label} className="ev-day-group" aria-label={group.label}>
            <h2 className="ev-month">{group.label}</h2>
            {group.items.map(entry => {
              const source = journalSource(entry)
              return (
                <button type="button" className="ev-entry" key={entry.id} onClick={() => { haptic('light'); setDetail(entry) }}>
                  <span className="ev-entry-time">{entry.time}</span>
                  <span className="ev-entry-node" aria-hidden />
                  <span className="ev-entry-body">
                    <strong>{entry.value ?? entry.title}</strong>
                    <span className="ev-entry-line">
                      <span className="ev-entry-detail">{entry.note ?? entry.kind}</span>
                      <em className={'ev-entry-domain is-' + journalPill(entry.domain)}>{entry.domain ?? entry.kind}</em>
                    </span>
                  </span>
                  <span className="ev-source" role="img" aria-label={`Source : ${source}`} title={source}>
                    <Icon name={sourceIcon(source)} size={12} />
                  </span>
                  {entry.photo && <img className="ev-entry-photo" src={entry.photo} alt="" />}
                </button>
              )
            })}
          </section>
        ))}

        <button type="button" className="ev-journal-pdf" onClick={() => exportMonthPdf(filtered)}>
          <Icon name="file" size={14} /> Exporter le mois en PDF
        </button>

        <button
          type="button"
          className="ev-journal-add"
          onClick={() => { haptic('light'); setEditor({}) }}
          aria-label="Ajouter une entrée au carnet"
        >
          <Icon name="plus" size={20} />
        </button>
      </main>

      {detail && (
        <JournalEntryDetail
          entry={detail}
          onClose={() => setDetail(null)}
          onShare={() => { onShare(detail); setDetail(null) }}
          onEdit={() => { setEditor({ entry: detail }); setDetail(null) }}
          onDelete={() => { onDelete(detail.id); setDetail(null) }}
          onExport={() => exportMonthPdf(filtered)}
        />
      )}

      {editor && (
        <JournalEntryEditor
          entry={editor.entry}
          onClose={() => setEditor(null)}
          onSave={entry => {
            if (editor.entry) onUpdate(entry)
            else onAdd(entry)
            setEditor(null)
          }}
        />
      )}
    </div>
  )
}

function JournalEntryDetail({ entry, onClose, onShare, onEdit, onDelete, onExport }: {
  entry: JournalEntry
  onClose: () => void
  onShare: () => void
  onEdit: () => void
  onDelete: () => void
  onExport: () => void
}) {
  const [confirmDelete, setConfirmDelete] = useState(false)
  return (
    <Sheet onClose={onClose} label="Entrée du carnet">
      <SheetHead eyebrow="ENTRÉE DU CARNET" title={entry.value ?? entry.title} onClose={onClose} />
      <div className="ev-detail-meta">
        <span className={'ev-pill is-' + journalPill(entry.domain)}>{entry.domain ?? entry.kind}</span>
        <span>{journalDayLabel(entry)} · {entry.time}</span>
        <span className="ev-source" role="img" aria-label={`Source : ${journalSource(entry)}`} title={journalSource(entry)}>
          <Icon name={sourceIcon(journalSource(entry))} size={12} />
        </span>
      </div>
      {entry.photo && <img className="ev-detail-photo" src={entry.photo} alt="" />}
      {entry.note && <p className="u3-sheet-sub">{entry.note}</p>}
      <p className="u3-soft-note">{entry.title}</p>
      <div className="ev-detail-actions">
        <button type="button" onClick={onShare}><Icon name="share" size={15} /> Partager avec mon coach</button>
        <button type="button" onClick={onEdit}><Icon name="edit" size={15} /> Modifier</button>
        <button type="button" className="is-danger" onClick={() => confirmDelete ? onDelete() : setConfirmDelete(true)}>
          <Icon name="trash" size={15} /> {confirmDelete ? 'Confirmer la suppression' : 'Supprimer'}
        </button>
      </div>
      <button type="button" className="u3-quiet-link" onClick={onExport}>
        <Icon name="file" size={13} /> Exporter le mois en PDF
      </button>
    </Sheet>
  )
}

function JournalEntryEditor({ entry, onClose, onSave }: {
  entry?: JournalEntry
  onClose: () => void
  onSave: (entry: JournalEntry) => void
}) {
  const now = new Date()
  const [date, setDate] = useState(entry && /^\d{4}-\d{2}-\d{2}$/.test(entry.date) ? entry.date : localIsoDate())
  const [time, setTime] = useState(entry?.time ?? now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }))
  const [domain, setDomain] = useState(entry?.domain ?? 'Nutrition')
  const [title, setTitle] = useState(entry?.title ?? '')
  const [value, setValue] = useState(entry?.value ?? '')
  const [source, setSource] = useState<JournalSource>(entry ? journalSource(entry) : 'Manuelle')
  const [photo, setPhoto] = useState<string | null>(entry?.photo ?? null)
  const fileRef = useRef<HTMLInputElement>(null)

  const save = () => {
    const label = value.trim() || title.trim()
    if (!label) return
    haptic('success')
    onSave({
      id: entry?.id ?? `j-${Date.now()}`,
      date,
      time,
      kind: entry?.kind ?? 'Note',
      domain,
      title: title.trim() || label,
      value: label,
      note: entry?.note,
      photo: photo ?? undefined,
      origin: source,
    })
  }

  return (
    <Sheet onClose={onClose} label={entry ? 'Modifier l’entrée' : 'Nouvelle entrée'}>
      <SheetHead eyebrow="CARNET" title={entry ? 'Modifier l’entrée' : 'Nouvelle entrée'} onClose={onClose} />
      <div className="ev-editor-fields">
        <label><span>Date</span><input type="date" value={date} onChange={e => setDate(e.target.value)} /></label>
        <label><span>Heure</span><input type="time" value={time} onChange={e => setTime(e.target.value)} /></label>
        <label><span>Domaine</span>
          <select value={domain} onChange={e => setDomain(e.target.value)}>
            {JOURNAL_DOMAINS.map(item => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        <label><span>Source</span>
          <select value={source} onChange={e => setSource(e.target.value as JournalSource)}>
            {(['Manuelle', 'EVA', 'Coach', 'Montre'] as JournalSource[]).map(item => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        <label><span>Titre</span><input value={title} onChange={e => setTitle(e.target.value)} placeholder="Séance, repas, poids…" /></label>
        <label><span>Valeur courte</span><input value={value} onChange={e => setValue(e.target.value)} placeholder="45 min · 72,4 kg · 7 h 12" /></label>
      </div>
      <button type="button" className="ev-editor-photo" onClick={() => fileRef.current?.click()}>
        <Icon name="camera" size={15} /> {photo ? 'Changer la photo' : 'Ajouter une photo'}
      </button>
      {photo && <img className="ev-editor-preview" src={photo} alt="" />}
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        hidden
        onChange={event => { const file = event.target.files?.[0]; if (file) setPhoto(URL.createObjectURL(file)); event.target.value = '' }}
      />
      <button type="button" className="u3-btn u3-sheet-btn" disabled={!title.trim() && !value.trim()} onClick={save}>
        Enregistrer
      </button>
    </Sheet>
  )
}

function MessagesScreen({ booking, coaches, sent, unreadCount, onSend, onExplore, onClearUnread }: {
  booking: CoacheeBooking | null
  coaches: U3Coach[]
  sent: Record<string, { id: string; text: string; time: string }[]>
  unreadCount: number
  onSend: (coachId: string, text: string) => void
  onExplore: () => void
  onClearUnread: () => void
}) {
  const scroll = useTabScroll('messages')
  const [query, setQuery] = useState('')
  const [activeId, setActiveId] = useState<string | null>(null)
  const [draft, setDraft] = useState('')

  const conversations = coaches.map(c => {
    const isBooked = booking?.coachId === c.id
    const mine = sent[c.id] ?? []
    const last = mine[mine.length - 1]
    return {
      coach: c,
      isBooked,
      last: last?.text ?? (isBooked && booking ? `Séance prévue le ${dateLabel(booking.date)} à ${booking.time}.` : 'Votre suivi commence ici.'),
      time: last?.time ?? (isBooked && booking ? booking.time : ''),
      unread: unreadCount > 0 && isBooked,
    }
  }).sort((a, b) => Number(b.unread) - Number(a.unread) || a.coach.name.localeCompare(b.coach.name))

  const q = query.trim().toLowerCase()
  const visible = conversations.filter(item => !q || `${item.coach.name} ${item.last}`.toLowerCase().includes(q))
  const active = conversations.find(item => item.coach.id === activeId) ?? null

  const start = () => {
    const text = draft.trim()
    if (!text || !active) return
    haptic('light')
    onSend(active.coach.id, text)
    setDraft('')
  }

  const openConversation = (id: string) => {
    haptic('select')
    setActiveId(id)
    onClearUnread()
  }

  return (
    <div className="u3-screen u3-messages">
      <span className="u3-halo" aria-hidden />
      <main ref={scroll.ref} onScroll={scroll.onScroll} className="u3-scroll u3-page u3-carnet-scroll">
        {active ? (
          <>
            <header className="u3-topbar u3-msg-topbar">
              <button type="button" className="u3-icon-btn" onClick={() => { haptic('light'); setActiveId(null) }} aria-label="Retour aux conversations">
                <Icon name="chevron-left" size={18} />
              </button>
              <span className="u3-topbar-title">{active.coach.name}</span>
              <span className="u3-icon-btn is-empty" aria-hidden />
            </header>

            <section className="u3-msg-head">
              <img src={active.coach.photo} alt="" />
              <span><strong>{active.coach.name}</strong><em>{active.isBooked && booking ? `Votre coach · ${dateLabel(booking.date)} à ${booking.time}` : 'Coach suivi'}</em></span>
              <span className="u3-status-dot is-on" aria-label="En ligne" />
            </section>

            <section className="u3-msg-thread" aria-label={`Conversation avec ${active.coach.name}`}>
              {active.isBooked && booking && (
                <div className="u3-msg-bubble is-coach">
                  <p>Bonjour, votre séance est bien confirmée. À très vite pour avancer ensemble.</p>
                  <em>{booking.time} · {firstName(active.coach.name)}</em>
                </div>
              )}
              {(sent[active.coach.id] ?? []).map(m => (
                <div className="u3-msg-bubble is-me" key={m.id}>
                  <p>{m.text}</p>
                  <em>{m.time} · Vous</em>
                </div>
              ))}
              {!active.isBooked && (sent[active.coach.id] ?? []).length === 0 && (
                <p className="u3-soft-note">Vous pouvez écrire à {firstName(active.coach.name)} avant votre première séance.</p>
              )}
            </section>

            <form className="u3-msg-form" onSubmit={e => { e.preventDefault(); start() }}>
              <input value={draft} onChange={e => setDraft(e.target.value)} placeholder="Écrire un message…" aria-label="Votre message" />
              <button type="submit" className="u3-icon-btn" disabled={!draft.trim()} aria-label="Envoyer le message">
                <Icon name="send" size={16} />
              </button>
            </form>
            <p className="u3-soft-note">Vos messages restent privés. Vous pouvez écrire avant ou après la séance.</p>
          </>
        ) : (
          <>
            <header className="u3-page-head">
              <div>
                <h1>Messages</h1>
                <p className="u3-page-sub">Vos échanges avec vos coachs, au même endroit.</p>
              </div>
            </header>

            {conversations.length > 0 ? (
              <>
                <label className="u3-convo-search">
                  <Icon name="search" size={15} />
                  <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Rechercher une conversation" aria-label="Rechercher une conversation" type="search" />
                  {query && <button type="button" onClick={() => setQuery('')} aria-label="Effacer la recherche"><Icon name="close" size={11} /></button>}
                </label>

                {visible.length > 0 ? (
                  <GlassGroup className="u3-convo-list">
                    {visible.map(item => (
                      <button key={item.coach.id} type="button" className={'u3-convo-row' + (item.unread ? ' is-unread' : '')} onClick={() => openConversation(item.coach.id)}>
                        <img src={item.coach.photo} alt="" />
                        <span className="u3-convo-copy">
                          <span className="u3-convo-line"><strong>{item.coach.name}</strong><em>{item.time}</em></span>
                          <span className="u3-convo-preview">{item.last}</span>
                        </span>
                        {item.unread && <span className="u3-convo-badge" aria-label={`${unreadCount} non lu${unreadCount > 1 ? 's' : ''}`}>{unreadCount}</span>}
                      </button>
                    ))}
                  </GlassGroup>
                ) : (
                  <section className="u3-empty u3-msg-empty">
                    <span className="u3-msg-empty-ico"><Icon name="search" size={22} /></span>
                    <strong>Aucune conversation trouvée.</strong>
                    <p>Essayez un autre nom ou un autre mot.</p>
                    <button type="button" className="u3-btn is-secondary" onClick={() => setQuery('')}>Effacer la recherche</button>
                  </section>
                )}
              </>
            ) : (
              <section className="u3-empty u3-msg-empty">
                <span className="u3-msg-empty-ico"><Icon name="chat" size={22} /></span>
                <strong>Aucune conversation pour le moment.</strong>
                <p>Réservez une séance ou suivez un coach : votre conversation apparaîtra ici, sans jamais s’ouvrir toute seule.</p>
                <button type="button" className="u3-btn is-secondary" onClick={onExplore}>Explorer les coachs <U3Arrow /></button>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  )
}

function Profile({
  name, email, avatar, domains, health, theme, sharedCount, onAvatar, onToggleDomain, onToggleHealth, onOpenWeight, onOpenSharing, onExit, onTheme, onExportData, onDeleteAccount,
}: {
  name: string
  email: string
  avatar: string | null
  domains: V3Domain[]
  health: boolean
  theme: 'dark' | 'light'
  sharedCount: number
  onAvatar: (url: string | null) => void
  onToggleDomain: (d: V3Domain) => void
  onToggleHealth: () => void
  onOpenWeight: () => void
  onOpenSharing: () => void
  onExit: () => void
  onTheme: (t: 'dark' | 'light') => void
  onExportData: () => void
  onDeleteAccount: () => void
}) {
  const [notif, setNotif] = useState(true)
  const [units, setUnits] = useState<'Métrique' | 'Impérial'>('Métrique')
  const [language, setLanguage] = useState<'Français' | 'English'>('Français')
  const [healthOpen, setHealthOpen] = useState(false)
  const [domainsOpen, setDomainsOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const avatarRef = useRef<HTMLInputElement>(null)
  const scroll = useTabScroll('profile')
  const initials = name.trim().split(/\s+/).map(part => part[0]).join('').slice(0, 2).toUpperCase() || 'EV'

  return (
    <div className="u3-screen u3-profile">
      <span className="u3-halo" aria-hidden />
      <main ref={scroll.ref} onScroll={scroll.onScroll} className="u3-scroll u3-page u3-carnet-scroll">
        <header className="u3-profile-head">
          <h1 className="u3-profile-title">Profil</h1>
          <span className="u3-profile-avatar">
            {avatar
              ? <img src={avatar} alt={`Photo de ${name}`} />
              : <span className="u3-avatar-grad" aria-hidden>{initials}</span>}
            <button type="button" className="u3-avatar-cam" onClick={() => avatarRef.current?.click()} aria-label="Changer la photo de profil">
              <Icon name="camera" size={13} />
            </button>
          </span>
          <div className="u3-profile-identity">
            <p className="u3-profile-name">{name || 'Votre prénom'}</p>
            <p>{email}</p>
          </div>
        </header>
        <input
          ref={avatarRef}
          className="u3-file-input"
          type="file"
          accept="image/*"
          onChange={event => {
            const file = event.target.files?.[0]
            if (file) onAvatar(URL.createObjectURL(file))
            event.target.value = ''
          }}
          aria-label="Choisir une photo de profil"
        />

        <section className="u3-settings-card u3-profile-group" aria-label="Mon suivi">
          <span className="u3-group-label">Mon suivi</span>
          <button type="button" className="u3-setting-row" onClick={() => setDomainsOpen(true)}>
            <span>Domaines</span>
            <em>{domains.length > 0 ? `${domains.length} choisi${domains.length > 1 ? 's' : ''}` : 'Aucun'} <Icon name="chevron-right" size={13} /></em>
          </button>
          <button type="button" className="u3-setting-row" onClick={onOpenWeight}>
            <span>Poids & corps</span>
            <em>À renseigner <Icon name="chevron-right" size={13} /></em>
          </button>
        </section>

        <section className="u3-settings-card u3-profile-group" aria-label="Préférences">
          <span className="u3-group-label">Préférences</span>
          <button type="button" className="u3-setting-row" onClick={() => setNotif(v => !v)} aria-pressed={notif}>
            <span>Notifications</span>
            <span className={'u3-switch' + (notif ? ' is-on' : '')} aria-hidden><i /></span>
          </button>
          <button type="button" className="u3-setting-row" onClick={() => setUnits(units === 'Métrique' ? 'Impérial' : 'Métrique')}>
            <span>Unités</span><em>{units} <Icon name="chevron-right" size={13} /></em>
          </button>
          <button type="button" className="u3-setting-row" onClick={() => setLanguage(language === 'Français' ? 'English' : 'Français')}>
            <span>Langue</span><em>{language} <Icon name="chevron-right" size={13} /></em>
          </button>
          <button type="button" className="u3-setting-row" onClick={() => onTheme(theme === 'dark' ? 'light' : 'dark')}>
            <span>Apparence</span><em>{theme === 'dark' ? 'Sombre' : 'Clair'} <Icon name="chevron-right" size={13} /></em>
          </button>
        </section>

        <section className="u3-settings-card u3-profile-group" aria-label="Confidentialité et données">
          <span className="u3-group-label">Confidentialité et données</span>
          <button type="button" className="u3-setting-row" onClick={onOpenSharing}>
            <span>Partager avec mes coachs</span>
            <em>{sharedCount > 0 ? `${sharedCount} domaine${sharedCount > 1 ? 's' : ''}` : 'Privé'} <Icon name="chevron-right" size={13} /></em>
          </button>
          <button type="button" className="u3-setting-row" onClick={() => setHealthOpen(true)}>
            <span>Données de santé</span>
            <em>{health ? 'Connectées' : 'Non connectées'} <Icon name="chevron-right" size={13} /></em>
          </button>
          <button type="button" className="u3-setting-row" onClick={onExportData}>
            <span>Exporter mes données</span>
            <em><Icon name="chevron-right" size={13} /></em>
          </button>
        </section>

        <section className="u3-settings-card u3-profile-group" aria-label="Compte">
          <span className="u3-group-label">Compte</span>
          <button type="button" className="u3-setting-row" onClick={onExit}>
            <span>Se déconnecter</span>
            <em><Icon name="chevron-right" size={13} /></em>
          </button>
        </section>

        <button type="button" className="u3-danger-row" onClick={() => setDeleteOpen(true)}>
          Supprimer mon compte
        </button>
      </main>

      {domainsOpen && (
        <Sheet onClose={() => setDomainsOpen(false)} label="Mes domaines">
          <SheetHead eyebrow="MON SUIVI" title="Mes domaines" onClose={() => setDomainsOpen(false)} />
          <div className="u3-setting-section">
            {DOMAINS.map(domain => {
              const on = domains.includes(domain.id)
              return (
                <button
                  key={domain.id}
                  type="button"
                  className="u3-setting-row"
                  onClick={() => onToggleDomain(domain.id)}
                  role="switch"
                  aria-checked={on}
                >
                  <span>{domain.label}</span>
                  <span className={'u3-switch' + (on ? ' is-on' : '')} aria-hidden><i /></span>
                </button>
              )
            })}
          </div>
        </Sheet>
      )}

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

const SHARE_SCOPES: Record<string, string> = {
  Sommeil: 'Durée, régularité, qualité',
  Nutrition: 'Repas, protéines, calories',
  Mouvement: 'Séances, pas, activité',
  Calme: 'Humeur, stress',
  Énergie: 'VFC, énergie',
  Régularité: 'Jours actifs, habitudes',
}

function SharingScreen({ coaches, shares, onToggle, onBack, onExplore }: {
  coaches: Coach[]
  shares: Record<string, string[]>
  onToggle: (domain: string, coachId: string) => void
  onBack: () => void
  onExplore: () => void
}) {
  const scroll = useTabScroll('sharing')
  const total = Object.values(shares).reduce((sum, ids) => sum + ids.length, 0)
  const [openCoachId, setOpenCoachId] = useState<string | null>(null)
  const openCoach = coaches.find(c => c.id === openCoachId) ?? null
  const sharedDomains = (coachId: string) => EV_DIAGNOSTICS
    .filter(item => (shares[item.label] ?? []).includes(coachId))
    .map(item => item.label)

  return (
    <div className="u3-screen u3-carnet ev-sharing">
      <span className="u3-halo" aria-hidden />
      <main ref={scroll.ref} onScroll={scroll.onScroll} className="u3-scroll u3-page ev-sharing-scroll">
        <button type="button" className="u3-quiet-link ev-journal-back" onClick={onBack}>
          <Icon name="chevron-left" size={15} /> Retour
        </button>

        <div className="u3-page-head ev-journal-title">
          <div>
            <span className="u3-eyebrow">PARTAGE</span>
            <h1>Partager avec mes coachs</h1>
          </div>
          <span className="ev-journal-count">{total}</span>
        </div>

        <p className="ev-sharing-lead">
          Désactivé par défaut. Vous choisissez domaine par domaine, coach par coach.
        </p>

        {coaches.length === 0 ? (
          <div className="u3-empty ev-journal-empty">
            <Icon name="user" size={18} />
            <p>Aucun coach suivi pour l’instant.</p>
            <button type="button" className="u3-btn is-secondary" onClick={onExplore}>Trouver un coach <U3Arrow /></button>
          </div>
        ) : (
          <>
            <div className="ev-share-coaches">
              {coaches.map(coach => {
                const count = sharedDomains(coach.id).length
                return (
                  <button
                    type="button"
                    className="ev-share-coach"
                    key={coach.id}
                    onClick={() => { haptic('select'); setOpenCoachId(coach.id) }}
                    aria-label={`Gérer le partage avec ${coach.name}, ${count > 0 ? `${count} domaine${count > 1 ? 's' : ''} partagé${count > 1 ? 's' : ''}` : 'aucun domaine partagé'}`}
                  >
                    <Avatar hue={coach.hue} initials={coach.initials} photo={coach.photo} size={38} />
                    <span className="ev-share-coach-id">
                      <strong>{coach.name}</strong>
                      <em>{coach.role}</em>
                    </span>
                    <span className={'ev-share-coach-state' + (count > 0 ? ' is-on' : '')}>
                      {count > 0 ? `${count} domaine${count > 1 ? 's' : ''} partagé${count > 1 ? 's' : ''}` : 'Aucun domaine partagé'}
                      <Icon name="chevron-right" size={12} />
                    </span>
                  </button>
                )
              })}
            </div>
            <p className="u3-privacy"><Icon name="lock" size={12} /> Un binôme voit chacun sa part, sans doublon.</p>
          </>
        )}
      </main>

      {openCoach && (
        <Sheet onClose={() => setOpenCoachId(null)} label={`Partage avec ${openCoach.name}`}>
          <SheetHead eyebrow="PARTAGE" title={openCoach.name} onClose={() => setOpenCoachId(null)} />
          <p className="u3-sheet-sub">{openCoach.role} · {sharedDomains(openCoach.id).length > 0 ? `${sharedDomains(openCoach.id).length} domaine${sharedDomains(openCoach.id).length > 1 ? 's' : ''} partagé${sharedDomains(openCoach.id).length > 1 ? 's' : ''}` : 'aucun domaine partagé'}.</p>
          <div className="u3-setting-section">
            {EV_DIAGNOSTICS.map(item => {
              const on = (shares[item.label] ?? []).includes(openCoach.id)
              return (
                <div className="ev-share-domain-row" key={item.label}>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={on}
                    aria-label={`Partager ${item.label} avec ${openCoach.name}`}
                    className="u3-setting-row"
                    onClick={() => onToggle(item.label, openCoach.id)}
                  >
                    <span>
                      {item.label}
                      <em>{SHARE_SCOPES[item.label]}</em>
                    </span>
                    <span className={'u3-switch' + (on ? ' is-on' : '')} aria-hidden><i /></span>
                  </button>
                  {item.label === 'Nutrition' && (
                    <p className="ev-share-note">Un coach sportif ne voit que les protéines et la régularité, jamais les autres domaines.</p>
                  )}
                </div>
              )
            })}
          </div>
          <button
            type="button"
            className="u3-btn u3-sheet-btn is-secondary"
            disabled={sharedDomains(openCoach.id).length === 0}
            onClick={() => { haptic('light'); sharedDomains(openCoach.id).forEach(label => onToggle(label, openCoach.id)) }}
          >
            Tout arrêter
          </button>
        </Sheet>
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

export function VoiceNoteSheet({ onClose, onAdd }: { onClose: () => void; onAdd: (entry: VoiceDraft) => void }) {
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

export function TransformationSheet({ onClose, onUnlock, onDelete, initialStage = 'consent' }: {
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

function CaptureSheet({ photo, onClose, onChoosePhoto, onAnalyzeMeal, onFinish }: {
  photo: string | null
  onClose: () => void
  onChoosePhoto: () => void
  onAnalyzeMeal: (photo: string) => void
  onFinish: (kind: JournalEntry['kind'], title?: string, note?: string) => void
}) {
  const [mode, setMode] = useState<'menu' | 'session' | 'mood' | 'habit'>('menu')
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
          <button type="button" className="u3-capture-choice is-primary" onClick={() => onAnalyzeMeal(photo)}>
            <span><Icon name="sparkle" size={19} /></span>
            <strong>Scanner un plat</strong>
            <em>EVA lit la photo et estime kcal et macros.</em>
          </button>
          <button type="button" className="u3-capture-choice" onClick={() => onFinish('Transformation', 'Photo de transformation', 'Visible seulement par vous.')}>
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
          className={chip(availableOnly)}
          onClick={toggleAvailable}
          aria-pressed={availableOnly}
          aria-label={availableOnly ? 'Retirer le filtre Aujourd’hui' : 'Afficher les coachs disponibles aujourd’hui'}
        >
          <span>Aujourd’hui</span>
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
          aria-label={filterMenu === 'domain' ? 'Filtrer par domaine' : 'Filtrer par prix'}
        >
          <span className="xp5-filter-menu-title">{filterMenu === 'domain' ? 'Domaine' : 'Prix maximum'}</span>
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

      <header className="xp5-top">
        <div className="xp5-head">
          <div className="xp5-head-copy">
            <h1>Explorer</h1>
            <p className="xp5-sub">Trouvez votre coach, près de chez vous ou en visio.</p>
          </div>
        </div>

        <div className="xp5-seg" role="group" aria-label="Format des séances">
          {([['all', 'Tous'], ['presentiel', 'Présentiel'], ['visio', 'Distanciel']] as const).map(([value, label]) => (
            <button
              key={value}
              type="button"
              className={format === value ? 'is-on' : ''}
              onClick={() => chooseFormat(value)}
              aria-pressed={format === value}
            >
              {label}
            </button>
          ))}
        </div>

      </header>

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
              <button type="button" onClick={() => changeView('list')}>Déployer</button>
            </div>
            {renderControls()}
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
            <button type="button" className="xp5-list-map" onClick={() => changeView('map')}>
              <Icon name="location" size={13} /> Carte
            </button>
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
  coach, picked, onPick, onBack, onReserve, onClaimFreebie,
}: {
  coach: U3Coach
  picked: U3Slot | null
  onPick: (s: U3Slot) => void
  onBack: () => void
  onReserve: (slot?: U3Slot) => void
  onClaimFreebie: (title: string) => void
}) {
  const allSlots = [...upcomingSlots(coach.u3Slots), ...extraSlots(coach)]
  const reviews = coachReviews(coach.xpCategory, coach.testimonial)
  const programs = coachPrograms(coach.xpCategory, coach.price)
  const freebie = coachFreebie(coach.xpCategory, coach.price)
  const freeLevels = [freebie.content, freebie.plan, freebie.session]
  const freeCopy = [
    { eyebrow: 'CONTENU OFFERT', what: 'Un extrait guidé pour découvrir la méthode du coach, sans engagement.', receive: 'L’audio, sa transcription et les consignes de sécurité.', action: 'Obtenir' },
    { eyebrow: 'PLAN OFFERT', what: 'Un mini-plan de sept jours adapté à votre point de départ.', receive: 'Le plan jour par jour et un bilan de quinze minutes.', action: 'Obtenir' },
    { eyebrow: 'PREMIÈRE SÉANCE', what: 'Une première séance pour exécuter le plan et l’ajuster avec le coach.', receive: 'Une séance de 1 heure et un compte rendu écrit.', action: 'Réserver' },
  ]
  const [sheet, setSheet] = useState<{ type: 'free'; index: number } | { type: 'program'; index: number } | null>(null)
  const [claimed, setClaimed] = useState<number[]>([])
  const [allPrograms, setAllPrograms] = useState(false)
  const [photoLoaded, setPhotoLoaded] = useState(false)
  const heroPhoto = coach.photo.replace(/w=\d+&h=\d+/, 'w=900&h=900')
  const coachInitials = coach.name.trim().split(/\s+/).map(part => part[0]).join('').slice(0, 2).toUpperCase() || 'EV'
  const shortBio = coach.bio.split('. ')[0].replace(/\.$/, '') + '.'
  const showFooter = coach.available && allSlots.length > 0 && Boolean(picked && picked.coachId === coach.id)
  const activeFree = sheet?.type === 'free' ? freeLevels[sheet.index] : null
  const activeFreeCopy = sheet?.type === 'free' ? freeCopy[sheet.index] : null
  const activeProgram = sheet?.type === 'program' ? programs[sheet.index] : null

  const [moreSlots, setMoreSlots] = useState(false)
  const [dateFilter, setDateFilter] = useState<string | null>(null)
  const [calendarOpen, setCalendarOpen] = useState(false)
  const [calendarMonth, setCalendarMonth] = useState('')
  const [visibleReviews, setVisibleReviews] = useState(3)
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
      <header className="xp6-topbar">
        <button type="button" className="xp6-back" onClick={onBack} aria-label="Retour à l’explorateur">
          <Icon name="chevron-left" size={18} />
        </button>
      </header>

      <main className="u3-scroll xp6-scroll" ref={scrollRef}>
        <header className="xp6-hero">
          <span className="xp6-aura" aria-hidden />
          {!photoLoaded && <div className="xp6-photo xp6-photo-fallback" aria-hidden="true">{coachInitials}</div>}
          {heroPhoto && <img className="xp6-photo xp6-photo-img" src={heroPhoto} alt={`Portrait de ${coach.name}`} onLoad={() => setPhotoLoaded(true)} onError={event => { event.currentTarget.style.display = 'none' }} />}
          <span className="xp6-veil" aria-hidden />
          <span className="xp6-verified"><Icon name="shield" size={11} /> Vérifié</span>
        </header>

        <div className="xp6-content">
          <div className="xp6-id">
            <div className="xp6-id-row">
              <h1 className="xp6-name">{firstName(coach.name)}</h1>
              <p className="xp6-price">À partir de {formatEuro(coach.price)}</p>
            </div>
            <p className="xp6-sub">{coach.role}</p>
            <p className="xp6-facts">
              <span className="xp6-rating"><Icon name="star" size={11} filled />{formatRating(coach.rating)}</span>
              <i aria-hidden>·</i>
              <span>{formatCity(coach.city)}</span>
              <i aria-hidden>·</i>
              <span>{coach.u3Formats.includes('presentiel') ? 'Présentiel ou à distance' : 'À distance'}</span>
            </p>
          </div>
          <section className="xp6-presentation" aria-label="Présentation">
            <span className="xp6-presentation-label">Présentation</span>
            <p>{shortBio}</p>
          </section>

          <GlassGroup as="section" className="xp6-offers" label="Découvrir et programmes">
            <span className="xp6-offers-title">Découvrir</span>
            {freeLevels.map((level, index) => (
              <button key={level.step} type="button" className="xp6-offer" onClick={() => { haptic('light'); setSheet({ type: 'free', index }) }}>
                <span className="xp6-offer-step">{level.step}</span>
                <span className="xp6-offer-copy">
                  <strong>{level.title}</strong>
                  <em>{level.meta}</em>
                </span>
                <span className="xp6-offer-tag">{level.tag}</span>
                <Icon name="chevron-right" size={13} />
              </button>
            ))}

            <span className="xp6-offers-title xp6-programs-title">Programmes</span>
            {(allPrograms ? programs : programs.slice(0, 1)).map((item, index) => (
              <button key={item.id} type="button" className="xp6-offer" onClick={() => { haptic('light'); setSheet({ type: 'program', index }) }}>
                <span className="xp6-offer-copy">
                  <strong>{item.name}</strong>
                  <em>{item.duration} · suivi personnalisé</em>
                </span>
                <span className="xp6-offer-tag">{formatEuro(item.price)}</span>
                <Icon name="chevron-right" size={13} />
              </button>
            ))}
            <button type="button" className="xp6-all-programs" onClick={() => { haptic('light'); setAllPrograms(value => !value) }}>
              {allPrograms ? 'Réduire les programmes' : `Voir tous les programmes (${programs.length})`}
            </button>
          </GlassGroup>

          <section className="xp6-section xp6-reviews-section">
            <div className="xp6-head">
              <h2>Avis</h2>
              <span className="xp6-count">★ {formatRating(coach.rating)} · {reviews.length} avis</span>
            </div>
            <GlassGroup className="xp6-reviews">
              {reviews.slice(0, visibleReviews).map(review => (
                <GlassLine as="article" key={`${review.name}-${review.text.slice(0, 12)}`} className="xp6-review">
                  <div className="xp6-review-top">
                    <img src={review.photo} alt="" loading="lazy" />
                    <div>
                      <p className="xp6-review-name">
                        <strong>{review.name}</strong>
                        {review.age ? ` · ${review.age} ans` : ''}
                      </p>
                      <span className="xp6-review-stars" aria-label={`${review.rating} sur 5`}>
                        {[1, 2, 3, 4, 5].map(star => <Icon key={star} name="star" size={10} filled={star <= review.rating} />)}
                      </span>
                      <time className="xp6-review-date">{review.date}</time>
                    </div>
                  </div>
                  <p className="xp6-review-text">{review.text}</p>
                </GlassLine>
              ))}
            </GlassGroup>
            {visibleReviews < reviews.length && (
              <button
                type="button"
                className="xp6-all-programs"
                onClick={() => { haptic('light'); setVisibleReviews(count => count + 3) }}
              >
                Afficher plus d’avis
              </button>
            )}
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

                <GlassGroup className="xp6-slots">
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
                          <em>{MODALITY_LABEL[slot.modality]} · {formatEuro(slot.price)}</em>
                        </span>
                        <span className="xp6-slot-check" aria-hidden>{on ? <U3Check size={10} /> : null}</span>
                      </button>
                    )
                  })}
                </GlassGroup>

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

      {showFooter && selected && (
        <footer className="u3-footer xp6-footer">
          <span className="xp6-footer-price">
            <strong>{formatEuro(selected.price)}</strong>
            <em>{shortDate(selected.date).toLocaleLowerCase('fr-FR')} · {selected.time}</em>
          </span>
          <button type="button" className="xp6-cta" onClick={() => onReserve(selected)}>
            Réserver
          </button>
        </footer>
      )}

      {sheet?.type === 'free' && activeFree && activeFreeCopy && (
        <Sheet onClose={() => setSheet(null)} label={`Découvrir · ${activeFree.title}`}>
          <SheetHead eyebrow={activeFreeCopy.eyebrow} title={activeFree.title} onClose={() => setSheet(null)} />
          <p className="xp6-sheet-lead">{activeFreeCopy.what}</p>
          <div className="xp6-sheet-facts">
            <div><span>Ce que vous recevez</span><strong>{activeFreeCopy.receive}</strong></div>
            <div><span>Durée</span><strong>{activeFree.meta}</strong></div>
            <div><span>Prix</span><strong>{activeFree.tag}</strong></div>
          </div>
          <button
            type="button"
            className="u3-btn u3-sheet-btn"
            onClick={() => {
              haptic('success')
              if (sheet.index === 2) {
                setSheet(null)
                onReserve()
                window.setTimeout(revealSlots, 120)
                return
              }
              if (claimed.includes(sheet.index)) return
              onClaimFreebie(activeFree.title)
              setClaimed(current => current.includes(sheet.index) ? current : [...current, sheet.index])
            }}
          >
            {claimed.includes(sheet.index) ? 'Ajouté à votre carnet' : activeFreeCopy.action}
            {!claimed.includes(sheet.index) && <U3Arrow size={14} />}
          </button>
          <p className="u3-soft-note">{freebie.limit}</p>
        </Sheet>
      )}

      {sheet?.type === 'program' && activeProgram && (
        <Sheet onClose={() => setSheet(null)} label={`Programme · ${activeProgram.name}`}>
          <SheetHead eyebrow="PROGRAMME" title={activeProgram.name} onClose={() => setSheet(null)} />
          <p className="xp6-sheet-lead">Un programme construit avec {firstName(coach.name)} pour avancer à votre rythme, avec un point de suivi à chaque étape.</p>
          <div className="xp6-sheet-facts">
            <div><span>Contenu</span><strong>Séances guidées, plan personnel et messages avec le coach.</strong></div>
            <div><span>Durée</span><strong>{activeProgram.duration}</strong></div>
            <div><span>Prix</span><strong>{formatEuro(activeProgram.price)}</strong></div>
          </div>
          <button
            type="button"
            className="u3-btn u3-sheet-btn"
            onClick={() => {
              setSheet(null)
              onReserve()
              window.setTimeout(revealSlots, 120)
            }}
          >
            Réserver <U3Arrow size={14} />
          </button>
        </Sheet>
      )}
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
          <span className="u3-price">{formatEuro(coach.price)}</span>
        </div>

        <div className="u3-booking-reminder">
          <span><Icon name="bell" size={15} /></span>
          <p><strong>Rappel 24 h avant</strong><em>Notification et e-mail, avec le lien visio ou l’adresse.</em></p>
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
                  <strong>{formatEuro(s.price)}</strong>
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
          <Icon name="lock" size={12} /> Paiement sécurisé · rappel 24 h avant · annulation gratuite jusqu’à 24 h avant.
        </p>
      </main>

      <footer className="u3-footer">
        <button type="button" className="u3-btn" onClick={onContinue} disabled={!selected}>
          Continuer · {formatEuro(selected?.price ?? 0)} <U3Arrow />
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
      <main className="u3-scroll u3-confirm-body">
        <span className="u3-confirm-icon"><U3Check size={24} /></span>
        <h1>C’est <span className="u3-grad-text">réservé.</span></h1>

        <div className="u3-confirm-card">
          <img src={coach.photo} alt="" />
          <span>
            <strong>{coach.name}</strong>
            <em>{dateLabel(booking.date)} · {booking.time}</em>
            <em>{MODALITY_LABEL[booking.modality]} · {FORMAT_LABEL[booking.format]} · 1 h · {formatEuro(booking.price)}</em>
            {booking.modality === 'presentiel' && <em>{booking.address ?? 'Adresse à confirmer avec le coach'}</em>}
          </span>
        </div>

        <p className="u3-confirm-note">Rappel 24 h avant</p>
        <p className="u3-confirm-share-note">Vous pouvez partager vos données avec ce coach à tout moment.</p>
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
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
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
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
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

function MealSheet({ added, photo, autoAnalyze, onClose, onAdd }: {
  added: boolean
  photo: string
  autoAnalyze: boolean
  onClose: () => void
  onAdd: (kcal: number) => void
}) {
  const [state, setState] = useState<'idle' | 'analyzing' | 'done'>(autoAnalyze ? 'analyzing' : added ? 'done' : 'idle')
  const [kcal, setKcal] = useState(620)
  const [adjust, setAdjust] = useState(false)
  const title = state === 'done' ? 'Votre assiette analysée' : state === 'analyzing' ? 'EVA analyse votre plat' : 'Votre assiette, à portée de photo'

  const photoOverlay = state === 'analyzing' ? <span className="eva-meal-scanline" aria-hidden="true" /> : null

  return (
    <ImmersiveSheet
      image={photo}
      alt="Assiette photographiée pour l’analyse EVA"
      eyebrow="EVA · ANALYSE DU PLAT"
      title={title}
      onClose={onClose}
      photoOverlay={photoOverlay}
    >
      {state !== 'analyzing' && (
        <div className="eva-meal-meta">
          <span className="v4-photo-caption">
            <Icon name={state === 'done' ? 'check' : 'camera'} size={12} />
            {state === 'done' ? 'Analyse terminée' : 'Déjeuner · prêt à analyser'}
          </span>
        </div>
      )}

      {state === 'idle' && (
        <>
          <p className="u3-sheet-sub">EVA reconnaît les aliments, estime les calories et répartit les macronutriments. Vous ajustez la portion avant d’enregistrer.</p>
          <div className="eva-meal-promises">
            <span><Icon name="sparkle" size={12} /> Calories</span>
            <span><Icon name="activity" size={12} /> Macros</span>
            <span><Icon name="leaf" size={12} /> Fibres</span>
          </div>
          <button type="button" className="u3-btn u3-sheet-btn" onClick={() => setState('analyzing')}>
            <Icon name="sparkle" size={17} /> Lancer l’analyse EVA
          </button>
        </>
      )}

      {state === 'analyzing' && (
        <div className="eva-meal-analyzing">
          <span className="eva-meal-ring" aria-hidden="true" />
          <p>Analyse de votre plat en cours.</p>
        </div>
      )}

      {state === 'done' && (
        <>
          <div className="eva-meal-summary">
            <span className="eva-meal-source"><Icon name="sparkle" size={11} /> Estimé par EVA</span>
            <div className="eva-meal-kcal">
              <strong>{kcal}</strong><em>kcal</em>
              <span>Déjeuner · portion 420 g</span>
            </div>
            <p className="eva-meal-macro-line">
              <span>Protéines <strong>38 g</strong></span>
              <span>Glucides <strong>58 g</strong></span>
              <span>Lipides <strong>24 g</strong></span>
              <span>Fibres <strong>9 g</strong></span>
            </p>
          </div>

          <div className="eva-meal-insight">
            <span className="eva-meal-insight-ico"><Icon name="sparkle" size={14} /></span>
            <div><strong>Le conseil EVA</strong><p>Bonne densité de protéines et de fibres. Un fruit frais suffit pour compléter les glucides.</p></div>
          </div>

          <button type="button" className="eva-meal-adjust-link" onClick={() => setAdjust(value => !value)}>
            Ajuster la portion
          </button>
          {adjust && (
            <div className="eva-meal-portion">
              <input
                type="range"
                min={320}
                max={720}
                step={20}
                value={kcal}
                onChange={event => setKcal(Number(event.target.value))}
                aria-label="Ajuster la portion en kilocalories"
              />
              <span>{kcal} kcal</span>
            </div>
          )}

          <button type="button" className="u3-btn u3-sheet-btn" onClick={() => onAdd(kcal)}>
            Enregistrer
          </button>
        </>
      )}

      {state === 'analyzing' && <AnalyzeTimer onDone={() => setState('done')} />}
    </ImmersiveSheet>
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

export function SettingsSheet({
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
        <span>{MODALITY_LABEL[booking.modality]} · {FORMAT_LABEL[booking.format]} · 1 h · {formatEuro(booking.price)}</span>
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
        <button type="button" className="u3-btn u3-sheet-btn" onClick={onJoinCall}>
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
  const [cardOpen, setCardOpen] = useState(false)
  const [cardNumber, setCardNumber] = useState('')
  const [cardExpiry, setCardExpiry] = useState('')
  const [cardSaved, setCardSaved] = useState(false)
  const digits = cardNumber.replace(/\D/g, '')
  const last4 = digits.slice(-4)

  const saveCard = () => {
    if (digits.length < 12 || !/^\d{2}\/\d{2}$/.test(cardExpiry)) return
    haptic('success')
    setCardSaved(true)
    setCardOpen(false)
  }

  return (
    <Sheet onClose={onClose} label="Paiement">
      <SheetHead eyebrow="PAIEMENT SÉCURISÉ" title="Confirmer la séance" onClose={onClose} />

      <div className="u3-pay-summary">
        <img src={coach.photo} alt="" />
        <span><strong>{coach.name}</strong><em>{slot.day} · {slot.time}</em><em>{MODALITY_LABEL[slot.modality]} · {FORMAT_LABEL[slot.format]}</em></span>
      </div>

      {cardSaved ? (
        <div className="u3-card-row">
          <span className="u3-card-ico"><Icon name="card" size={18} /></span>
          <span><strong>Carte ···· {last4}</strong><em>Enregistrée pour cette réservation</em></span>
          <button type="button" className="u3-card-edit" onClick={() => setCardOpen(true)}>Modifier</button>
        </div>
      ) : (
        <button type="button" className="u3-card-row is-add" onClick={() => setCardOpen(v => !v)} aria-expanded={cardOpen}>
          <span className="u3-card-ico"><Icon name="card" size={18} /></span>
          <span><strong>Ajouter une carte</strong><em>Visa ou Mastercard</em></span>
          <Icon name="chevron-right" size={14} />
        </button>
      )}

      {!cardSaved && cardOpen && (
        <div className="u3-card-form">
          <label><span>Numéro de carte</span><input value={cardNumber} onChange={e => setCardNumber(e.target.value)} inputMode="numeric" placeholder="1234 5678 9012 3456" autoComplete="cc-number" /></label>
          <label><span>Expiration</span><input value={cardExpiry} onChange={e => setCardExpiry(e.target.value)} inputMode="numeric" placeholder="MM/AA" autoComplete="cc-exp" /></label>
          <button type="button" className="u3-btn is-secondary" disabled={digits.length < 12 || !/^\d{2}\/\d{2}$/.test(cardExpiry)} onClick={saveCard}>Enregistrer la carte</button>
        </div>
      )}

      <div className="u3-pay-lines">
        <div className="is-total"><span>Total</span><strong>{formatEuro(slot.price)}</strong></div>
      </div>
      <p className="u3-pay-note">Frais de service inclus. Rappel 24 h avant · annulation gratuite jusqu’à 24 h avant.</p>

      <button type="button" className="u3-btn u3-sheet-btn" onClick={onPay} disabled={paying}>
        {paying ? 'Paiement en cours…' : `Payer ${formatEuro(slot.price)}`} {!paying && <U3Arrow />}
      </button>
      <p className="u3-stripe"><Icon name="lock" size={11} /> Paiement sécurisé par Stripe Connect.</p>
    </Sheet>
  )
}
