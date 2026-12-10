import { XP_CATEGORIES, type XPCategory, type XPReview } from './xpCoaches'

/* ============================================================
   FICHE COACH — contenus courts
   Programmes, offre découverte et avis : données fictives.
   ============================================================ */

export type XPProgram = {
  id: string
  name: string
  duration: string
  price: number
}

export type XPFreeLevel = {
  step: string
  title: string
  meta: string
  tag: string
}

export type XPFreebie = {
  content: XPFreeLevel
  plan: XPFreeLevel
  session: XPFreeLevel
  limit: string
}

export type XPStudentReview = {
  name: string
  age: number | null
  text: string
  photo: string
  rating: number
  date: string
}

const portrait = (id: string) =>
  `https://images.unsplash.com/${id}?w=160&h=160&crop=faces&fit=crop&q=75&auto=format`

const REVIEW_DATES = ['12 novembre', '28 octobre', '9 octobre', '21 septembre', '3 septembre', '17 août']

/* Douze visages d'élèves, réutilisés d'un coach à l'autre. */
const STUDENTS = [
  'photo-1438761681033-6461ffad8d80',
  'photo-1500648767791-00dcc994a43e',
  'photo-1534528741775-53994a69daeb',
  'photo-1507003211169-0a1dd7228f2d',
  'photo-1544005313-94ddf0286df2',
  'photo-1524504388940-b1c1722653e1',
  'photo-1517841905240-472988babdf9',
  'photo-1519085360753-af0119f7cbe7',
  'photo-1489424731084-a5d8b219a5bb',
  'photo-1472099645785-5658abf4ff4e',
  'photo-1546525848-3ce03ca516f6',
  'photo-1552058544-f2b08422138a',
]

type ProgramBlueprint = { name: string; duration: string; factor: number }

const PROGRAM_BLUEPRINTS: Record<XPCategory, ProgramBlueprint[]> = {
  Course: [
    { name: 'Sortie guidée', duration: '1 h', factor: 1 },
    { name: 'Plan 6 semaines', duration: '6 sem.', factor: 3.6 },
    { name: 'Pack 5 sorties', duration: '5 × 1 h', factor: 4.4 },
    { name: 'Analyse de foulée', duration: '45 min', factor: 1.2 },
    { name: 'Suivi mensuel', duration: '1 mois', factor: 3.2 },
  ],
  Force: [
    { name: 'Séance individuelle', duration: '1 h', factor: 1 },
    { name: 'Programme 4 semaines', duration: '4 sem.', factor: 3.4 },
    { name: 'Pack 5 séances', duration: '5 × 1 h', factor: 4.3 },
    { name: 'Bilan posture', duration: '45 min', factor: 1.1 },
    { name: 'Suivi mensuel', duration: '1 mois', factor: 3 },
  ],
  Mobilité: [
    { name: 'Séance mobilité', duration: '45 min', factor: 1 },
    { name: 'Programme dos 4 semaines', duration: '4 sem.', factor: 3.2 },
    { name: 'Pack 5 séances', duration: '5 × 45 min', factor: 4 },
    { name: 'Bilan articulaire', duration: '30 min', factor: 0.8 },
    { name: 'Suivi mensuel', duration: '1 mois', factor: 2.8 },
  ],
  Yoga: [
    { name: 'Cours particulier', duration: '1 h', factor: 1 },
    { name: 'Programme respiration', duration: '4 sem.', factor: 3 },
    { name: 'Pack 5 cours', duration: '5 × 1 h', factor: 4.2 },
    { name: 'Atelier du soir', duration: '45 min', factor: 0.9 },
    { name: 'Suivi mensuel', duration: '1 mois', factor: 2.6 },
  ],
  Natation: [
    { name: 'Séance en bassin', duration: '1 h', factor: 1 },
    { name: 'Programme 6 semaines', duration: '6 sem.', factor: 3.8 },
    { name: 'Pack 5 séances', duration: '5 × 1 h', factor: 4.5 },
    { name: 'Analyse de nage', duration: '45 min', factor: 1.2 },
    { name: 'Suivi mensuel', duration: '1 mois', factor: 3.2 },
  ],
  Boxe: [
    { name: 'Séance technique', duration: '1 h', factor: 1 },
    { name: 'Programme 4 semaines', duration: '4 sem.', factor: 3.3 },
    { name: 'Pack 5 séances', duration: '5 × 1 h', factor: 4.2 },
    { name: 'Atelier cardio', duration: '45 min', factor: 0.9 },
    { name: 'Suivi mensuel', duration: '1 mois', factor: 2.8 },
  ],
  Danse: [
    { name: 'Cours particulier', duration: '1 h', factor: 1 },
    { name: 'Programme 4 semaines', duration: '4 sem.', factor: 3.2 },
    { name: 'Pack 5 cours', duration: '5 × 1 h', factor: 4.1 },
    { name: 'Atelier chorégraphie', duration: '1 h 30', factor: 1.4 },
    { name: 'Suivi mensuel', duration: '1 mois', factor: 2.7 },
  ],
}

/* Une progression en trois niveaux : contenu, plan, puis séance payante.
   Chaque niveau est volontairement partiel pour donner envie du suivant. */
