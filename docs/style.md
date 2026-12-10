# EVOL — Règles de style

Ces règles s’appliquent à tous les écrans. La couche finale est dans `src/theme.css`, importée en dernier.

## Typographie

- Une seule famille : **General Sans** (Fontshare). Repli : Inter, puis la pile système.
- Trois graisses seulement : 400 pour le texte, 500 pour les libellés, 600 pour les titres.
- Titre d’écran : 30 px, graisse 600, interligne 1.1, interlettrage -0.02em. Jamais en majuscules.
- Titre de section : 15 px, graisse 600, interlettrage -0.01em.
- Chiffre clé : 34 px, graisse 600, interlettrage -0.03em. L’unité à côté : 14 px, graisse 500, en gris.
- Texte courant : 15 px, interligne 1.5. Texte secondaire : 13 px, en gris.
- Aucun sur-titre en majuscules espacées. Un titre suffit ; le contexte se met dans une ligne grise sous le titre.
- Aucun interlettrage positif, aucune majuscule décorative sur les libellés d’interface.

## Trois plans

Une seule teinte de base. La valeur monte du fond vers l’avant.

Sombre :

1. Fond : `#0B0B10`, avec deux taches très diffuses : rose à 5 % en haut à droite, bleu à 4 % en bas à gauche.
2. Carte posée : `#14141B`, opaque, sans bordure.
3. Élément dans la carte : `#1C1C25`.
4. Élément flottant : `#22222C`.

Clair :

1. Fond : `#F4F4F7`.
2. Carte : `#FFFFFF`.
3. Élément dans la carte : `#F7F7FA`.
4. Flottant : `#FFFFFF`.

## Lumière et ombres

- Liseré de lumière en haut des cartes seulement : `inset 0 1px 0 rgba(255,255,255,0.06)` en sombre, `inset 0 1px 0 rgba(255,255,255,0.9)` en clair.
- Ombre sous chaque carte posée : `0 1px 2px rgba(0,0,0,0.20), 0 12px 32px rgba(0,0,0,0.28)` en sombre ; `0 1px 2px rgba(16,16,32,0.06), 0 12px 32px rgba(16,16,32,0.08)` en clair.
- Aucune bordure pleine, aucun glow coloré, aucun `text-shadow`, aucun `drop-shadow` teinté.
- L’élément flottant a une ombre basse et large.

## Verre

- Le verre translucide ne sert plus qu’à la barre de navigation et aux en-têtes collants.
- Les cartes de contenu sont opaques, en plan 2.
- Une feuille ou un menu qui couvre du contenu reste opaque : `#FFFFFF` en clair, `#14141B` en sombre, avec un voile sombre sur le reste de l’écran.

## Accueil

- Une seule colonne centrée sur un axe.
- 20 px de marge de chaque côté.
- 24 px entre deux blocs d’une même section, 40 px entre deux sections.
- Le bloc titre reste aligné à gauche. Les actions terminent l’écran, à la même distance du bas.

## Carnet

- Une seule colonne, filet vertical de 1 px à 6 % d’opacité, point de 6 px par entrée.
- Heure à gauche en 12 px gris, titre en 15 px graisse 500, une ligne de détail en 13 px gris tronquée.
- Le domaine s’écrit en petit texte coloré à la fin du détail.
- Repères « Aujourd’hui » et « Hier » : petits libellés collants de 12 px gris.
- Une entrée est une ligne, pas une carte.

## Couleur

- Un seul accent par écran. Le dégradé de marque reste réservé à l’action principale.
- Les états utilisent une surface plus claire, pas un anneau lumineux.
- Le fond reste presque uni ; les taches restent hors des zones de texte.
