/* Données de la maquette V1 — quatre domaines, un coach par domaine. */

export type SpecDomainId = 'sport' | 'nutrition' | 'mental' | 'organisation'

export type SpecCoach = {
  id: string
  domainId: SpecDomainId
  firstName: string
  name: string
  role: string
  photo: string
  initials: string
  hue: string
}

export type SpecDomain = {
  id: SpecDomainId
  label: string
  shortLabel: string
  coachId: string
  objectives: string[]
  acquired: number
  momentum: number
}

export const SPEC_COACHES: Record<SpecDomainId, SpecCoach> = {
  sport: {
    id: 'marc',
    domainId: 'sport',
    firstName: 'Marc',
    name: 'Marc Lefèvre',
    role: 'Sport & récupération',
    photo: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=500&q=80&auto=format&fit=crop',
    initials: 'ML',
    hue: '208',
  },
  nutrition: {
    id: 'nora',
    domainId: 'nutrition',
    firstName: 'Nora',
    name: 'Nora Benali',
    role: 'Nutrition & équilibre',
    photo: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=500&q=80&auto=format&fit=crop',
    initials: 'NB',
    hue: '36',
  },
  mental: {
    id: 'elodie',
    domainId: 'mental',
    firstName: 'Élodie',
    name: 'Élodie Martin',
    role: 'Mental & sommeil',
    photo: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=500&q=80&auto=format&fit=crop',
    initials: 'EM',
    hue: '268',
  },
  organisation: {
    id: 'karim',
    domainId: 'organisation',
    firstName: 'Karim',
    name: 'Karim Bensaïd',
    role: 'Organisation & productivité',
    photo: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=500&q=80&auto=format&fit=crop',
    initials: 'KB',
    hue: '24',
  },
}

export const SPEC_DOMAINS: SpecDomain[] = [
  {
    id: 'sport',
    label: 'Sport',
    shortLabel: 'Sport',
    coachId: 'marc',
    objectives: ['Reprendre le mouvement', 'Gagner en force', 'Mieux récupérer'],
    acquired: 72,
    momentum: 84,
  },
  {
    id: 'nutrition',
    label: 'Nutrition',
    shortLabel: 'Nutrition',
    coachId: 'nora',
    objectives: ['Des repas plus réguliers', 'Retrouver de l’énergie', 'Mieux m’hydrater'],
    acquired: 64,
    momentum: 76,
  },
  {
    id: 'mental',
    label: 'Mental',
    shortLabel: 'Mental',
    coachId: 'elodie',
    objectives: ['Moins de stress', 'Mieux dormir', 'Retrouver de la clarté'],
    acquired: 58,
    momentum: 72,
  },
  {
    id: 'organisation',
    label: 'Organisation',
    shortLabel: 'Organisation',
    coachId: 'karim',
    objectives: ['Prioriser l’essentiel', 'Tenir mes journées', 'Réduire la charge mentale'],
    acquired: 66,
    momentum: 78,
  },
]

export const dom = (id: SpecDomainId) => SPEC_DOMAINS.find(d => d.id === id)!
export const coachFor = (id: SpecDomainId) => SPEC_COACHES[id]

export type SourceMetric = 'sessions' | 'weight' | 'sleep' | 'heart'

export const SOURCE_METRICS: { id: SourceMetric; label: string; detail: string; sources: string[]; preview: string }[] = [
  {
    id: 'sessions',
    label: 'Séances',
    detail: 'Durée, charge et historique de vos entraînements.',
    sources: ['Montre connectée', 'Application de sport'],
    preview: '12 séances trouvées sur 30 jours.',
  },
  {
    id: 'weight',
    label: 'Poids',
    detail: 'Poids et composition corporelle, sans jugement.',
    sources: ['Balance connectée'],
    preview: '8 mesures trouvées sur 30 jours.',
  },
  {
    id: 'sleep',
    label: 'Sommeil',
    detail: 'Durée, qualité et régularité de vos nuits.',
    sources: ['Montre connectée', 'Bague connectée'],
    preview: '27 nuits trouvées sur 30 jours.',
  },
  {
    id: 'heart',
    label: 'Fréquence cardiaque',
    detail: 'Fréquence au repos et variabilité, pour la récupération.',
    sources: ['Montre connectée', 'Bague connectée'],
    preview: '1 240 mesures trouvées sur 30 jours.',
  },
]

