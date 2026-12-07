/* ============================================================
   EXPLORER — 12 profils coaches
   Données fictives, toutes disciplines sportives.
   Coordonnées géographiques réelles (Leaflet / OpenStreetMap).
   ============================================================ */

export type XPFormat = 'visio' | 'presentiel' | 'appel'

export type XPCategory =
  | 'Course'
  | 'Force'
  | 'Mobilité'
  | 'Yoga'
  | 'Natation'
  | 'Boxe'
  | 'Danse'

export type XPReview = { text: string; author: string }

export type XPSeed = {
  id: string
  firstName: string
  lastName: string
  age: number
  city: string
  district?: string
  role: string
  category: XPCategory
  price: number
  rating: number
  reviews: number
  bio: string
  reviewList: XPReview[]
  photo: string
  hue: string
  lat: number
  lng: number
  formats: XPFormat[]
  tags: string[]
  available: boolean
  slots: { date: string; time: string }[]
}

export const XP_CATEGORIES: XPCategory[] = [
  'Course',
  'Force',
  'Mobilité',
  'Yoga',
  'Natation',
  'Boxe',
  'Danse',
]

const photo = (id: string) =>
  `https://images.unsplash.com/${id}?w=600&h=600&crop=faces&q=80&auto=format&fit=crop`

