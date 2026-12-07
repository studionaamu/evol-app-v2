/* Textes visibles du parcours coaché — source unique.
   Les écrans ne doivent plus contenir de copie en dur.
   Ton : vouvoiement, chaleureux, simple, casse phrase. */

export type LegalDocId = 'terms' | 'privacy' | 'mentions' | 'support'

export const strings = {
  common: {
    back: 'Retour',
    close: 'Fermer',
    continue: 'Continuer',
    later: 'Plus tard',
    read: 'Lire',
    home: 'Accueil',
  },
  login: {
    tagline: 'votre évolution, vos succès',
    apple: 'Continuer avec Apple',
    google: 'Continuer avec Google',
    email: 'Continuer avec une adresse e-mail',
    emailPlaceholder: 'prenom@exemple.com',
    emailContinue: 'Continuer par e-mail',
    emailInvalid: 'Saisissez une adresse e-mail valide.',
    legalPrefix: 'En continuant, vous acceptez nos',
    terms: 'conditions générales d’utilisation',
    legalJoin: 'et notre',
    privacy: 'politique de confidentialité',
    coach: 'Vous êtes coach ?',
    program: 'Le programme EVOLIA',
  },
  onboarding: {
    step: (current: number, total: number) => `Étape ${current} sur ${total}`,
    goals: {
      kicker: 'Vos domaines prioritaires',
      title: 'Par où voulez-vous commencer ?',
      intro: 'Choisissez de 1 à 3 domaines. Pour chacun, un objectif suffit pour dessiner votre point de départ.',
      objectiveLabel: 'Votre objectif en premier',
      descriptions: {
        sport: 'Bouger, récupérer, retrouver de l’aisance.',
        nutrition: 'Manger avec équilibre, sans interdit.',
        mental: 'Stress, clarté et sommeil.',
        organisation: 'Prioriser, alléger, tenir vos journées.',
      } as Record<'sport' | 'nutrition' | 'mental' | 'organisation', string>,
      count: (count: number) => `${count} / 3 domaines sélectionnés`,
      ctaEmpty: 'Choisissez au moins un domaine',
      ctaObjective: 'Choisissez un objectif par domaine',
      cta: 'Continuer',
      skip: 'Passer cette étape',
    },
    sources: {
      kicker: 'Vos sources de données',
      title: 'Vos données, sans effort.',
      intro: 'Pour chaque domaine, choisissez si vos données arrivent automatiquement ou si vous préférez les saisir vous-même. Vous pourrez changer d’avis à tout moment.',
      connect: 'Connecter',
      manual: 'Je saisirai moi-même',
      default: 'Par défaut',
      connectNote: 'La connexion guidée s’ouvrira depuis vos réglages, avec votre accord.',
      foot: 'Aucune donnée n’est lue tant que vous n’avez pas autorisé la connexion. Votre coach ne voit rien sans votre accord.',
      skip: 'Passer cette étape',
      continue: 'Continuer',
    },
    consent: {
      kicker: 'Avant de commencer',
      title: 'Vos données, vos règles.',
      intro: 'Trois accords pour ouvrir votre espace. Vous pourrez les modifier à tout moment dans vos réglages.',
      recap: 'Votre point de départ',
      terms: 'J’accepte les conditions générales d’utilisation.',
      privacy: 'J’ai lu et j’accepte la politique de confidentialité.',
      health: 'J’accepte le traitement de mes données de bien-être pour personnaliser mon suivi.',
      required: 'Ces trois accords sont nécessaires pour ouvrir votre espace.',
      legalLead: 'Relire',
      legalTerms: 'les conditions générales',
      legalJoin: 'et',
      legalPrivacy: 'la politique de confidentialité',
      cta: 'Entrer dans mon écosystème',
      ctaDisabled: 'Acceptez les trois accords pour continuer',
      explore: 'Explorer les coachs d’abord',
      note: 'EVOL n’est pas un service médical d’urgence. En cas de besoin, appelez le 3114, le 15 ou le 112.',
    },
  },
  legal: {
    kicker: 'Informations légales',
    title: 'Vos droits, en clair.',
    updated: 'Dernière mise à jour : 2 décembre 2026',
    tabs: {
      terms: 'CGU',
      privacy: 'Confidentialité',
      mentions: 'Mentions',
      support: 'Aide',
    } as Record<LegalDocId, string>,
  },
} as const