export const PROGRAM_TIMELINE = [
  { month: 'Mois 1', title: 'Poser le cadre', text: 'Bilan partagé, objectifs et premier point avec votre coach référent.' },
  { month: 'Mois 2–3', title: 'Installer le rythme', text: 'Deux séances par semaine, suivi du sommeil et de l’énergie.' },
  { month: 'Mois 4–5', title: 'Consolider', text: 'Ajustement du protocole avec les interlocuteurs qui vous accompagnent.' },
  { month: 'Mois 6', title: 'Faire le point', text: 'Bilan de parcours et suite adaptée, sans rupture d’accompagnement.' },
]

export const PROGRAM_TIMELINE_12 = [
  { month: 'Mois 1', title: 'Poser le cadre', text: 'Bilan partagé, objectifs et premier point avec votre coach référent.' },
  { month: 'Mois 2–3', title: 'Installer le rythme', text: 'Deux séances par semaine, suivi du sommeil et de l’énergie.' },
  { month: 'Mois 4–6', title: 'Ancrer les acquis', text: 'Le protocole s’ajuste à votre quotidien, avec des points mensuels.' },
  { month: 'Mois 7–9', title: 'Élargir', text: 'De nouvelles habitudes se consolident, toujours avec le même référent.' },
  { month: 'Mois 10–11', title: 'Gagner en autonomie', text: 'Vous prenez les commandes, les rendez-vous s’espacent à votre rythme.' },
  { month: 'Mois 12', title: 'Bilan et suite', text: 'Un bilan de parcours et une suite adaptée, sans rupture d’accompagnement.' },
]

export const PROGRAM_INTERLOCUTORS = [
  { role: 'Coach référent', name: 'Camille Durand', sees: 'Vos séances, votre sommeil et vos objectifs partagés.', scope: 'Accès complet au suivi.' },
  { role: 'Coachs pré-sélectionnés', name: 'Marc, Nora & Élodie', sees: 'Uniquement les domaines que vous choisissez de partager.', scope: 'Aucun accès aux échanges avec l’employeur.' },
  { role: 'Assurance Maladie', name: 'Référent dossier', sees: 'La présence aux rendez-vous et l’avancement du protocole.', scope: 'Aucun détail de santé.' },
  { role: 'Mutuelle', name: 'Service prévention', sees: 'Le statut du parcours et les jalons validés.', scope: 'Aucune note personnelle.' },
  { role: 'Employeur', name: 'Référent RH', sees: 'Uniquement la confirmation de participation.', scope: 'Aucun contenu, aucune donnée de santé.' },
]

/* ------------------------------------------------------------
   Suivi multi-coachs : un coach par domaine, et un second coach
   possible sur le même domaine (radar à N sommets).
   ------------------------------------------------------------ */

export type SpecActiveCoach = {
  coach: SpecCoach
  domainId: SpecDomainId
  secondary?: boolean
}

export const SPEC_EXTRA_COACHES: SpecCoach[] = [
  {
    id: 'helene',
    domainId: 'mental',
    firstName: 'Hélène',
    name: 'Hélène Vasseur',
    role: 'Psychologue · espace confidentiel',
    photo: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=500&q=80&auto=format&fit=crop',
    initials: 'HV',
    hue: '282',
  },
]

