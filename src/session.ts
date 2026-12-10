/* ============================================================
   SESSION LOCALE — reprise d'onboarding
   Aucun backend : l'état minimal du profil est conservé sur
   l'appareil pour ne jamais renvoyer un compte neuf à l'accueil.
   ============================================================ */

const COACHEE_KEY = 'evol-coachee-profile'
const COACH_KEY = 'evol-coach-setup'

export type CoacheeProfile = {
  name: string
  onboarded: boolean
  step: number
  wantsCoach: boolean | null
  createdAt: string
  domains: string[]
}

export type CoachSetup = {
  done: boolean
  step: 'choose' | 'verify' | 'profile'
}

function readJson<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}

function writeJson(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* stockage indisponible : la session reste en mémoire */
  }
}

export function readCoacheeProfile(): CoacheeProfile | null {
  const saved = readJson<Partial<CoacheeProfile>>(COACHEE_KEY)
  if (!saved || typeof saved !== 'object' || typeof saved.name !== 'string') return null
  return {
    name: saved.name,
    onboarded: saved.onboarded === true,
    step: typeof saved.step === 'number' ? saved.step : 0,
    wantsCoach: typeof saved.wantsCoach === 'boolean' ? saved.wantsCoach : null,
    createdAt: typeof saved.createdAt === 'string' ? saved.createdAt : new Date().toISOString(),
    domains: Array.isArray(saved.domains)
      ? saved.domains.filter((d): d is string => typeof d === 'string')
      : [],
  }
}

export function saveCoacheeProfile(patch: Partial<CoacheeProfile>) {
  const current = readCoacheeProfile()
  writeJson(COACHEE_KEY, {
    name: '',
    onboarded: false,
    step: 0,
    wantsCoach: null,
    domains: [],
    ...current,
    ...patch,
    createdAt: current?.createdAt ?? new Date().toISOString(),
  })
}

export function clearCoacheeProfile() {
  try { window.localStorage.removeItem(COACHEE_KEY) } catch { /* stockage indisponible */ }
}

export function isCoacheeReady(profile: CoacheeProfile | null): profile is CoacheeProfile {
  return Boolean(profile?.onboarded && profile.name.trim())
}

const COACH_STEPS = new Set(['choose', 'verify', 'profile'])

export function readCoachSetup(): CoachSetup | null {
  const saved = readJson<Partial<CoachSetup>>(COACH_KEY)
  if (!saved || typeof saved !== 'object') return null
  const step = saved.step
  const safeStep = step === 'choose' || step === 'verify' || step === 'profile' ? step : 'choose'
  return { done: saved.done === true, step: safeStep }
}

export function saveCoachStep(step: string) {
  writeJson(COACH_KEY, {
    done: !COACH_STEPS.has(step),
    step: COACH_STEPS.has(step) ? step : 'choose',
  })
}