const FREE_CONTENT: Record<XPCategory, { title: string; meta: string }> = {
  Course: { title: 'Échauffement course', meta: 'Extrait de 3 min sur 8' },
  Force: { title: 'Mobilité épaules', meta: 'Extrait de 3 min sur 6' },
  Mobilité: { title: 'Routine dos du matin', meta: 'Extrait de 3 min sur 8' },
  Yoga: { title: 'Respiration du soir', meta: 'Extrait de 3 min sur 8' },
  Natation: { title: 'Respiration en crawl', meta: 'Extrait de 2 min sur 6' },
  Boxe: { title: 'Garde et appuis', meta: 'Extrait de 3 min sur 7' },
  Danse: { title: 'Rythme et appuis', meta: 'Extrait de 2 min sur 6' },
}

type ExtraReview = { name: string; age: number; text: string }

const EXTRA_REVIEWS: Record<XPCategory, ExtraReview[]> = {
  Course: [
    { name: 'Nadia', age: 39, text: 'Le plan de six semaines m’a remise en route sans douleur. Je cours trois fois par semaine et je sais pourquoi.' },
    { name: 'Hugo', age: 27, text: 'Des sorties courtes, un vrai rythme, aucun discours culpabilisant. J’ai enfin tenu un mois complet.' },
  ],
  Force: [
    { name: 'Sarah', age: 35, text: 'Des séances de 30 minutes que je case le midi. La charge monte sans que mon dos proteste.' },
    { name: 'Yanis', age: 31, text: 'Chaque position est vérifiée avant d’ajouter du poids. C’est rassurant quand on reprend.' },
  ],
  Mobilité: [
    { name: 'Claire', age: 47, text: 'Les exercices du matin ont débloqué mes cervicales en deux semaines. Je les fais encore chaque jour.' },
    { name: 'Bruno', age: 52, text: 'Tout est adapté quand mon genou tire. Aucune séance ne ressemble à la précédente.' },
  ],
  Yoga: [
    { name: 'Ana', age: 29, text: 'Je débute et je ne me sens jamais jugée. Les consignes sont précises, la voix posée.' },
    { name: 'Julien', age: 38, text: 'Vingt minutes le soir suffisent à faire redescendre la journée. Je dors mieux depuis un mois.' },
  ],
  Natation: [
    { name: 'Sofia', age: 33, text: 'J’avais peur du grand bain. En quatre séances, je traverse le bassin sans m’arrêter.' },
    { name: 'Marc', age: 45, text: 'L’analyse de nage est très concrète : deux corrections et mon souffle tient sur 100 mètres.' },
  ],
  Boxe: [
    { name: 'Nadia', age: 30, text: 'Aucun contact, beaucoup de technique, et une vraie décharge de stress en fin de journée.' },
    { name: 'Théo', age: 24, text: 'La garde et les appuis sont corrigés à chaque round. Je progresse plus vite qu’en cours collectif.' },
  ],
  Danse: [
    { name: 'Lina', age: 27, text: 'On part de ce que je sais faire et on construit une chorégraphie qui me ressemble.' },
    { name: 'Alex', age: 34, text: 'Des séances gaies et exigeantes. Je suis venu pour bouger, je reste pour le plaisir.' },
  ],
}

function roundPrice(value: number) {
  return Math.max(5, Math.round(value / 5) * 5)
}

export function coachPrograms(category: XPCategory, price: number): XPProgram[] {
  return PROGRAM_BLUEPRINTS[category].map((program, index) => ({
    id: `${category}-${index}`,
    name: program.name,
    duration: program.duration,
    price: roundPrice(price * program.factor),
  }))
}

export function coachFreebie(category: XPCategory, price: number): XPFreebie {
  const content = FREE_CONTENT[category]
  return {
    content: { step: '01', title: content.title, meta: content.meta, tag: 'Offert' },
    plan: {
      step: '02',
      title: 'Mini-plan 7 jours',
      meta: 'Bilan de 15 min pour le personnaliser',
      tag: 'Offert',
    },
    session: {
      step: '03',
      title: 'Première séance',
      meta: 'Exécuter et ajuster le plan',
      tag: `${price} €`,
    },
    limit: '1 contenu et 1 plan offerts.',
  }
}

function parseAuthor(author: string): { name: string; age: number | null } {
  const match = author.match(/^(.+?),\s*(\d{2})\s*ans?/)
  if (!match) return { name: author, age: null }
  return { name: match[1].trim(), age: Number(match[2]) }
}

/* Les avis sont stables : les mêmes visages reviennent pour un coach donné. */
export function coachReviews(category: XPCategory, seed: XPReview[]): XPStudentReview[] {
  const base = Math.max(0, XP_CATEGORIES.indexOf(category)) * 2
  const authored = seed.map((review, index) => {
    const parsed = parseAuthor(review.author)
    return {
      ...parsed,
      text: review.text,
      photo: portrait(STUDENTS[(base + 2 + index) % STUDENTS.length]),
      rating: index % 3 === 1 ? 4 : 5,
      date: REVIEW_DATES[(base + index) % REVIEW_DATES.length],
    }
  })
  const extra = EXTRA_REVIEWS[category].map((review, index) => ({
    ...review,
    photo: portrait(STUDENTS[(base + index) % STUDENTS.length]),
    rating: index % 3 === 1 ? 4 : 5,
    date: REVIEW_DATES[(base + authored.length + index) % REVIEW_DATES.length],
  }))
  return [...authored, ...extra]
}