export const SPEC_NEXT_SESSIONS: Record<string, { date: string; time: string; format: string }> = {
  camille: { date: 'Jeudi 10 décembre', time: '10:00', format: 'Visio' },
  marc: { date: 'Jeudi 3 décembre', time: '18:00', format: 'Visio' },
  nora: { date: 'Vendredi 4 décembre', time: '12:30', format: 'Visio' },
  elodie: { date: 'Lundi 7 décembre', time: '17:00', format: 'Visio' },
  karim: { date: 'Mardi 8 décembre', time: '14:00', format: 'Visio' },
  helene: { date: 'Mercredi 9 décembre', time: '11:00', format: 'Visio' },
}

/* Métriques proposées lors de la connexion guidée d’un objet. */
export type DeviceMetric = 'sessions' | 'weight' | 'sleep' | 'heart'

export const DEVICE_METRICS: { id: DeviceMetric; label: string; domainId: SpecDomainId; detail: string }[] = [
  { id: 'sessions', label: 'Séances', domainId: 'sport', detail: 'Durée, activité et récupération.' },
  { id: 'weight', label: 'Poids', domainId: 'nutrition', detail: 'Poids et composition corporelle.' },
  { id: 'sleep', label: 'Sommeil', domainId: 'mental', detail: 'Durée et qualité des nuits.' },
  { id: 'heart', label: 'Fréquence cardiaque', domainId: 'mental', detail: 'FC au repos et variabilité.' },
]

export type SpecTestimonial = {
  name: string
  domain: string
  coach: string
  photo: string
  result: string
  text: string
  format: 'Vidéo' | 'Article' | 'Témoignage'
  title: string
  cover: string
  duration?: string
}

export const SPEC_TESTIMONIALS: SpecTestimonial[] = [
  {
    name: 'Sarah', domain: 'Sport', coach: 'Marc',
    photo: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&q=80&auto=format&fit=crop',
    result: 'Mobilité retrouvée en 3 séances',
    text: 'Trois séances, et déjà moins de raideur le matin.',
    format: 'Vidéo', title: 'Bouger sans se faire mal', duration: '2 min',
    cover: 'https://images.unsplash.com/photo-1518611012118-696072aa579a?w=640&q=80&auto=format&fit=crop',
  },
  {
    name: 'Thomas', domain: 'Nutrition', coach: 'Nora',
    photo: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&q=80&auto=format&fit=crop',
    result: '− 4 kg sans restriction ni comptage imposé',
    text: 'Aucun interdit, juste des repères. Je tiens enfin un rythme.',
    format: 'Article', title: 'Manger mieux, sans interdit', duration: '4 min',
    cover: 'https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=640&q=80&auto=format&fit=crop',
  },
  {
    name: 'Inès', domain: 'Mental', coach: 'Élodie',
    photo: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&q=80&auto=format&fit=crop',
    result: 'Sommeil stabilisé à 7 h 30 en 5 semaines',
    text: 'Le suivi du sommeil a changé mes journées. Je m’endors plus vite.',
    format: 'Vidéo', title: 'Le sommeil, ce pilier discret', duration: '3 min',
    cover: 'https://images.unsplash.com/photo-1541781774459-bb2af2f05b55?w=640&q=80&auto=format&fit=crop',
  },
  {
    name: 'Yanis', domain: 'Organisation', coach: 'Karim',
    photo: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=200&q=80&auto=format&fit=crop',
    result: 'Une priorité par jour, la charge mentale allégée',
    text: 'Une priorité par jour. Ma charge mentale a nettement baissé.',
    format: 'Article', title: 'Une priorité par jour', duration: '3 min',
    cover: 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?w=640&q=80&auto=format&fit=crop',
  },
  {
    name: 'Claire', domain: 'Mental', coach: 'Élodie',
    photo: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200&q=80&auto=format&fit=crop',
    result: 'Endormissement plus rapide, check-ins réguliers',
    text: 'Les check-ins sont courts mais très justes. Je vois ce qui m’aide.',
    format: 'Témoignage', title: 'Deux minutes pour soi',
    cover: 'https://images.unsplash.com/photo-1499209974431-9dddcece7f88?w=640&q=80&auto=format&fit=crop',
  },
]

