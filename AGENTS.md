# Règles du projet EVOL

Avant toute modification d'interface, lire et appliquer `docs/lisibilite.md`.

- Toute couleur vient de `src/theme.css`. Aucun hex, `rgb()`, `white` ou `black` hors de ce fichier.
- Contraste minimum : 4,5:1 pour le texte courant, 3:1 pour le grand texte et le placeholder.
- Les boutons utilisent les variantes de `src/buttons.css`. Le texte ne vient jamais de l'héritage.
- Vérifier le contraste par le DOM, pas par des captures.
- Le dernier bloc de contenu reste au-dessus de la barre du bas.
