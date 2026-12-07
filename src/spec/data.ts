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
    role: 'Préparateur physique · Diplômé STAPS',
    photo: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=900&q=85&auto=format&fit=crop',
    initials: 'ML',
    hue: '208',
  },
  nutrition: {
    id: 'nora',
    domainId: 'nutrition',
    firstName: 'Nora',
    name: 'Nora Benali',
    role: 'Diététicienne-nutritionniste · Diplômée d’État (RPPS)',
    photo: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=900&q=85&auto=format&fit=crop',
    initials: 'NB',
    hue: '36',
  },
  mental: {
    id: 'elodie',
    domainId: 'mental',
    firstName: 'Élodie',
    name: 'Élodie Martin',
    role: 'Psychologue clinicienne (ADELI)',
    photo: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=900&q=85&auto=format&fit=crop',
    initials: 'EM',
    hue: '268',
  },
  organisation: {
    id: 'karim',
    domainId: 'organisation',
    firstName: 'Karim',
    name: 'Karim Bensaïd',
    role: 'Coach en organisation & gestion du temps',
    photo: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=900&q=85&auto=format&fit=crop',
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
    role: 'Psychologue clinicienne (ADELI)',
    photo: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=900&q=85&auto=format&fit=crop',
    initials: 'HV',
    hue: '282',
  },
  {
    id: 'thomas',
    domainId: 'sport',
    firstName: 'Thomas',
    name: 'Thomas Rivière',
    role: 'Coach course à pied & trail',
    photo: 'https://images.unsplash.com/photo-1568602471122-7832951cc4c5?w=900&q=85&auto=format&fit=crop',
    initials: 'TR',
    hue: '18',
  },
  {
    id: 'lea',
    domainId: 'sport',
    firstName: 'Léa',
    name: 'Léa Fontaine',
    role: 'Enseignante en Activité Physique Adaptée (APA)',
    photo: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=900&q=85&auto=format&fit=crop',
    initials: 'LF',
    hue: '168',
  },
  {
    id: 'sofiane',
    domainId: 'sport',
    firstName: 'Sofiane',
    name: 'Sofiane Aït',
    role: 'Coach mobilité & renforcement postural',
    photo: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=900&q=85&auto=format&fit=crop',
    initials: 'SA',
    hue: '34',
  },
  {
    id: 'claire',
    domainId: 'nutrition',
    firstName: 'Claire',
    name: 'Claire Morel',
    role: 'Nutritionniste du sport',
    photo: 'https://images.unsplash.com/photo-1594824476967-48c8b964273f?w=900&q=85&auto=format&fit=crop',
    initials: 'CM',
    hue: '146',
  },
  {
    id: 'hugo',
    domainId: 'nutrition',
    firstName: 'Hugo',
    name: 'Hugo Marchand',
    role: 'Diététicien · Rééquilibrage sans régime',
    photo: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=900&q=85&auto=format&fit=crop',
    initials: 'HM',
    hue: '26',
  },
  {
    id: 'salome',
    domainId: 'nutrition',
    firstName: 'Salomé',
    name: 'Salomé Benhamou',
    role: 'Nutrition & santé digestive (RPPS)',
    photo: 'https://images.unsplash.com/photo-1607746882042-944635dfe10e?w=900&q=85&auto=format&fit=crop',
    initials: 'SB',
    hue: '94',
  },
  {
    id: 'nadia',
    domainId: 'organisation',
    firstName: 'Nadia',
    name: 'Nadia Cherif',
    role: 'Consultante méthodes de travail & priorisation',
    photo: 'https://images.unsplash.com/photo-1551836022-d5d88e9218df?w=900&q=85&auto=format&fit=crop',
    initials: 'NC',
    hue: '224',
  },
  {
    id: 'julien',
    domainId: 'organisation',
    firstName: 'Julien',
    name: 'Julien Roy',
    role: 'Coach équilibre professionnel et personnel',
    photo: 'https://images.unsplash.com/photo-1504257432389-52343af06ae3?w=900&q=85&auto=format&fit=crop',
    initials: 'JR',
    hue: '206',
  },
  {
    id: 'manon',
    domainId: 'organisation',
    firstName: 'Manon',
    name: 'Manon Petit',
    role: 'Accompagnement passage à l’action',
    photo: 'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=900&q=85&auto=format&fit=crop',
    initials: 'MP',
    hue: '316',
  },
  {
    id: 'lucas',
    domainId: 'mental',
    firstName: 'Lucas',
    name: 'Lucas Moreau',
    role: 'Psychologue · Sommeil et récupération',
    photo: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=900&q=85&auto=format&fit=crop',
    initials: 'LM',
    hue: '192',
  },
  {
    id: 'ines',
    domainId: 'mental',
    firstName: 'Inès',
    name: 'Inès Khelifi',
    role: 'Coach en régulation émotionnelle',
    photo: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=900&q=85&auto=format&fit=crop',
    initials: 'IK',
    hue: '310',
  },
]

