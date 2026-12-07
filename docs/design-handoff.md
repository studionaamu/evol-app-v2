# EVOL — Design handoff

Cette maquette prépare l’import Figma à partir du code existant. La nouvelle expérience est disponible sur `/`, le design system sur `/design-system`. L’ancien parcours complet reste accessible sur `/classic` (accueil historique) et directement dans son hub applicatif via `/classic?app=1`.

La navigation V2 comprend quatre onglets persistants : **Accueil**, **Écosystème**, **Explorer** et **Réglages**. L’écosystème rassemble le radar et les cinq domaines dépliables, avec toutes les métriques, les valeurs déjà saisies et la saisie rapide par métrique. L’Explorer permet la recherche par nom, spécialité ou domaine et les filtres par domaine.

## Cadre et tokens

- Cadre mobile de référence : **390 × 844**.
- Grille d’espacement : **4 / 8 / 12 / 16 / 20 / 24 / 32 / 40 / 48 px**.
- Points de rupture : `360 px` compact, `390 px` référence, `430 px` largeur téléphone maximale, `768 px` tablette.
- Source des tokens : `src/design/tokens.ts`, exposée en variables CSS (`--color-bg-base`, `--gradient-brand`, `--space-4`, `--radius-md`, `--motion-fast`).
- Le dégradé de marque est défini une seule fois dans `gradient/brand` et utilisé par la salutation de l’écosystème.
- Typographies : `Outfit` pour le texte et les titres, avec `Space Grotesk` en repli display.

## Composants et variantes

- `RadarChart` : deux couches **Acquis** (pleine) et **Élan** (claire), 5 axes, tableau de scores accessible, clic sur un axe.
- `DomainCard` : états `active`, `calm`, `paused`, `resume` ; message d’état refermable.
- `CoachAvatar` : tailles 40, 48, 50, 56 et 62 px.
- `MetricCard` : valeur, unité, repère et mini-tendance.
- `TodayList` / `ActionItem` : 3 actions maximum, états fait / reporté.
- `QuickEntrySheet` : métriques par type (`stepper`, `slider`, `scale5`, `toggle`, `duration`, `number`, `checklist`), étape de check-in.
- `StateMessage` : message bienveillant et fermeture.
- `ActivationFlow` : 3 étapes, sous-parcours, connexion de montre facultative, première semaine.
- `IntegrationConnectCard` : connecté / non connecté, lecture seule et révocabilité.
- `ProgressBar` : objectif et jalons.
- `EmptyState` : aucun contenu, action facultative.

## Écrans à reporter en frames

1. **Écosystème** : premier lancement, usage normal, un domaine en pause.
2. **Espace coach** : en-tête, métriques, programme, aide, objectifs, historique, comptes-rendus.
3. **Activation en 3 étapes** : objectif / sous-parcours, connexion, première semaine.
4. **Saisie rapide** : un domaine et check-in multi-domaines.
5. **Explorer** : un coach par domaine.
6. **Réglages** : confidentialité, appareil connecté, mention non médicale.
7. **Design system** : tokens, boutons, états, radar, cartes, saisie, intégration.

## Interactions et animations

- Radar : transition douce de **400 à 600 ms** (`--motion-radar`).
- Ouverture des feuilles : translation légère et fondu, `motion/base`.
- Retour visuel de saisie : toast avec **Annuler pendant 5 secondes**.
- `prefers-reduced-motion` désactive les animations de feuilles et de toast.
- Aucun rouge d’alerte, aucun compteur de jours perdus, aucun classement.

## Contenus et écarts connus

- L’**ANNEXE** détaillée des packs n’était pas jointe. Un sous-parcours de démonstration concret par domaine est défini dans `src/config/packs.ts` et pourra être remplacé sans toucher aux composants.
- Les métriques de Coaching de vie sont un socle minimal : clarté, actions alignées, temps de recul.
- La connexion de montre est simulée ; les flux réels OAuth / natifs restent à brancher.
- L’ancienne expérience et son CSS restent disponibles pour comparaison sur `/classic`.
