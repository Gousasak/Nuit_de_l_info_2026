# Nuit de l'Info 2026 — Musée du temps

Monorepo :

- `frontend/` — application React 19 + TypeScript (Vite)
- `backend/demo/` — API Spring Boot

## Lancer le site

Depuis la racine du dépôt, sur macOS ou Linux :

```sh
./install --frontend
./run
```

Avec Docker démarré et le JDK 27 installé, `./run` lance PostgreSQL, Spring Boot puis Vite. Ouvrir l’URL affichée, habituellement `http://localhost:5173`. Si le musée est déjà ouvert avec Vite, `./run` démarre le backend et réutilise le front existant.

`./run --backend-only` lance le backend seul. `./run --frontend` lance Vite seul pour travailler sur l’interface. `Ctrl+C` arrête les processus lancés dans ce terminal. Le conteneur PostgreSQL conserve les comptes dans son volume.

`./install` prépare aussi les dépendances Spring via le wrapper Maven du projet.

Le [guide du backend](backend/demo/README.md) décrit le lancement de PostgreSQL, les migrations et les API du musée.

Sur Windows, lancer PostgreSQL et Spring Boot depuis `backend/demo`, avec Docker démarré :

```powershell
docker compose up -d --wait postgres
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=local"
```

Puis lancer Vite dans un autre terminal depuis `frontend/` :

```powershell
npm ci
npm run dev
```

## Salle 2019 · Ukraine — « Le Mur »

Casse-brique interactif : 2019, sixième année de la guerre dans l'Est de l'Ukraine. Le mur n'est
pas une frontière à défendre, c'est un empilement d'années et de noms à faire tomber. Sept
capsules font remonter le siècle (Spoutnik, Gagarine, Tchernobyl, perestroïka, chute du mur de
Berlin, Javelin, Starlink).

Emplacement : `frontend/src/musee/2019/`

```
Epoque.ts        associe Texte et Tracteur (convention des autres années)
Texte.ts         année, titre, description affichés dans le musée
Tracteur.ts      configuration de l'escale dans le labyrinthe
LeMur.tsx        page de la salle (export default)
le-mur.css       styles de la page et du jeu, scopés sous .ukraine-2019
game/            moteur, rendu, niveaux, bonus, sons, composant React
embed.tsx        point d'entrée du bundle intégrable
embed.css        ajustements propres à l'intégration
index.ts         export de la salle
```

La salle est accessible via le portail bleu de l'escale 2019 du musée ou
directement via `http://localhost:5173/#salle-2019`.

## Structure du musée

```
frontend/src/musee/
  2006/ … 2046/       une escale par année : Epoque.ts, Texte.ts, Tracteur.ts
  2019/               salle interactive « Le Mur »
  epoques.ts          liste ordonnée des escales
  cartes.ts           plans du labyrinthe
  jeu.ts              déplacements du tracteur
  Musee.tsx           parcours du musée
  Labyrinthe.tsx      rendu du labyrinthe
  Musee.css
```

## Intégrer l'œuvre dans une page HTML existante

```bash
cd frontend
npm run build:embed
```

Produit `frontend/dist-embed/le-mur.js` (React inclus, IIFE) et
`frontend/dist-embed/le-mur.css`. Aucun outil ni CDN n'est requis côté site hôte :

```html
<link rel="stylesheet" href="/le-mur.css" />
<script src="/le-mur.js"></script>

<div data-le-mur></div>
<!-- ou monter explicitement : -->
<script>LeMur.mount('#game', { codex: true });</script>
```

Le CSS est scopé sous `.ukraine-2019` : le site hôte n'est pas repeint. Voir
`frontend/examples/embed.html` pour une page de démonstration complète (isolation des styles,
plusieurs instances, mobile).

## Jouer

- **Déplacer** : flèches `←` `→`, `A` / `D`, souris ou doigt.
- **Lancer** : `Espace` ou un clic sur le plateau.
- **Bonus** : sept capsules à attraper au fil des briques.

## Progression, casino et vérifications

La dernière escale atteinte est enregistrée par compte. Une nouvelle visite reprend au départ de cette escale. En 2008, le portail bleu ouvre « Le Krach », où le blackjack, la roulette et les machines à sous partagent un capital en jetons fictifs. Le casino de 2024 conserve son propre solde le temps de la partie.

Conduisez le tracteur dans les portails du labyrinthe. Le portail doré débloque l’escale suivante, les portails violets permettent de revenir en arrière et les portails bleus mènent aux salles annexes. La frise permet de revenir aux escales déjà débloquées.

GitHub Actions lance les builds du front et du bundle « Le Mur », le lint, les tests PostgreSQL et les tests Playwright sur les PR. Pour lancer Playwright localement, démarrer une base PostgreSQL de test, puis exécuter `npm run build`, `npx playwright install chromium` et `npx playwright test` depuis `frontend/`. Playwright démarre Spring Boot et Vite sur des ports réservés au test. Le test crée un compte dans la base utilisée. Les variables `DB_URL`, `DB_USER` et `DB_PASSWORD` permettent de pointer vers une base dédiée.
