import type { DomainState } from '../types/evol'

/* Copie fonctionnelle partagée par les parcours Classique, Evolia et Coach.
   Les libellés structurants sont centralisés ici ; les données métier restent
   dans src/spec/data.ts. */

export const GLOBAL_MESSAGES = [
  'Vous évoluez, à votre rythme.',
  'Chaque petit pas compte, même les plus discrets.',
  'Votre écosystème grandit avec vous.',
]

export const STATE_MESSAGES: Record<'calm' | 'paused' | 'resume', string[]> = {
  calm: [
    'Un parcours n’est jamais une ligne droite. Votre [domaine] vous attend, à votre rythme.',
    'Les pauses font partie du chemin. Ce que vous avez construit reste là.',
    'Une seule minute suffit pour reprendre.',
  ],
  paused: [
    'Prendre du recul, c’est aussi avancer. Votre acquis en [domaine] est intact.',
    'Quand vous le voudrez, [coach] sera ravi(e) de reprendre avec vous.',
    'Chaque belle trajectoire a ses creux. Vous gardez tout ce que vous avez appris.',
  ],
  resume: [
    'Content de vous revoir. On reprend en douceur, une petite étape à la fois.',
    'Ce retour compte autant que le départ.',
  ],
}

export function dailyPhrase(seed = 0): string {
  return GLOBAL_MESSAGES[Math.abs(seed) % GLOBAL_MESSAGES.length]
}

export function stateMessage(
  state: DomainState,
  domainLabel: string,
  coachName: string,
  seed = 0,
): string | null {
  if (state === 'active') return null
  const key = state === 'paused' ? 'paused' : state === 'resume' ? 'resume' : 'calm'
  const bank = STATE_MESSAGES[key]
  return bank[Math.abs(seed) % bank.length]
    .split('[domaine]').join(domainLabel)
    .split('[coach]').join(coachName)
}

export const messages = {
  common: {
    hello: 'Bonjour',
    notifications: 'Notifications',
    close: 'Fermer',
    seeAll: 'Tout voir',
    today: 'Aujourd’hui',
    tomorrow: 'Demain',
    threeDays: 'Dans les 3 jours',
    estimate: 'Estimation',
    manual: 'Saisie manuelle',
  },
  home: {
    nextSession: 'PROCHAINE SÉANCE',
    join: 'Rejoindre la visio',
    place: 'Voir le lieu',
    noSession: 'Aucune séance planifiée pour le moment.',
    journal: 'Carnet d’évolution',
    record: 'Enregistrer une note vocale',
    finish: 'Terminer',
    transcribing: 'EVA transcrit votre note…',
    shareCoach: 'Partager à mon coach',
    testimonials: 'Retours d’expérience',
    randomQuote: 'Citation aléatoire',
    newQuote: 'Nouvelle citation',
    undo: 'Annuler',
    noteSaved: 'Note enregistrée dans votre carnet.',
    noteRemoved: 'Note retirée du carnet.',
    savedToast: 'Saisie enregistrée · radar et coachs à jour.',
  },
  ecosystem: {
    kicker: 'ÉCOSYSTÈME',
    explore: 'Explorer',
    coaches: 'Vos coachs',
    team: 'L’équipe EVOLIA',
    radar: 'RADAR DE VIE',
    goals: 'Objectifs',
    data: 'Données & Sources',
    coach: 'Suivi Coach',
    advance: '+ Enregistrer une avancée',
    dossier: 'Dossier complet',
    message: 'Message',
    photoMeal: 'Photo plat IA',
    photoNote: 'Photo supprimée après analyse. Seules les valeurs estimées sont conservées.',
    empty: 'Votre équipe est encore vide.',
    chooseCoach: 'Choisir mon premier coach',
    vertexHint: 'Touchez un sommet pour mettre à jour la carte du coach.',
    noSelection: 'Sélectionnez un coach pour ouvrir son suivi.',
    connected: 'Synchronisé',
    manual: 'Manuel',
    lastAdvice: 'Dernière consigne',
    nextSession: 'PROCHAINE SÉANCE',
    toPlan: 'À planifier avec votre coach',
    acq: 'Acquis',
    momentum: 'Élan',
    goalAgreement: (name: string, date?: string) => date
      ? `Convenu avec ${name} · ${date}`
      : `Convenu avec ${name} lors du premier bilan`,
  },
  dossier: {
    kicker: 'DOSSIER COMPLET',
    title: 'Objectifs convenus ensemble',
    intro: 'Ces objectifs et paliers ont été définis d’un commun accord avec votre coach. Ils restent ajustables à chaque point partagé.',
    agreement: 'Accord coach · élève',
    goal: 'OBJECTIF PARTAGÉ',
    next: 'PROCHAIN PALIER',
    milestones: 'Paliers convenus',
    history: 'Historique partagé',
    reports: 'Comptes-rendus partagés',
    open: 'Ouvrir le dossier complet',
    back: 'Retour à la fiche coach',
    adjust: 'Demander un ajustement',
  },
  program: {
    accessKicker: 'ACCÈS PAR INVITATION',
    accessTitle: 'Votre code d’invitation.',
    codeLabel: 'Code d’invitation',
    open: 'Ouvrir mon parcours',
    welcome: 'BIENVENUE DANS VOTRE PARCOURS',
    welcomeTitle: 'Votre parcours Evolia commence ici.',
    firstBilan: '1ER BILAN PLANIFIÉ',
    interlocutors: 'Mes interlocuteurs et ce qu’ils voient',
    enter: 'Ouvrir mon espace',
    months: (months: number) => `PARCOURS ${months} MOIS`,
  },
  messages: {
    title: 'Messages',
    sla: 'Répond habituellement sous 24h · Hors urgence',
    report: 'Signaler la conversation',
    block: 'Bloquer ce contact',
    reportDone: 'Signalement transmis à l’équipe EVOL.',
    blockDone: 'Contact bloqué. Vous pouvez le débloquer depuis vos réglages.',
    privacy: 'Messages privés · échanges chiffrés de bout en bout',
  },
  coach: {
    dossier: 'DOSSIER COACHÉ',
    ficheTab: 'Fiche J-24h & Données',
    notesTab: 'Notes privées chiffrées & Compte-rendu partagé',
  },
} as const
