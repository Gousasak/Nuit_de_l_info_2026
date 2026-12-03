# Frontend — Musée du temps

Application React 19 + TypeScript du musée (Vite).

## Commandes

```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # tsc -b && vite build → dist/
npm run build:embed  # bundle intégrable → dist-embed/
npm run lint
```

## Structure

```
src/
  App.tsx                 accueil + routes #visite et #salle-2019
  main.tsx
  musee/
    2006/ … 2046/         escales : Epoque.ts, Texte.ts, Tracteur.ts
    2019/                 salle Ukraine — « Le Mur »
      Epoque.ts
      Texte.ts
      Tracteur.ts
      LeMur.tsx
      le-mur.css          styles scopés sous .ukraine-2019
      game/               moteur et composant du casse-brique
      embed.tsx           entrée du bundle IIFE
      embed.css
      index.ts
    epoques.ts            liste ordonnée des escales
    cartes.ts / jeu.ts    labyrinthe
    Musee.tsx             parcours du musée
    Labyrinthe.tsx
    Musee.css
examples/embed.html       démonstration d'intégration
vite.config.ts            build du site
vite.embed.config.ts      build IIFE (React inclus)
```

## Routes

- `/` — accueil du musée.
- `#visite` — parcours du tracteur à travers les époques.
- `#salle-2019` — salle interactive « Le Mur » (lien depuis l'escale 2019).

## Conventions

- Une année = un dossier `musee/<année>/` avec `Texte.ts` et `Tracteur.ts`, associés par
  `Epoque.ts`.
- Une salle interactive = un composant `export default` dans son dossier d'année.
- Les styles d'une salle sont scopés sous sa classe racine (ici `.ukraine-2019`) pour que le
  bundle embed ne touche pas au site hôte.
- `npm run build:embed` produit une version autonome : voir `examples/embed.html`.