export const XP_SEEDS: XPSeed[] = [
  {
    id: 'camille',
    firstName: 'Camille',
    lastName: 'Renard',
    age: 34,
    city: 'Lyon',
    district: '6e',
    role: 'Course à pied & respiration',
    tags: ['Course', 'Respiration'],
    category: 'Course',
    price: 55,
    rating: 4.9,
    reviews: 127,
    bio: "Ancienne coureuse de demi-fond, j’accompagne les retours à la course après une longue pause. On travaille d’abord le souffle et l’allure, puis la distance, sans forcer.",
    reviewList: [
      { text: "J’ai repris la course après deux ans d’arrêt. Camille m’a fait commencer par de la marche rapide et des séances très courtes. Aujourd’hui je cours 40 minutes sans m’arrêter.", author: 'Pauline, 36 ans' },
      { text: "Elle explique pourquoi on fait chaque exercice, ce qui change tout pour moi. Aucune séance ne m’a mise en échec.", author: 'Mehdi, 41 ans' },
    ],
    photo: photo('photo-1494790108377-be9c29b29330'),
    hue: '152',
    lat: 45.764,
    lng: 4.8357,
    formats: ['visio', 'presentiel', 'appel'],
    available: true,
    slots: [
      { date: '2026-06-09', time: '18:30' },
      { date: '2026-06-11', time: '07:30' },
      { date: '2026-06-13', time: '10:00' },
    ],
  },
  {
    id: 'sofiane',
    firstName: 'Sofiane',
    lastName: 'Benali',
    age: 29,
    city: 'Paris',
    district: '11e',
    role: 'Force & mobilité',
    tags: ['Force', 'Mobilité'],
    category: 'Force',
    price: 65,
    rating: 4.8,
    reviews: 94,
    bio: "Coach en salle depuis six ans, spécialisé dans le renforcement sans matériel et la mobilité des épaules. Mes séances tiennent dans un appartement et ne demandent que 30 minutes.",
    reviewList: [
      { text: "Je travaille assis toute la journée et j’avais mal entre les omoplates. Sofiane m’a donné trois exercices de mobilité et deux de renforcement. En un mois, la gêne a disparu.", author: 'Thomas, 33 ans' },
      { text: "Les séances sont courtes et intenses, mais il adapte toujours quand je suis fatigué. Je n’ai jamais eu l’impression de devoir performer.", author: 'Inès, 28 ans' },
    ],
    photo: photo('photo-1506794778202-cad84cf45f1d'),
    hue: '24',
    lat: 48.859,
    lng: 2.3765,
    formats: ['presentiel', 'visio'],
    available: true,
    slots: [
      { date: '2026-06-10', time: '12:30' },
      { date: '2026-06-12', time: '18:00' },
      { date: '2026-06-14', time: '09:00' },
    ],
  },
  {
    id: 'elodie-marchand',
    firstName: 'Élodie',
    lastName: 'Marchand',
    age: 38,
    city: 'Bordeaux',
    role: 'Yoga & mobilité douce',
    tags: ['Yoga', 'Dos'],
    category: 'Yoga',
    price: 50,
    rating: 4.9,
    reviews: 143,
    bio: "Professeure de yoga depuis douze ans, formée en hatha et yoga du dos. Je propose des séances lentes, accessibles aux débutants et aux personnes qui reprennent après une blessure.",
    reviewList: [
      { text: "Je n’avais jamais fait de yoga et j’avais peur de ne pas suivre. Élodie donne des variantes pour chaque posture et on avance vraiment à son rythme.", author: 'Claire, 45 ans' },
      { text: "Mes douleurs lombaires se sont calmées en trois semaines. Je fais dix minutes le matin, c’est devenu un réflexe.", author: 'Julien, 39 ans' },
    ],
    photo: photo('photo-1544005313-94ddf0286df2'),
    hue: '268',
    lat: 44.8378,
    lng: -0.5792,
    formats: ['presentiel', 'visio'],
    available: true,
    slots: [
      { date: '2026-06-09', time: '10:00' },
      { date: '2026-06-11', time: '17:30' },
      { date: '2026-06-13', time: '09:30' },
    ],
  },
  {
    id: 'thomas-lefevre',
    firstName: 'Thomas',
    lastName: 'Lefèvre',
    age: 41,
    city: 'Nantes',
    role: 'Endurance & préparation physique',
    tags: ['Endurance', 'Préparation'],
    category: 'Course',
    price: 60,
    rating: 4.8,
    reviews: 118,
    bio: "Préparateur physique pour coureurs et cyclistes amateurs. Je construis des plans progressifs autour de votre emploi du temps, avec une séance clé par semaine et beaucoup de récupération.",
    reviewList: [
      { text: "Thomas m’a préparée pour mon premier semi. Le plan était réaliste, avec les semaines chargées de mon travail prises en compte. Je l’ai terminé sans blessure.", author: 'Sarah, 34 ans' },
      { text: "Il m’a fait ralentir pour mieux progresser. Contre-intuitif au début, mais mes chronos ont baissé et je dors mieux.", author: 'Antoine, 42 ans' },
    ],
    photo: photo('photo-1507003211169-0a1dd7228f2d'),
    hue: '208',
    lat: 47.2184,
    lng: -1.5536,
    formats: ['visio', 'presentiel'],
    available: true,
    slots: [
      { date: '2026-06-10', time: '07:00' },
      { date: '2026-06-12', time: '12:00' },
      { date: '2026-06-14', time: '10:30' },
    ],
  },
  {
    id: 'nadia-haddad',
    firstName: 'Nadia',
    lastName: 'Haddad',
    age: 27,
    city: 'Lille',
    role: 'Renforcement & post-partum',
    tags: ['Renforcement', 'Post-partum'],
    category: 'Force',
    price: 45,
    rating: 5.0,
    reviews: 76,
    bio: "Coach certifiée en renforcement féminin, formée à l’accompagnement post-partum. Je travaille le gainage profond, le dos et la confiance dans le corps, sans objectif de poids.",
    reviewList: [
      { text: "Après ma grossesse, je ne savais pas par où commencer. Nadia a commencé par la respiration et le plancher pelvien, puis on a ajouté du renforcement. Je me sens solide.", author: 'Amélie, 31 ans' },
      { text: "Aucun discours culpabilisant. Elle s’adapte aux nuits courtes et aux semaines compliquées, et ça me permet de tenir.", author: 'Lila, 29 ans' },
    ],
    photo: photo('photo-1534528741775-53994a69daeb'),
    hue: '330',
    lat: 50.6292,
    lng: 3.0573,
    formats: ['presentiel', 'visio'],
    available: false,
    slots: [
      { date: '2026-06-16', time: '17:00' },
      { date: '2026-06-18', time: '12:30' },
      { date: '2026-06-20', time: '11:00' },
    ],
  },
  {
    id: 'julien-moreau',
    firstName: 'Julien',
    lastName: 'Moreau',
    age: 36,
    city: 'Toulouse',
    role: 'Trail & entraînement en plein air',
    tags: ['Trail', 'Plein air'],
    category: 'Course',
    price: 50,
    rating: 4.7,
    reviews: 61,
    bio: "Traileur et coach, je fais découvrir les sentiers autour de Toulouse. Les séances mélangent côtes, marche active et technique de descente, avec un groupe limité à six personnes.",
    reviewList: [
      { text: "Je partais de zéro en trail. Julien a rendu les sorties accessibles, avec des pauses et un rythme de groupe vraiment bienveillant.", author: 'Marc, 44 ans' },
      { text: "Les conseils de descente m’ont fait gagner en confiance. Je ne regarde plus mes pieds en permanence.", author: 'Élise, 32 ans' },
    ],
    photo: photo('photo-1500648767791-00dcc994a43e'),
    hue: '192',
    lat: 43.6047,
    lng: 1.4442,
    formats: ['presentiel'],
    available: true,
    slots: [
      { date: '2026-06-10', time: '18:30' },
      { date: '2026-06-13', time: '08:30' },
      { date: '2026-06-14', time: '09:30' },
    ],
  },
  {
    id: 'marine-dubois',
    firstName: 'Marine',
    lastName: 'Dubois',
    age: 31,
    city: 'Marseille',
    role: 'Natation & respiration',
    tags: ['Natation', 'Respiration'],
    category: 'Natation',
    price: 55,
    rating: 4.9,
    reviews: 88,
    bio: "Maître-nageuse et coach en natation, je travaille le crawl et la respiration en eau libre. Séances en piscine ou en mer, selon la saison, en individuel ou en petit groupe.",
    reviewList: [
      { text: "Je nageais avec la tête hors de l’eau et je m’épuisais. Marine m’a appris à souffler sous l’eau, et j’enchaîne maintenant 1 000 mètres sans pause.", author: 'Hugo, 38 ans' },
      { text: "Très attentive à la sécurité en mer. On progresse sans se mettre en danger, même quand la mer est agitée.", author: 'Nora, 35 ans' },
    ],
    photo: photo('photo-1527980965255-d3b416303d12'),
    hue: '198',
    lat: 43.2965,
    lng: 5.3698,
    formats: ['presentiel', 'appel'],
    available: true,
    slots: [
      { date: '2026-06-09', time: '08:00' },
      { date: '2026-06-12', time: '17:00' },
      { date: '2026-06-14', time: '11:00' },
    ],
  },
  {
    id: 'karim-ziani',
    firstName: 'Karim',
    lastName: 'Ziani',
    age: 33,
    city: 'Paris',
    district: '15e',
    role: 'Boxe & conditionnement',
    tags: ['Boxe', 'Conditionnement'],
    category: 'Boxe',
    price: 60,
    rating: 4.8,
    reviews: 102,
    bio: "Coach de boxe anglaise, je propose des séances de technique et de cardio sans contact obligatoire. Le travail du pied, la respiration et la précision comptent plus que la force.",
    reviewList: [
      { text: "Je voulais évacuer le stress sans prendre de coups. Karim a construit des séances de sac et de corde, très techniques. Je sors vidé mais content.", author: 'Samir, 30 ans' },
      { text: "Il corrige les détails de garde et de respiration. En deux mois, je tiens trois reprises sans être essoufflée.", author: 'Léa, 27 ans' },
    ],
    photo: photo('photo-1552058544-f2b08422138a'),
    hue: '12',
    lat: 48.8427,
    lng: 2.293,
    formats: ['presentiel', 'appel'],
    available: true,
    slots: [
      { date: '2026-06-10', time: '19:00' },
      { date: '2026-06-12', time: '07:30' },
      { date: '2026-06-13', time: '18:00' },
    ],
  },
  {
    id: 'claire-fontaine',
    firstName: 'Claire',
    lastName: 'Fontaine',
    age: 44,
    city: 'Strasbourg',
    role: 'Dos & périnatalité',
    tags: ['Dos', 'Périnatalité'],
    category: 'Mobilité',
    price: 70,
    rating: 4.9,
    reviews: 134,
    bio: "Kinésithérapeute de formation, je reçois les femmes enceintes et les jeunes parents, ainsi que les personnes qui souffrent du dos au travail. Chaque séance est adaptée à la phase que vous traversez.",
    reviewList: [
      { text: "Claire m’a suivie pendant ma grossesse avec des exercices très précis pour le dos. J’ai eu beaucoup moins de douleurs au troisième trimestre.", author: 'Anne, 37 ans' },
      { text: "Après l’accouchement, elle m’a aidée à reprendre confiance dans mon corps, sans jamais brusquer. Un vrai accompagnement de fond.", author: 'Marion, 40 ans' },
    ],
    photo: photo('photo-1580489944761-15a19d654956'),
    hue: '282',
    lat: 48.5734,
    lng: 7.7521,
    formats: ['presentiel', 'visio'],
    available: true,
    slots: [
      { date: '2026-06-09', time: '14:00' },
      { date: '2026-06-11', time: '09:00' },
      { date: '2026-06-15', time: '12:00' },
    ],
  },
  {
    id: 'patrick-girard',
    firstName: 'Patrick',
    lastName: 'Girard',
    age: 52,
    city: 'Nice',
    role: 'Marche & reprise en douceur',
    tags: ['Marche', 'Équilibre'],
    category: 'Mobilité',
    price: 45,
    rating: 4.8,
    reviews: 57,
    bio: "Coach spécialisé dans la reprise d’activité après 50 ans. Je propose de la marche progressive, des exercices d’équilibre et du renforcement léger, en bord de mer ou à domicile.",
    reviewList: [
      { text: "Patrick m’a fait reprendre la marche après mon opération du genou. Il a augmenté la durée très progressivement et m’a rassurée à chaque étape.", author: 'Françoise, 61 ans' },
      { text: "Les exercices d’équilibre ont changé mon quotidien. Je monte les escaliers sans appréhension.", author: 'Michel, 58 ans' },
    ],
    photo: photo('photo-1560250097-0b93528c311a'),
    hue: '40',
    lat: 43.7102,
    lng: 7.262,
    formats: ['presentiel', 'visio'],
    available: false,
    slots: [
      { date: '2026-06-17', time: '09:30' },
      { date: '2026-06-19', time: '15:00' },
      { date: '2026-06-21', time: '10:00' },
    ],
  },
  {
    id: 'laura-meunier',
    firstName: 'Laura',
    lastName: 'Meunier',
    age: 30,
    city: 'Rennes',
    role: 'Danse & mobilité',
    tags: ['Danse', 'Mobilité'],
    category: 'Danse',
    price: 55,
    rating: 4.9,
    reviews: 69,
    bio: "Danseuse et professeure, je travaille la mobilité, la coordination et la posture à travers des enchaînements simples. Aucun niveau requis, seulement de la place pour bouger.",
    reviewList: [
      { text: "Je cherchais une activité douce qui ne ressemble pas à du sport. Les séances de Laura sont ludiques et je me surprends à retenir les chorégraphies.", author: 'Chloé, 26 ans' },
      { text: "Elle m’a aidé à dénouer mes hanches et à mieux me tenir. Je danse aussi mieux depuis.", author: 'Baptiste, 34 ans' },
    ],
    photo: photo('photo-1531123897727-8f129e1688ce'),
    hue: '310',
    lat: 48.1173,
    lng: -1.6778,
    formats: ['presentiel', 'visio'],
    available: true,
    slots: [
      { date: '2026-06-09', time: '18:00' },
      { date: '2026-06-11', time: '19:00' },
      { date: '2026-06-13', time: '10:30' },
    ],
  },
  {
    id: 'vincent-roy',
    firstName: 'Vincent',
    lastName: 'Roy',
    age: 39,
    city: 'Paris',
    district: 'La Défense',
    role: 'Performance & récupération',
    tags: ['Performance', 'Récupération'],
    category: 'Force',
    price: 90,
    rating: 4.7,
    reviews: 48,
    bio: "Coach de dirigeants, je travaille l’énergie et la récupération autour de journées chargées. Séances tôt le matin ou à la pause déjeuner, avec un suivi simple du sommeil et de la charge.",
    reviewList: [
      { text: "Vincent a construit un programme de 25 minutes que je peux tenir entre deux réunions. Je ne suis plus en dette de sommeil le vendredi.", author: 'Laurent, 45 ans' },
      { text: "Il ne parle pas de performance à tout prix. Il m’a surtout appris à récupérer et à m’arrêter à temps.", author: 'Sophie, 41 ans' },
    ],
    photo: photo('photo-1472099645785-5658abf4ff4e'),
    hue: '220',
    lat: 48.8918,
    lng: 2.2383,
    formats: ['visio', 'appel'],
    available: false,
    slots: [
      { date: '2026-06-16', time: '07:00' },
      { date: '2026-06-18', time: '08:00' },
      { date: '2026-06-22', time: '07:30' },
    ],
  },
]

/* Position de démonstration de l'élève : Paris 11e. */
export const XP_USER = { lat: 48.8625, lng: 2.3710, label: 'Paris 11e' }

/* Distance à vol d'oiseau, en kilomètres. */
export function kmBetween(lat1: number, lng1: number, lat2: number, lng2: number) {
  const rad = (d: number) => (d * Math.PI) / 180
  const dLat = rad(lat2 - lat1)
  const dLng = rad(lng2 - lng1)
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}
