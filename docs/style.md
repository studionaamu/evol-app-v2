# EVOL — Règles de style

Ces règles s’appliquent à tous les écrans. La couche finale est dans `src/refonte9.css`, section « VAGUE 11 ».

## Surfaces

- Une seule surface de carte, partout :
  - sombre : `background: rgba(255, 255, 255, 0.06)` ;
  - clair : `background: rgba(255, 255, 255, 0.55)` ;
  - `backdrop-filter: blur(30px) saturate(1.3)` ;
  - rayon `24px`, padding `20px`, aucune bordure.
- Une ligne de liste est une carte de cette même famille. Elle garde le même fond, le même flou et le même rayon.
- Ne jamais ajouter un dégradé local, un lavis de couleur ou un halo derrière une carte.
- Les feuilles, barres et champs utilisent la même matière, avec un rayon adapté à leur taille.

## Couches flottantes

Trois niveaux de surface, jamais mélangés :

1. Le fond de page : le dégradé nacré, presque uni.
2. Les cartes dans la page : la surface de verre translucide. Elles sont seules sur le fond.
3. Tout ce qui flotte au-dessus du contenu : opaque, sans flou.

Sont opaques : feuilles du bas, menus d’actions, confirmations, sélecteurs de date et de créneau, filtres, avis, paiement, barre du bas et en-têtes collants.

- Sombre : `#14141B`. Clair : `#FFFFFF`.
- Voile sur le reste de l’écran : `rgba(0, 0, 0, 0.55)` en sombre, `rgba(10, 10, 20, 0.35)` en clair. Le contenu derrière disparaît.
- Ombre neutre large : `0 24px 64px rgba(0, 0, 0, 0.35)`. Aucune bordure.
- Rayon `28px` sur les feuilles, `20px` sur les menus et les confirmations.
- La poignée de préhension reste en haut des feuilles.

La définition unique est dans `src/surfaces.css`, importé en dernier. Ne jamais rendre translucide une couche qui couvre du contenu.

## Bordures

- Aucune bordure pleine de 1 px, ni grise, ni blanche, ni colorée.
- Pas de bordure sur les cartes, les images, les avatars, les pastilles, les boutons secondaires et les champs au repos.
- Si une limite est nécessaire, utiliser seulement un filet à faible opacité :
  - sombre : `1px solid rgba(255, 255, 255, 0.06)` ;
  - clair : `1px solid rgba(20, 20, 30, 0.06)`.
- Un champ montre l’accent uniquement au focus. Un bouton secondaire se distingue par un fond de surface, jamais par un contour.

## Ombres et lumière

- Aucun glow, halo, `drop-shadow` coloré ou ombre teintée.
- Aucun `text-shadow`, aucun flou sur le texte.
- Seule ombre autorisée : `0 8px 32px rgba(0, 0, 0, 0.06)` en clair, `0 8px 32px rgba(0, 0, 0, 0.30)` en sombre.
- La profondeur vient du flou, de la transparence et de l’écart entre les surfaces.

## Fond de page

- Clair : gris bleuté nacré, presque uni, avec deux ou trois taches diffuses rose, lilas et bleu entre 6 et 10 % d’opacité.
- Sombre : bleu nuit très sombre, avec les mêmes taches très faibles.
- Les taches restent dans le fond, hors des zones de texte. Aucun lavis local derrière les cartes.
- Pas de dégradé saturé, pas de bande nette, pas de bord visible entre deux zones.

## Couleur

- Un seul accent par écran.
- Le dégradé de marque reste réservé à l’action principale et au prénom.
- Les états utilisent une surface plus claire, pas un anneau lumineux.
- Les photos, les icônes et les actions restent visibles.

## Contrôle avant livraison

1. Chercher `border:`, `box-shadow:`, `text-shadow:` et `drop-shadow`.
2. Vérifier qu’aucune carte n’a de bordure pleine ni d’ombre colorée.
3. Vérifier qu’un seul style de carte est visible.
4. Vérifier que le fond reste doux et que les taches ne passent pas derrière le texte.
