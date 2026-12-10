# Lisibilité et couleurs

Règle pour tout le projet EVOL. Elle s'applique à chaque écran, chaque thème.

## 1. Une seule source de couleur

- Toute couleur vient d'un jeton de `src/theme.css`.
- Aucun hex, `rgb()`, `rgba()`, `white` ou `black` hors de `src/theme.css`.
- Une feuille ne choisit pas une couleur. Elle choisit une famille de jeton.

## 2. Familles de jetons

Deux valeurs par famille : une pour le sombre, une pour le clair.

| Famille | Rôle |
|---|---|
| texte principal | titres, valeurs, noms |
| texte secondaire | descriptions, aides |
| texte tertiaire | dates, métadonnées |
| placeholder | texte d'un champ vide |
| fond de page | surface la plus basse |
| surface 1 | carte posée |
| surface 2 | élément dans la carte |
| surface surélevée | feuille, menu, barre flottante |
| trait fin | séparateur, liseré |
| accent | action et état sélectionné |
| danger | erreur, suppression |
| succès | validation |
| désactivé | bouton ou champ inactif |

Un fond de page est une couleur solide. Il ne sert jamais de couleur de texte ni d'arrêt de dégradé.

## 3. Contraste minimum

- Texte courant : **4,5:1**.
- Grand texte (24 px et plus, ou 19 px gras et plus) : **3:1**.
- Placeholder : **3:1** minimum, 4,5:1 visé.
- Icône seule : **3:1** contre son fond.

## 4. Boutons

Chaque variante est un couple de jetons, une paire par thème. Le texte ne vient jamais de l'héritage.

| Variante | Fond | Texte |
|---|---|---|
| clair | surface 2 | encre |
| accent | accent | encre sur-accent |
| sombre | encre | fond de page |
| fantôme | transparent | encre |
| désactivé | surface 2 | texte désactivé |

- Hover et focus ne baissent jamais le contraste.
- Le focus est un anneau d'accent, jamais un texte plus terne.
- Un bouton désactivé garde un texte lisible (4,5:1).

## 5. Effets

- Grain, dégradé, verre et flou derrière du texte baissent le contraste.
- Mettre une couche opaque sous le texte, ou sortir le texte de l'effet.
- Feuilles et voiles qui couvrent du contenu : opaques.
- Texte sur image : un voile qui garde 4,5:1.

## 6. Contrôle sans capture

1. Collecter chaque texte visible : couleur calculée du texte et couleur calculée du fond.
2. Calculer le rapport de contraste.
3. Lister les couples sous le seuil avec le texte, les deux couleurs et le rapport.
4. Corriger dans le jeton ou dans la variante, pas dans une règle locale.
5. Recommencer dans l'autre thème.
6. Lire les rectangles : le dernier bloc reste au-dessus de la barre du bas, rien ne passe sous un en-tête.

## 7. Fin de travail

- Zéro couple sous le seuil, dans les deux thèmes.
- Chaque variante de bouton est lisible, y compris désactivée et au focus.
- Aucune couleur hors de `src/theme.css`.
