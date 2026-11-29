# EVOL · Kit Figma du parcours user

Kit Figma **local et autonome** : aucun compte Figma à connecter, aucun appel réseau. Le plugin lit un inventaire JSON et génère des frames natifs éditables dans un fichier Figma.

Le kit reprend les écrans existants de l’application (V1 classique), leurs états et leurs enchaînements. Les frames sont des **wireframes structurés** à l’échelle 390 × 844 : palette, typographie, hiérarchie et composants sont ceux de l’app, sans chercher une reproduction pixel-perfect.

## Lancer le plugin

1. Ouvrir **Figma Desktop** et créer un fichier de design vide.
2. Menu **Plugins → Development → Import plugin from manifest…**
3. Choisir `figma-kit/manifest.json`.
4. Lancer **Plugins → Development → EVOL · Parcours user**.
5. Le plugin crée quatre pages :
   - `EVOL · 01 Parcours` — les 6 étapes et les 23 écrans, avec statuts et flèches ;
   - `EVOL · 02 Écrans` — un frame éditable 390 × 844 par écran ;
   - `EVOL · 03 Flux` — les 50 transitions de navigation ;
   - `EVOL · 04 Tokens` — palette, gradients, typographie et boutons.

Le plugin ne nécessite ni clé API, ni connexion au compte Figma, ni serveur local.

> Relancer le plugin **remplace** les quatre pages `EVOL · …` et leur contenu. Dupliquer le fichier avant de modifier les frames à la main si vous voulez conserver une version.

## Inventaire

L’inventaire complet, généré depuis `journey.json`, est dans [`INVENTAIRE.md`](./INVENTAIRE.md).

| Étape | Écrans |
| --- | --- |
| 01 · Entrée & accès | Connexion · Programme EVOLIA · Accès programme · Accueil invité |
| 02 · Activation | Assessment · Résultats du quiz · Consentement · Onboarding |
| 03 · Quotidien | Hub · Check-in · Écosystème / Radar · Explorer |
| 04 · Accompagnement | Fiche coach · Réservation confirmée · Conversation · EVA |
| 05 · Suivi | Messages · Carnet · Événement · Respiration · Réglages |
| 06 · Rôles & programme | Espace coach · Hub programme |

### Statuts

- **En place** : écran accessible dans le Shell actuel.
- **Variante** : chemin prévu mais non exposé dans l’interface actuelle.
- **Non branché** : écran ou handler présent dans le code, sans déclencheur actuel. C’est le cas de `Quiz`, `QuizResults` et `PlayerScreen`. `GuestWelcome` est une variante dont le handler existe, mais sans bouton dans `Programme`.
- **Overlay** : panneau ou feuille superposée au Hub.
- **Rôle coach** : espace professionnel.
- **Programme** : variante activée par `ProgramAccess` (`program=true`, Explorer masqué, Carnet visible).

### Flow principal

```text
Welcome ──→ Consent ──→ Onboarding ──→ Hub
Welcome ──→ Programme ──→ ProgramAccess ──→ Hub programme
Welcome ──→ Coach Space

Hub ──→ Check-in
Hub ──→ Écosystème ──→ Coach ──→ Réservation confirmée ──→ Hub
Hub ──→ Explorer ──→ Coach
Hub ──→ Messages ──→ Conversation
Hub ──→ Réglages ──→ Coach Space
Hub ──→ Événement
Hub ──→ EVA
```

Les liens vers Quiz, Résultats, Invité et Player sont conservés dans le flux mais signalés **non branchés** ou **variante**, pour ne pas laisser croire qu’ils sont navigables aujourd’hui.

## Régénérer

Aucune dépendance npm. Node suffit :

```bash
node figma-kit/build.mjs
node --check figma-kit/code.js
```

`build.mjs` valide les identifiants, les étapes et les transitions, puis génère :

- `code.js` — le plugin exécutable importé par Figma ;
- `INVENTAIRE.md` — la version lisible de l’inventaire.

## Structure

```text
figma-kit/
  manifest.json       Manifeste local du plugin
  journey.json        Source de vérité : écrans, étapes, flux, tokens, specs UI
  code.template.js    Renderer Figma + données injectées
  build.mjs           Validation et génération
  code.js             Plugin généré — ne pas éditer à la main
  INVENTAIRE.md       Inventaire généré — ne pas éditer à la main
  README.md
```

Pour ajouter ou modifier un écran, éditer `journey.json` puis relancer `build.mjs`. Les champs `ui` pilotent le rendu :

- `variant` : `auth`, `light`, `wine`, `dark` ;
- `visual` : `radar`, `map`, `scale`, `photo`, `team`, `check`, `calendar`, `breath`, `chat` ;
- `cards`, `fields`, `cta`, `ctaTone`, `nav`, `navActive`, `note` ;
- `gradientTitle` applique le dégradé signature aux titres concernés (tagline et saluts).

## Choix de design

- Référence **390 × 844**, coins 36 px, fonds `#F8F9FA → #EEF1F5`.
- CTA principaux noirs `#09090B` sur les surfaces claires ; CTA blancs sur le programme.
- Dégradé signature `#FF5B4D → #C98AF2 → #5B6BFF` sur la tagline de connexion et les saluts Hub / EVA / Hub programme.
- Programme EVOLIA en `#65000B → #26141E`.
- Police **Inter**. Le plugin charge les graisses Regular / Medium / Semi Bold / Bold, avec repli automatique si une graisse manque.
- Chaque frame est un vrai `FRAME` Figma : textes, cartes, boutons, radars et grilles restent sélectionnables et modifiables.

## Limites assumées

- Ce n’est pas une maquette pixel-perfect : certaines vues (carte, radar, chat) sont des représentations simplifiées pour le parcours.
- Les transitions sont documentées par les flèches de la page 01 et le tableau de la page 03 ; le plugin ne crée pas de prototype cliquable Figma.
- `Quiz`, `QuizResults` et `PlayerScreen` sont volontairement inclus alors qu’ils ne sont pas reliés au Shell ; `GuestWelcome` est inclus comme variante dont le bouton manque. Le kit documente l’existant, pas seulement le chemin heureux.
- La V2 (`/v2`) est une variante de design séparée ; elle n’est pas incluse dans ce flow principal.
- Le manifeste utilise un identifiant local. Si Figma refuse l’import parce que l’identifiant est déjà utilisé, remplacer `id` dans `manifest.json` par un autre identifiant numérique.

## Correspondance avec le code

- `src/App.tsx` — phases et navigation.
- `src/entry.tsx` — Welcome, Programme, ProgramAccess, Quiz, Résultats, Consentement, Onboarding.
- `src/screens1.tsx` — Hub, check-in, radar, Explorer, carnet, EVA.
- `src/screens2.tsx` — fiche coach, conversation, messages, player.
- `src/screens3.tsx` — profil et espace coach.
- `src/styles.css` / `src/design/tokens.ts` — palette, CTA noirs, gradients.
