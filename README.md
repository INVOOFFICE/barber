# Gvora Barber Studio

Site vitrine moderne pour salon de coiffure et barbier, restructure en architecture frontend modulaire.

## Lancer en local

Les modules ES6 doivent etre servis via un serveur local.

```bash
python -m http.server 3412
```

Puis ouvrir:

```text
http://localhost:3412
```

Alternative avec Node:

```bash
npx serve .
```

## Architecture

```text
assets/
  images/      Images du site
  icons/       Futurs pictogrammes
  fonts/       Polices locales si besoin
css/
  base/        Variables, reset, styles globaux
  layout/      Header, footer, grille
  components/  Boutons, cartes, navbar, modal
  sections/    Styles specifiques aux sections
js/
  core/        Initialisation, config, router de sections
  modules/     Fonctionnalites UI autonomes
  utils/       Helpers DOM, storage, fonctions pures
pages/         Reserve pour futures pages HTML
```

## Principes

- `index.html` reste une page assemblee claire avec des blocs commentes.
- `css/main.css` est le seul point d'entree CSS et importe chaque couche.
- `js/main.js` est le seul point d'entree JavaScript.
- Les modules JS ont une responsabilite unique: navigation, animations, formulaires.
- Les images locales vivent dans `assets/images`.

## Evolution future

- Extraire chaque section HTML en templates ou composants React/Vue.
- Ajouter Vite pour bundling, minification et hot reload.
- Ajouter un systeme de design tokens plus complet.
- Ajouter validation avancee des formulaires.
- Ajouter tests visuels et linting.