/* ------------------------------------------------------------
   Objectifs clés suivis par le radar (inspecteur de sommet)
   ------------------------------------------------------------ */

export type SpecGoal = { objective: string; done: number; total: number; unit: string; milestone: string; next: string }

export const SPEC_GOALS: Record<string, SpecGoal> = {
  camille: { objective: 'Maintenir le rythme du parcours', done: 2, total: 4, unit: 'jalons validés', milestone: '4 jalons de parcours sur 4 mois', next: '5 jalons de parcours sur 5 mois' },
  marc: { objective: 'Reprendre le mouvement', done: 2, total: 3, unit: 'séances cette semaine', milestone: '3 séances/semaine sur 4 semaines', next: '4 séances/semaine sur 4 semaines' },
  nora: { objective: 'Des repas plus réguliers', done: 4, total: 5, unit: 'repas équilibrés', milestone: '5 repas équilibrés/semaine sur 4 semaines', next: '6 repas équilibrés/semaine sur 4 semaines' },
  elodie: { objective: 'Mieux dormir', done: 5, total: 7, unit: 'nuits régulières', milestone: '7 nuits régulières sur 14 jours', next: '10 nuits régulières sur 14 jours' },
  karim: { objective: 'Prioriser l’essentiel', done: 3, total: 4, unit: 'journées tenues', milestone: '4 journées tenues sur 4 jours', next: '5 journées tenues sur 5 jours' },
  helene: { objective: 'Moins de stress', done: 1, total: 2, unit: 'check-ins partagés', milestone: '2 check-ins partagés sur 2 semaines', next: '3 check-ins partagés sur 3 semaines' },
}

/* Prochaine séance — carte d’accès en un tap */
export type SpecSession = {
  coachId: string
  coach: string
  title: string
  date: string
  time: string
  format: 'Distanciel' | 'Groupe' | 'Présentiel'
  place: string
}

export const SPEC_NEXT_SESSION: SpecSession = {
  coachId: 'marc',
  coach: 'Marc',
  title: 'Mobilité & souffle',
  date: 'Jeudi 3 décembre',
  time: '18:00',
  format: 'Distanciel',
  place: 'Visio sécurisée Evol',
}

/* Notifications de l’accueil, toutes actionnables */
export type SpecNotification = {
  id: string
  icon: 'calendar' | 'chat' | 'sparkle' | 'users'
  title: string
  text: string
  action: 'session' | 'message' | 'ecosystem' | 'events'
  coachId?: string
  fresh: boolean
}

export const SPEC_NOTIFICATIONS: SpecNotification[] = [
  { id: 'n1', icon: 'calendar', title: 'Prochaine séance jeudi à 18:00', text: 'Sport · Marc · 35 min en visio', action: 'session', coachId: 'marc', fresh: true },
  { id: 'n2', icon: 'chat', title: 'Nora vous a répondu', text: '« Votre repas de midi était très équilibré. »', action: 'message', coachId: 'nora', fresh: true },
  { id: 'n3', icon: 'sparkle', title: 'Votre radar s’est mis à jour', text: 'Le suivi du sommeil progresse cette semaine.', action: 'ecosystem', fresh: false },
]

/* ------------------------------------------------------------
   Parcours EVOLIA — équipe attribuée, événements
   ------------------------------------------------------------ */

export const SPEC_EVOLIA_REFERENT: SpecCoach = {
  id: 'camille',
  domainId: 'mental',
  firstName: 'Camille',
  name: 'Camille Durand',
  role: 'Coach référent · parcours 6 mois',
  photo: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=500&q=80&auto=format&fit=crop',
  initials: 'CD',
  hue: '196',
}

export type SpecTeamMember = { coach: SpecCoach; role: string; referent?: boolean }