export const SPEC_NEXT_SESSIONS: Record<string, { date: string; time: string; format: string }> = {
  camille: { date: 'Jeudi 10 décembre', time: '10:00', format: 'Visio' },
  marc: { date: 'Jeudi 3 décembre', time: '18:00', format: 'Visio' },
  nora: { date: 'Vendredi 4 décembre', time: '12:30', format: 'Visio' },
  elodie: { date: 'Lundi 7 décembre', time: '17:00', format: 'Visio' },
  karim: { date: 'Mardi 8 décembre', time: '14:00', format: 'Visio' },
  helene: { date: 'Mercredi 9 décembre', time: '11:00', format: 'Visio' },
  thomas: { date: 'Jeudi 10 décembre', time: '18:00', format: 'Présentiel' },
  lea: { date: 'Vendredi 11 décembre', time: '12:15', format: 'Visio' },
  sofiane: { date: 'Samedi 12 décembre', time: '11:00', format: 'Présentiel' },
  claire: { date: 'Mardi 8 décembre', time: '14:30', format: 'Visio' },
  hugo: { date: 'Mercredi 9 décembre', time: '09:00', format: 'Visio' },
  salome: { date: 'Jeudi 10 décembre', time: '13:30', format: 'Visio' },
  nadia: { date: 'Mercredi 9 décembre', time: '16:00', format: 'Visio' },
  julien: { date: 'Vendredi 11 décembre', time: '15:00', format: 'Présentiel' },
  manon: { date: 'Samedi 12 décembre', time: '12:00', format: 'Visio' },
  lucas: { date: 'Lundi 7 décembre', time: '09:00', format: 'Visio' },
  ines: { date: 'Mardi 8 décembre', time: '18:30', format: 'Visio' },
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

export type SpecGoal = { objective: string; done: number; total: number; unit: string; milestone: string; next: string; agreedOn?: string }

export const SPEC_GOALS: Record<string, SpecGoal> = {
  camille: { objective: 'Maintenir le rythme du parcours', done: 2, total: 4, unit: 'jalons validés', milestone: '4 jalons de parcours sur 4 mois', next: '5 jalons de parcours sur 5 mois', agreedOn: '12 nov. 2026' },
  marc: { objective: 'Reprendre le mouvement', done: 2, total: 3, unit: 'séances cette semaine', milestone: '3 séances/semaine sur 4 semaines', next: '4 séances/semaine sur 4 semaines', agreedOn: '28 nov. 2026' },
  nora: { objective: 'Des repas plus réguliers', done: 4, total: 5, unit: 'repas équilibrés', milestone: '5 repas équilibrés/semaine sur 4 semaines', next: '6 repas équilibrés/semaine sur 4 semaines', agreedOn: '24 nov. 2026' },
  elodie: { objective: 'Mieux dormir', done: 5, total: 7, unit: 'nuits régulières', milestone: '7 nuits régulières sur 14 jours', next: '10 nuits régulières sur 14 jours', agreedOn: '21 nov. 2026' },
  karim: { objective: 'Prioriser l’essentiel', done: 3, total: 4, unit: 'journées tenues', milestone: '4 journées tenues sur 4 jours', next: '5 journées tenues sur 5 jours', agreedOn: '30 nov. 2026' },
  helene: { objective: 'Moins de stress', done: 1, total: 2, unit: 'check-ins partagés', milestone: '2 check-ins partagés sur 2 semaines', next: '3 check-ins partagés sur 3 semaines' },
  thomas: { objective: 'Retrouver de la force utile', done: 1, total: 4, unit: 'séances de renforcement', milestone: '4 séances sur 4 semaines', next: '5 séances sur 5 semaines' },
  lea: { objective: 'Tenir une allure régulière', done: 2, total: 4, unit: 'sorties faciles', milestone: '4 sorties faciles sur 2 semaines', next: '5 sorties faciles sur 2 semaines' },
  sofiane: { objective: 'Reprendre une activité douce', done: 2, total: 3, unit: 'séances cette semaine', milestone: '3 séances sur 3 semaines', next: '4 séances sur 4 semaines' },
  claire: { objective: 'Stabiliser mes repas', done: 3, total: 5, unit: 'jours suivis', milestone: '5 jours suivis sur 7 jours', next: '6 jours suivis sur 7 jours' },
  hugo: { objective: 'Soutenir mes entraînements', done: 1, total: 3, unit: 'ravitaillements préparés', milestone: '3 ravitaillements sur 3 semaines', next: '4 ravitaillements sur 4 semaines' },
  salome: { objective: 'Retrouver un confort digestif', done: 2, total: 4, unit: 'repas notés', milestone: '4 repas notés sur 5 jours', next: '5 repas notés sur 5 jours' },
  nadia: { objective: 'Prioriser trois jours de suite', done: 2, total: 4, unit: 'journées claires', milestone: '4 journées claires sur 4 jours', next: '5 journées claires sur 5 jours' },
  julien: { objective: 'Protéger mes temps de focus', done: 1, total: 3, unit: 'blocs de focus', milestone: '3 blocs de focus par semaine', next: '4 blocs de focus par semaine' },
  manon: { objective: 'Poser une limite utile', done: 1, total: 2, unit: 'limites posées', milestone: '2 limites posées sur 2 semaines', next: '3 limites posées sur 3 semaines' },
  lucas: { objective: 'Stabiliser mes horaires de sommeil', done: 2, total: 5, unit: 'nuits régulières', milestone: '5 nuits régulières sur 7 jours', next: '6 nuits régulières sur 7 jours' },
  ines: { objective: 'Réguler la charge émotionnelle', done: 1, total: 4, unit: 'exercices pratiqués', milestone: '4 exercices sur 2 semaines', next: '5 exercices sur 2 semaines' },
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
  domainId?: SpecDomainId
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
  { id: 'n1', icon: 'calendar', title: 'Séance jeudi à 18:00', text: 'Mobilité & souffle avec Marc · visio, 35 min', action: 'session', coachId: 'marc', fresh: true },
  { id: 'n2', icon: 'chat', title: 'Nora a répondu', text: 'Votre déjeuner correspondait à vos repères. On en parle vendredi.', action: 'message', coachId: 'nora', fresh: true },
  { id: 'n3', icon: 'sparkle', title: 'Nouvelle mesure de sommeil', text: '7 h 40 cette nuit, au-dessus de votre moyenne des sept derniers jours.', action: 'ecosystem', fresh: false },
]

/* ------------------------------------------------------------
   Parcours EVOLIA — équipe attribuée, événements
   ------------------------------------------------------------ */

export const SPEC_EVOLIA_REFERENT: SpecCoach = {
  id: 'camille',
  domainId: 'mental',
  firstName: 'Camille',
  name: 'Camille Durand',
  role: 'Préparatrice mentale & gestion du stress · référente EVOLIA',
  photo: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=900&q=85&auto=format&fit=crop',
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

export type SpecEvent = { id: string; title: string; date: string; place: string; joined: boolean; mode: 'Visio' | 'Présentiel'; cover: string }

export const SPEC_EVOLIA_EVENTS: SpecEvent[] = [
  { id: 'ev1', title: 'Atelier sommeil & récupération', date: 'Jeu. 4 déc. · 18:00', place: 'Visio · 45 min', joined: true, mode: 'Visio', cover: 'https://images.unsplash.com/photo-1541781774459-bb2af2f05b55?w=640&q=80&auto=format&fit=crop' },
  { id: 'ev2', title: 'Café parcours · échange entre bénéficiaires', date: 'Mar. 9 déc. · 10:00', place: 'Paris 11e · 1 h', joined: true, mode: 'Présentiel', cover: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=640&q=80&auto=format&fit=crop' },
  { id: 'ev3', title: 'Reprendre confiance après une pause', date: 'Jeu. 11 déc. · 12:30', place: 'Visio · 1 h', joined: false, mode: 'Visio', cover: 'https://images.unsplash.com/photo-1521737604893-d14cc237f11d?w=640&q=80&auto=format&fit=crop' },
  { id: 'ev4', title: 'Mieux dormir en période de stress', date: 'Lun. 15 déc. · 19:00', place: 'Visio · 45 min', joined: false, mode: 'Visio', cover: 'https://images.unsplash.com/photo-1499209974431-9dddcece7f88?w=640&q=80&auto=format&fit=crop' },
]

/* Carnet d’évolution — partagé entre l’accueil et Messages */
export type CarnetNote = {
  id: string
  date: string
  domain: SpecDomainId
  text: string
  summary?: string[]
  transcription?: boolean
  source?: 'voice' | 'manual'
}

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
export function specActiveCoaches(
  goals: string[],
  extraIds: string[],
  program = false,
  overrides: Record<string, string> = {},
): SpecActiveCoach[] {
  if (program) {
    return SPEC_EVOLIA_TEAM.map(member => ({ coach: member.coach, domainId: member.coach.domainId, secondary: !member.referent }))
  }
  const domains = goals.filter((goal): goal is SpecDomainId => SPEC_DOMAINS.some(domain => domain.id === goal))
  const registry = [...Object.values(SPEC_COACHES), ...SPEC_EXTRA_COACHES, SPEC_EVOLIA_REFERENT]
  const primary: SpecActiveCoach[] = domains.map(domainId => ({
    coach: registry.find(coach => coach.id === overrides[domainId]) ?? coachFor(domainId),
    domainId,
    secondary: false,
  }))
  const seen = new Set(primary.map(item => item.coach.id))
  const extras: SpecActiveCoach[] = extraIds
    .map(id => registry.find(coach => coach.id === id))
    .filter((coach): coach is SpecCoach => Boolean(coach) && !seen.has(coach!.id))
    .map(coach => {
      seen.add(coach.id)
      return { coach, domainId: coach.domainId, secondary: true }
    })
  return [...primary, ...extras]
}

export function specActiveDomains(active: SpecActiveCoach[]): SpecDomainId[] {
  return SPEC_DOMAINS.map(domain => domain.id).filter(id => active.some(item => item.domainId === id))
}
