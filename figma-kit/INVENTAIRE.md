# EVOL — Inventaire du parcours utilisateur

Version 1.0.0 · 23 écrans · 6 étapes · 50 transitions.

> Fichier généré par `node figma-kit/build.mjs` depuis `journey.json`.

## Étapes

| Étape | Écrans | Intention |
| --- | --- | --- |
| 01 · Entrée & accès | Connexion · Programme EVOLIA · Accès programme · Accueil invité | Connexion, programme encadré et variantes d’accès. |
| 02 · Activation | Assessment · Résultats du quiz · Consentement · Onboarding | Comprendre le besoin, consentir, découvrir l’espace. |
| 03 · Quotidien | Hub · Check-in · Écosystème · Radar · Explorer | Le cœur de l’expérience : hub, check-in, radar et explorer. |
| 04 · Accompagnement | Fiche coach · Réservation confirmée · Conversation coach · EVA | Coach, réservation, conversation et assistance EVA. |
| 05 · Suivi | Messages · Carnet d’évolution · Événement · Respiration · Réglages | Messages, carnet, événements, respiration et réglages. |
| 06 · Rôles & programme | Espace coach · Hub programme | Espace coach et variante Programme EVOLIA. |

## Écrans

| Écran | Étape | Statut | Route / déclencheur | Objectif | Actions |
| --- | --- | --- | --- | --- | --- |
| **Connexion** | 01 · Entrée & accès | En place | `/classic` | Point d’entrée : compte classique, programme encadré ou espace coach. | Apple / Google / e-mail → Consentement · Accès programme → Programme · Espace coach → Coach Space |
| **Programme EVOLIA** | 01 · Entrée & accès | En place | `/classic → phase programme` | Présentation du programme encadré et accès par identifiant. | Se connecter au programme → ProgramAccess · Retour → Welcome |
| **Accès programme** | 01 · Entrée & accès | En place | `/classic → phase programLogin` | Connexion nominative avec e-mail et identifiant EVOL-0000-00. | Identifiant valide → Hub programme · Retour → Programme |
| **Accueil invité** | 01 · Entrée & accès | Variante | `/classic → phase guestWelcome` | Variante invitée : les coachs sont visibles, Explorer reste masqué. | Découvrir mon espace → Hub invité · Retour → Programme |
| **Assessment** | 02 · Activation | Non branché | `phase quiz` | Quiz d’orientation en 4 étapes pour recommander des coachs. | Choisir une réponse → étape suivante · 4 réponses → QuizResults · Quitter → Welcome |
| **Résultats du quiz** | 02 · Activation | Non branché | `phase results` | Sélection de coachs recommandés et création de compte. | Ouvrir un coach → Coach · Créer mon compte → Consentement |
| **Consentement** | 02 · Activation | En place | `phase consent` | Consentements RGPD explicites avant la création du compte. | 2 cases requises → Onboarding · Retour → Welcome |
| **Onboarding** | 02 · Activation | En place | `phase onboarding` | Trois écrans de présentation avant l’entrée dans l’espace. | Continuer → écran suivant · Passer → Hub |
| **Hub** | 03 · Quotidien | En place | `/classic?app=1 · tab hub` | Accueil quotidien : citation, notifications, rendez-vous, carnet et check-in. | Check-in → Check-in · Coach → Coach · Écosystème / Explorer / Messages / Réglages → onglets · EVA → EVA |
| **Check-in** | 03 · Quotidien | Overlay | `Hub → CTA check-in` | Check-in rapide en moins de 45 secondes, puis mise à jour du radar. | Choisir une échelle 1–5 · Valider → retour Hub + radar mis à jour |
| **Écosystème · Radar** | 03 · Quotidien | En place | `/classic?app=1 · tab ecosystem` | Radar de vie à cinq domaines, coachs actifs et panneau de check-in. | Sélectionner un axe → panneau contextuel · Sélectionner un coach → Coach · Approfondir avec EVA → EVA |
| **Explorer** | 03 · Quotidien | En place | `/classic?app=1 · tab explorer` | Carte des coachs, filtres et fiche de réservation. | Filtrer les coachs · Sélectionner un coach → Coach · Réserver une séance → Booked |
| **Fiche coach** | 04 · Accompagnement | En place | `Hub / Explorer / Résultats → Coach` | Présentation du coach, contenu gratuit, créneaux et réservation. | Choisir un créneau → paiement · Réserver → Booked · Discuter → Chat |
| **Réservation confirmée** | 04 · Accompagnement | En place | `Coach → paiement validé` | Confirmation de réservation et retour dans l’application. | Retour à l’app → Hub (ou Onboarding si réservation depuis Résultats) |
| **Conversation coach** | 04 · Accompagnement | En place | `Coach / Messages → Chat` | Fil privé avec le coach, appel audio/visio et participants. | Envoyer un message · Appel audio / visio · Gérer les participants |
| **EVA** | 04 · Accompagnement | Overlay | `Bouton EVA · overlay global` | Assistante IA contextuelle : repas, sommeil, stress, séances. | Envoyer une question · Photo de plat · Approfondir une recommandation |
| **Messages** | 05 · Suivi | En place | `/classic?app=1 · tab synergy` | Tous les fils coachs et groupes de séance au même endroit. | Ouvrir un fil → Chat · Rejoindre un groupe · Créer un pont entre intervenants |
| **Carnet d’évolution** | 05 · Suivi | Programme | `Programme · tab carnet` | Journal de notes, signaux et synthèses EVA, partage contrôlé au coach. | Écrire ou dicter une note · Faire synthétiser par EVA · Partager avec mon coach |
| **Événement** | 05 · Suivi | En place | `Hub → Ma semaine / Événements` | Détail d’un événement communautaire et inscription. | Rejoindre l’événement · Retour → Hub |
| **Respiration** | 05 · Suivi | Non branché | `PlayerScreen` | Lecteur de respiration avec orbe, minuteur et étapes. | Pause / reprendre · Fermer → retour |
| **Réglages** | 05 · Suivi | En place | `/classic?app=1 · tab profile` | Profil, apparence, préférences EVA, confidentialité et accès coach. | Changer de thème · Modifier le profil EVA · Espace coach → Coach Space |
| **Espace coach** | 06 · Rôles & programme | Rôle coach | `/classic → onCoach · role coach` | Tableau de bord coach : agenda, clients, messages, vitrine et réglages. | Accueil / Vitrine / Suivi / Messages / Réglages · Publier une offre · Gérer les créneaux |
| **Hub programme** | 06 · Rôles & programme | Programme | `ProgramAccess → app · program=true` | Hub adapté au programme : appel EVOLIA, carnet et navigation sans Explorer. | Check-in · Carnet · Écosystème · Messages · Réglages |