export const SPEC_EVOLIA_TEAM: SpecTeamMember[] = [
  { coach: SPEC_EVOLIA_REFERENT, role: 'Référente du parcours, votre point de contact unique', referent: true },
  { coach: SPEC_COACHES.sport, role: 'Sport & récupération · séances adaptées' },
  { coach: SPEC_COACHES.nutrition, role: 'Nutrition & équilibre · repères simples' },
  { coach: SPEC_COACHES.mental, role: 'Mental & sommeil · espace confidentiel' },
  { coach: SPEC_COACHES.organisation, role: 'Organisation · reprise du rythme' },
]

export type SpecEvent = { id: string; title: string; date: string; place: string; joined: boolean }

export const SPEC_EVOLIA_EVENTS: SpecEvent[] = [
  { id: 'ev1', title: 'Atelier sommeil & récupération', date: 'Jeu. 4 déc. · 18:00', place: 'Visio · 45 min', joined: true },
  { id: 'ev2', title: 'Café parcours · échange entre bénéficiaires', date: 'Mar. 9 déc. · 10:00', place: 'Paris 11e · 1 h', joined: true },
  { id: 'ev3', title: 'Reprendre confiance après une pause', date: 'Jeu. 11 déc. · 12:30', place: 'Visio · 1 h', joined: false },
  { id: 'ev4', title: 'Mieux dormir en période de stress', date: 'Lun. 15 déc. · 19:00', place: 'Visio · 45 min', joined: false },
]

/* Carnet d’évolution — partagé entre l’accueil et Messages */
export type CarnetNote = { id: string; date: string; domain: SpecDomainId; text: string }

export const CARNET_KEY = 'evol-v1-carnet'

export const CARNET_SEED: CarnetNote[] = [
  { id: 'n1', date: '2026-11-30', domain: 'sport', text: 'Séance dos terminée sans douleur. La mobilité des épaules est bien meilleure.' },
  { id: 'n2', date: '2026-11-28', domain: 'mental', text: 'Nuit complète de 7 h 40. La respiration avant le coucher fait vraiment la différence.' },
  { id: 'n3', date: '2026-11-26', domain: 'nutrition', text: 'Petit-déjeuner protéiné tenu trois jours de suite, sans faim en milieu de matinée.' },
]

export function readCarnetNotes(): CarnetNote[] {
  if (typeof window === 'undefined') return CARNET_SEED
  try {
    const raw = window.localStorage.getItem(CARNET_KEY)
    if (!raw) return CARNET_SEED
    const parsed = JSON.parse(raw) as unknown
    return Array.isArray(parsed) && parsed.every(item => item && typeof item === 'object' && 'text' in item)
      ? parsed as CarnetNote[]
      : CARNET_SEED
  } catch {
    return CARNET_SEED
  }
}

export const specDomainLabel = (id: SpecDomainId) => dom(id).label

/* Coachs réellement actifs : domaines choisis, coachs supplémentaires et
   équipe EVOLIA lorsque le parcours est activé. Sert au radar comme au tiroir
   de saisie, afin que les deux surfaces restent synchronisées. */
export function specActiveCoaches(goals: string[], extraIds: string[], program = false): SpecActiveCoach[] {
  if (program) {
    return SPEC_EVOLIA_TEAM.map(member => ({ coach: member.coach, domainId: member.coach.domainId, secondary: !member.referent }))
  }
  const domains = goals.filter((goal): goal is SpecDomainId => SPEC_DOMAINS.some(domain => domain.id === goal))
  const primary: SpecActiveCoach[] = domains.map(domainId => ({ coach: coachFor(domainId), domainId, secondary: false }))
  const extras: SpecActiveCoach[] = extraIds
    .map(id => SPEC_EXTRA_COACHES.find(coach => coach.id === id))
    .filter((coach): coach is SpecCoach => Boolean(coach) && domains.includes(coach!.domainId))
    .map(coach => ({ coach, domainId: coach.domainId, secondary: true }))
  return [...primary, ...extras]
}

export function specActiveDomains(active: SpecActiveCoach[]): SpecDomainId[] {
  return SPEC_DOMAINS.map(domain => domain.id).filter(id => active.some(item => item.domainId === id))
}