export const legalDocs: Record<LegalDocId, {
  title: string
  intro: string
  sections: { heading: string; paragraphs: string[] }[]
}> = {
  terms: {
    title: 'Conditions générales d’utilisation',
    intro: 'Ces conditions encadrent l’usage d’EVOL, application de bien-être et d’accompagnement. Elles ne remplacent ni un avis médical ni un suivi de santé.',
    sections: [
      {
        heading: 'Le service',
        paragraphs: [
          'EVOL rassemble des outils de suivi du sport, de la nutrition, du mental et de l’organisation, ainsi qu’un accès à des coachs indépendants vérifiés.',
          'Les contenus et les échanges ont une finalité de bien-être. Ils ne constituent pas un diagnostic, une prescription ou un traitement.',
        ],
      },
      {
        heading: 'Votre compte',
        paragraphs: [
          'Votre compte est personnel. Vous vous engagez à fournir des informations exactes et à protéger vos moyens de connexion.',
          'Vous pouvez demander la suppression de votre compte et de vos données depuis vos réglages, à tout moment.',
        ],
      },
      {
        heading: 'Usage et bienveillance',
        paragraphs: [
          'Vous vous engagez à utiliser EVOL avec respect, sans usurpation d’identité, propos haineux, harcèlement ou contenu illicite.',
          'Les échanges avec les coachs restent privés. Tout signalement est examiné et peut conduire à la suspension d’un accès.',
        ],
      },
      {
        heading: 'Coachs et réservations',
        paragraphs: [
          'Les coachs sont des professionnels indépendants. Leur identité, leurs diplômes et leurs tarifs sont présentés dans leur fiche.',
          'Une réservation donne lieu à une prestation réelle. Les conditions d’annulation et de report sont indiquées avant la confirmation.',
        ],
      },
      {
        heading: 'Responsabilité et disponibilité',
        paragraphs: [
          'EVOL met en œuvre les moyens raisonnables pour assurer la disponibilité du service, sans garantie d’absence d’interruption.',
          'En cas d’urgence vitale ou de détresse, contactez les services d’aide : 3114, 15 ou 112.',
        ],
      },
      {
        heading: 'Évolution des conditions',
        paragraphs: [
          'Ces conditions peuvent évoluer pour tenir compte du service ou de la réglementation. La version en vigueur est toujours accessible depuis la connexion et les réglages.',
        ],
      },
    ],
  },
  privacy: {
    title: 'Politique de confidentialité',
    intro: 'EVOL traite vos données avec un principe simple : le minimum nécessaire, avec votre accord, et jamais de revente.',
    sections: [
      {
        heading: 'Responsable du traitement',
        paragraphs: [
          'EVOL est responsable des traitements décrits dans cette politique. Le contact pour toute question est support@evol.app.',
        ],
      },
      {
        heading: 'Données traitées',
        paragraphs: [
          'Données de compte : nom, adresse e-mail, préférences et choix de domaines.',
          'Données de suivi : séances, repas, hydratation, humeur, sommeil, tâches et notes du carnet.',
          'Données de santé : uniquement celles que vous choisissez de renseigner ou de partager, après consentement explicite.',
        ],
      },
      {
        heading: 'Finalités et bases légales',
        paragraphs: [
          'Vos données servent à faire fonctionner votre espace, à calculer votre radar, à personnaliser vos repères et à permettre les échanges avec les coachs que vous choisissez.',
          'Les traitements reposent sur l’exécution du contrat, votre consentement pour les données de bien-être et de santé, et l’intérêt légitime pour la sécurité du service.',
        ],
      },
      {
        heading: 'Destinataires',
        paragraphs: [
          'Vos coachs ne voient que les données que vous partagez explicitement. Un employeur ou un financeur ne voit jamais votre suivi de santé.',
          'Les prestataires techniques agissent sur instruction, avec des garanties contractuelles. Aucune donnée n’est vendue ni utilisée pour la publicité.',
        ],
      },
      {
        heading: 'Durée et hébergement',
        paragraphs: [
          'Les données sont conservées pendant la vie de votre compte, puis supprimées ou anonymisées selon les obligations légales.',
          'Les données sont hébergées dans l’Union européenne.',
        ],
      },
      {
        heading: 'Vos droits',
        paragraphs: [
          'Vous disposez d’un droit d’accès, de rectification, d’effacement, de portabilité, de limitation et d’opposition.',
          'Vous pouvez exercer ces droits depuis vos réglages ou en écrivant à support@evol.app. Vous pouvez également saisir la CNIL.',
        ],
      },
    ],
  },
  mentions: {
    title: 'Mentions légales',
    intro: 'Les informations d’édition et d’hébergement d’EVOL.',
    sections: [
      {
        heading: 'Éditeur',
        paragraphs: [
          'EVOL — service de bien-être et d’accompagnement.',
          'Contact : support@evol.app.',
        ],
      },
      {
        heading: 'Hébergement',
        paragraphs: [
          'Les données applicatives sont hébergées dans l’Union européenne. Les coordonnées complètes de l’hébergeur sont disponibles sur demande auprès du support.',
        ],
      },
      {
        heading: 'Propriété intellectuelle',
        paragraphs: [
          'Les textes, interfaces, illustrations et éléments de marque EVOL sont protégés. Toute reproduction non autorisée est interdite.',
        ],
      },
      {
        heading: 'Signalement',
        paragraphs: [
          'Pour signaler un contenu, un comportement ou une faille de sécurité, écrivez à support@evol.app. Chaque signalement est traité de manière confidentielle.',
        ],
      },
    ],
  },
  support: {
    title: 'Aide et contact',
    intro: 'Une question, un blocage, un besoin de soutien : voici les bons interlocuteurs.',
    sections: [
      {
        heading: 'Contacter le support',
        paragraphs: [
          'Écrivez à support@evol.app. Nous répondons sous 24 h ouvrées, hors urgence.',
          'Pour un problème de compte, précisez l’adresse e-mail utilisée. Ne transmettez jamais votre mot de passe.',
        ],
      },
      {
        heading: 'Questions fréquentes',
        paragraphs: [
          'Connexion : vérifiez l’adresse utilisée, puis utilisez « mot de passe oublié » sur l’écran de connexion.',
          'Données : vous pouvez consulter, exporter ou supprimer vos données depuis vos réglages.',
          'Coach : chaque fiche présente les diplômes, les tarifs et les modalités d’annulation.',
        ],
      },
      {
        heading: 'Besoin immédiat',
        paragraphs: [
          'Si vous traversez une détresse ou pensez à mettre fin à vos jours, appelez le 3114 (24 h/24, gratuit).',
          'En cas d’urgence vitale, composez le 15 ou le 112. EVOL n’est pas un service d’urgence.',
        ],
      },
    ],
  },
}