## Transitions

| Depuis | Action | Vers | Type |
| --- | --- | --- | --- |
| Connexion | Apple / Google / e-mail | Consentement | principal |
| Connexion | Accès programme | Programme EVOLIA | principal |
| Connexion | Espace coach | Espace coach | principal |
| Programme EVOLIA | Se connecter | Accès programme | principal |
| Programme EVOLIA | Mode invité (handler passé, sans bouton) | Accueil invité | variant |
| Accès programme | Identifiant valide | Hub programme | principal |
| Accueil invité | Découvrir mon espace | Hub | variant |
| Connexion | Assessment (standalone) | Assessment | unwired |
| Assessment | 4 réponses | Résultats du quiz | unwired |
| Résultats du quiz | Ouvrir un coach | Fiche coach | unwired |
| Résultats du quiz | Créer mon compte | Consentement | unwired |
| Consentement | 2 consentements requis | Onboarding | principal |
| Onboarding | Entrer dans mon espace | Hub | principal |
| Hub | Check-in du jour | Check-in | overlay |
| Hub | Onglet Écosystème | Écosystème · Radar | principal |
| Écosystème · Radar | Ouvrir un coach | Fiche coach | principal |
| Hub | Onglet Explorer | Explorer | principal |
| Explorer | Sélectionner un coach | Fiche coach | principal |
| Fiche coach | Réserver + payer | Réservation confirmée | principal |
| Réservation confirmée | Retour à l’app | Hub | principal |
| Réservation confirmée | Réservation depuis Résultats | Onboarding | unwired |
| Fiche coach | Discuter | Conversation coach | principal |
| Hub | Onglet Messages | Messages | principal |
| Messages | Ouvrir un fil | Conversation coach | principal |
| Hub | Onglet Réglages | Réglages | principal |
| Réglages | Espace coach | Espace coach | principal |
| Hub | Bouton EVA | EVA | overlay |
| Écosystème · Radar | Approfondir avec EVA | EVA | overlay |
| Hub | Actualité / événement | Événement | principal |
| Événement | Retour | Hub | principal |
| Carnet d’évolution | Lancer une respiration | Respiration | unwired |
| Respiration | Fin de séance | Hub | unwired |
| Hub programme | Onglet Carnet | Carnet d’évolution | program |
| Hub programme | Onglet Écosystème | Écosystème · Radar | program |
| Hub programme | Onglet Messages | Messages | program |
| Hub programme | Onglet Réglages | Réglages | program |
| Programme EVOLIA | Retour | Connexion | principal |
| Accès programme | Retour | Programme EVOLIA | principal |
| Accueil invité | Retour | Programme EVOLIA | variant |
| Assessment | Quitter | Connexion | unwired |
| Résultats du quiz | Modifier mes réponses | Assessment | unwired |
| Consentement | Retour | Connexion | principal |
| Check-in | Fermer | Hub | overlay |
| Fiche coach | Retour | Hub | principal |
| Conversation coach | Retour (ou écran précédent) | Messages | principal |
| EVA | Fermer | Hub | overlay |
| Carnet d’évolution | Retour | Hub programme | program |
| Espace coach | Retour | Hub | principal |
| Hub programme | Check-in du jour | Check-in | overlay |
| Hub programme | Bouton EVA | EVA | overlay |

## Points de vigilance

- Le parcours principal est accessible via /classic puis /classic?app=1.
- Quiz, QuizResults et Player existent dans le code mais ne sont pas reliés au Shell actuel.
- GuestWelcome est relié par App (onGuest), mais Programme ne rend aucun bouton invité : le chemin reste donc inaccessible.
- Le mode programme active Carnet, masque Explorer et affiche ProgramCallCard dans le Hub.
- La V2 (/v2) est une variante de design séparée, non incluse dans ce flow principal.

## Navigation

- **hub** : Accueil · Écosystème · Explorer · Messages · Réglages
- **program** : Accueil · Carnet · Écosystème · Messages · Réglages
- **coach** : Accueil · Vitrine · Suivi · Messages · Réglages
