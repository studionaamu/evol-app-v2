import type { DomainId, DomainPack } from '../types/evol'

/* Packs de domaine.
   L'ANNEXE de référence n'était pas fournie avec cette version du prompt :
   un sous-parcours de démonstration concret est défini par domaine pour que
   la maquette ne soit jamais vide. Le contenu pourra être remplacé sans
   modifier les composants. */

export const DOMAIN_PACKS: Record<DomainId, DomainPack> = {
  sport: {
    domainId: 'sport',
    subTracks: [
      {
        id: 'sport-return',
        label: 'Reprendre le mouvement',
        description: 'Retrouver une base solide, sans douleur et sans pression.',
        onboardingQuestions: [
          {
            id: 'sport-level',
            label: 'Où en êtes-vous aujourd’hui ?',
            kind: 'choice',
            options: ['Je reprends doucement', 'Je bouge déjà un peu', 'Je m’entraîne régulièrement'],
          },
          {
            id: 'sport-days',
            label: 'Combien de jours par semaine pouvez-vous bouger ?',
            kind: 'number',
            optional: true,
          },
        ],
        defaultMetricIds: ['sport_sessions', 'sport_duration', 'sport_rpe'],
        optionalMetricIds: ['sport_steps'],
        integrations: ['strava', 'polar', 'garmin'],
        starterProgram: {
          id: 'sport-4-weeks',
          label: '4 semaines pour retrouver de l’aisance',
          durationWeeks: 4,
          phases: [
            { id: 'sport-install', label: 'Installer le rythme', weeks: 2 },
            { id: 'sport-consolidate', label: 'Consolider', weeks: 2 },
          ],
          weeklyTemplate: [
            {
              id: 'sport-mobility',
              label: 'Mobilité hanches & épaules',
              metricId: 'sport_duration',
              dayRule: 'Lun',
              durationMin: 15,
              target: 15,
              instructions: 'Cinq minutes par zone, respiration lente, sans douleur.',
              autoCompleteWhen: 'sport_duration >= 15',
            },
            {
              id: 'sport-strength',
              label: 'Force douce',
              metricId: 'sport_rpe',
              dayRule: 'Mer',
              durationMin: 30,
              target: 6,
              instructions: 'Squat 3×8, fentes 3×10, gainage 3×30 s. Récupération 90 s.',
              autoCompleteWhen: 'sport_sessions >= 1',
            },
            {
              id: 'sport-walk',
              label: 'Marche active',
              metricId: 'sport_duration',
              dayRule: 'Ven',
              durationMin: 30,
              target: 30,
              instructions: 'Allure où vous pouvez parler sans être essoufflé.',
              autoCompleteWhen: 'sport_duration >= 30',
            },
            {
              id: 'sport-reset',
              label: 'Étirements du soir',
              metricId: 'sport_duration',
              dayRule: 'Dim',
              durationMin: 10,
              target: 10,
              instructions: 'Mollets, ischio-jambiers et dos. Tenez 30 secondes par côté.',
              autoCompleteWhen: 'sport_duration >= 10',
            },
          ],
          milestones: [
            { id: 'sport-ms1', label: 'Deux semaines avec deux séances', targetWeek: 2 },
            { id: 'sport-ms2', label: 'Trois séances dans la même semaine', targetWeek: 4 },
          ],
        },
      },
    ],
  },

  nutrition: {
    domainId: 'nutrition',
    subTracks: [
      {
        id: 'nutrition-balance',
        label: 'Manger avec équilibre',
        description: 'Des repas réguliers et rassasiants, sans interdit.',
        onboardingQuestions: [
          {
            id: 'nutrition-goal',
            label: 'Qu’aimeriez-vous changer en premier ?',
            kind: 'choice',
            options: ['Plus de régularité', 'Plus d’énergie', 'Moins de grignotage'],
          },
          {
            id: 'nutrition-meals',
            label: 'Combien de repas prenez-vous généralement ?',
            kind: 'number',
            optional: true,
          },
        ],
        defaultMetricIds: ['nutrition_meals', 'nutrition_hydration'],
        optionalMetricIds: ['nutrition_protein', 'nutrition_carbs', 'nutrition_fats', 'nutrition_calories'],
        integrations: [],
        starterProgram: {
          id: 'nutrition-4-weeks',
          label: '4 semaines pour stabiliser vos repas',
          durationWeeks: 4,
          phases: [
            { id: 'nutrition-install', label: 'Rythmer la journée', weeks: 2 },
            { id: 'nutrition-consolidate', label: 'Rendre les repas plus simples', weeks: 2 },
          ],
          weeklyTemplate: [
            {
              id: 'nutrition-breakfast',
              label: 'Petit-déjeuner protéiné',
              metricId: 'nutrition_meals',
              dayRule: 'Tous les jours',
              durationMin: 15,
              target: 1,
              instructions: '20 à 30 g de protéines : œufs, fromage blanc ou légumineuses.',
              autoCompleteWhen: 'nutrition_meals includes Petit-déjeuner',
            },
            {
              id: 'nutrition-lunch',
              label: 'Assiette colorée au déjeuner',
              metricId: 'nutrition_meals',
              dayRule: 'Tous les jours',
              durationMin: 20,
              target: 1,
              instructions: 'Deux portions de légumes et une source de protéines.',
              autoCompleteWhen: 'nutrition_meals includes Déjeuner',
            },
            {
              id: 'nutrition-water',
              label: 'Hydratation régulière',
              metricId: 'nutrition_hydration',
              dayRule: 'Tous les jours',
              durationMin: 0,
              target: 8,
              instructions: 'Un verre à chaque heure de travail, sans attendre la soif.',
              autoCompleteWhen: 'nutrition_hydration >= 8',
            },
            {
              id: 'nutrition-prep',
              label: 'Préparer la semaine',
              metricId: 'nutrition_meals',
              dayRule: 'Dim',
              durationMin: 30,
              target: 1,
              instructions: 'Laver, couper et portionner les légumes pour trois repas.',
            },
          ],
          milestones: [
            { id: 'nutrition-ms1', label: 'Trois petits-déjeuners tenus', targetWeek: 2 },
            { id: 'nutrition-ms2', label: 'Cinq jours hydratés sur sept', targetWeek: 4 },
          ],
        },
      },
    ],
  },

  mental: {
    domainId: 'mental',
    subTracks: [
      {
        id: 'mental-regulation',
        label: 'Réguler le stress',
        description: 'Des pauses courtes et concrètes pour retrouver de l’espace.',
        onboardingQuestions: [
          {
            id: 'mental-moment',
            label: 'Quel moment de la journée est le plus chargé ?',
            kind: 'choice',
            options: ['Le matin', 'L’après-midi', 'Le soir'],
          },
          {
            id: 'mental-practice',
            label: 'Avez-vous déjà pratiqué la respiration guidée ?',
            kind: 'choice',
            options: ['Oui, régulièrement', 'Quelquefois', 'Jamais'],
          },
        ],
        defaultMetricIds: ['mental_mood', 'mental_stress', 'mental_breathing'],
        optionalMetricIds: [],
        integrations: [],
        starterProgram: {
          id: 'mental-4-weeks',
          label: '4 semaines de régulation douce',
          durationWeeks: 4,
          phases: [
            { id: 'mental-install', label: 'Créer une pause', weeks: 2 },
            { id: 'mental-consolidate', label: 'La garder dans la journée', weeks: 2 },
          ],
          weeklyTemplate: [
            {
              id: 'mental-coherence',
              label: 'Cohérence cardiaque',
              metricId: 'mental_breathing',
              dayRule: 'Tous les jours',
              durationMin: 5,
              target: 5,
              instructions: 'Cinq secondes d’inspiration, cinq secondes d’expiration.',
              autoCompleteWhen: 'mental_breathing >= 5',
            },
            {
              id: 'mental-evening',
              label: 'Trois lignes du soir',
              metricId: 'mental_mood',
              dayRule: 'Tous les jours',
              durationMin: 5,
              target: 1,
              instructions: 'Une émotion, une ressource, une intention pour demain.',
              autoCompleteWhen: 'mental_mood is set',
            },
            {
              id: 'mental-walk',
              label: 'Marche de décompression',
              metricId: 'mental_stress',
              dayRule: 'Mer',
              durationMin: 20,
              target: 1,
              instructions: 'Sans écouteur pendant les dix premières minutes.',
            },
          ],
          milestones: [
            { id: 'mental-ms1', label: 'Cinq pauses dans la semaine', targetWeek: 2 },
            { id: 'mental-ms2', label: 'Une pause après chaque journée chargée', targetWeek: 4 },
          ],
        },
      },
    ],
  },

  sommeil: {
    domainId: 'sommeil',
    subTracks: [
      {
        id: 'sleep-rhythm',
        label: 'Retrouver un rythme',
        description: 'Un soir plus calme et un réveil plus stable, sans rigidité.',
        onboardingQuestions: [
          {
            id: 'sleep-hours',
            label: 'Combien d’heures dormez-vous en moyenne ?',
            kind: 'number',
          },
          {
            id: 'sleep-block',
            label: 'Qu’est-ce qui vous gêne le plus ?',
            kind: 'choice',
            options: ['L’endormissement', 'Les réveils', 'Le réveil difficile'],
          },
        ],
        defaultMetricIds: ['sleep_hours', 'sleep_quality', 'sleep_energy'],
        optionalMetricIds: ['sleep_resting_hr', 'sleep_hrv'],
        integrations: ['garmin', 'polar', 'apple_health', 'health_connect'],
        starterProgram: {
          id: 'sleep-4-weeks',
          label: '4 semaines pour mieux récupérer',
          durationWeeks: 4,
          phases: [
            { id: 'sleep-install', label: 'Stabiliser le réveil', weeks: 2 },
            { id: 'sleep-consolidate', label: 'Alléger le soir', weeks: 2 },
          ],
          weeklyTemplate: [
            {
              id: 'sleep-wake',
              label: 'Réveil à heure stable',
              metricId: 'sleep_hours',
              dayRule: 'Tous les jours',
              durationMin: 5,
              target: 7.5,
              instructions: 'Même heure, puis lumière du jour dans les trente minutes.',
              autoCompleteWhen: 'sleep_hours >= 7',
            },
            {
              id: 'sleep-screens',
              label: 'Coupure des écrans',
              metricId: 'sleep_quality',
              dayRule: 'Tous les jours',
              durationMin: 10,
              target: 4,
              instructions: 'Quarante-cinq minutes avant le coucher, téléphone hors de la chambre.',
            },
            {
              id: 'sleep-breath',
              label: 'Respiration 4-7-8',
              metricId: 'sleep_quality',
              dayRule: 'Tous les jours',
              durationMin: 5,
              target: 1,
              instructions: 'Quatre cycles, assis au bord du lit, sans forcer.',
            },
            {
              id: 'sleep-room',
              label: 'Chambre fraîche et sombre',
              metricId: 'sleep_quality',
              dayRule: 'Tous les jours',
              durationMin: 5,
              target: 1,
              instructions: 'Aérer cinq minutes et baisser les lumières avant de vous coucher.',
            },
          ],
          milestones: [
            { id: 'sleep-ms1', label: 'Quatre réveils à la même heure', targetWeek: 2 },
            { id: 'sleep-ms2', label: 'Une semaine à sept heures trente en moyenne', targetWeek: 4 },
          ],
        },
      },
    ],
  },

  coaching: {
    domainId: 'coaching',
    subTracks: [
      {
        id: 'coaching-clarity',
        label: 'Clarté & priorités',
        description: 'Choisir ce qui compte et avancer sans vous disperser.',
        onboardingQuestions: [
          {
            id: 'coaching-focus',
            label: 'Qu’est-ce qui compte le plus en ce moment ?',
            kind: 'choice',
            options: ['Retrouver de la clarté', 'Reprendre confiance', 'Mieux équilibrer ma vie'],
          },
          {
            id: 'coaching-time',
            label: 'Combien de minutes par semaine pouvez-vous vous accorder ?',
            kind: 'number',
            optional: true,
          },
        ],
        defaultMetricIds: ['coaching_clarity', 'coaching_actions', 'coaching_review'],
        optionalMetricIds: [],
        integrations: [],
        starterProgram: {
          id: 'coaching-4-weeks',
          label: '4 semaines pour retrouver une direction',
          durationWeeks: 4,
          phases: [
            { id: 'coaching-install', label: 'Clarifier', weeks: 2 },
            { id: 'coaching-consolidate', label: 'Incarné dans la semaine', weeks: 2 },
          ],
          weeklyTemplate: [
            {
              id: 'coaching-priorities',
              label: 'Trois priorités',
              metricId: 'coaching_clarity',
              dayRule: 'Lun',
              durationMin: 15,
              target: 3,
              instructions: 'Choisir trois priorités et laisser une place vide pour l’imprévu.',
            },
            {
              id: 'coaching-action',
              label: 'Une action alignée',
              metricId: 'coaching_actions',
              dayRule: 'Tous les jours',
              durationMin: 20,
              target: 1,
              instructions: 'Choisir un geste concret relié à une valeur importante.',
            },
            {
              id: 'coaching-review',
              label: 'Revue de semaine',
              metricId: 'coaching_review',
              dayRule: 'Ven',
              durationMin: 20,
              target: 1,
              instructions: 'Qu’est-ce qui a compté ? Qu’est-ce que je garde ? Quelle est la suite ?',
              autoCompleteWhen: 'coaching_review is true',
            },
          ],
          milestones: [
            { id: 'coaching-ms1', label: 'Une semaine avec une action alignée par jour', targetWeek: 2 },
            { id: 'coaching-ms2', label: 'Une revue hebdomadaire tenue trois semaines', targetWeek: 4 },
          ],
        },
      },
    ],
  },
}

export const DOMAIN_PACK_LIST: DomainPack[] = Object.values(DOMAIN_PACKS)
