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
