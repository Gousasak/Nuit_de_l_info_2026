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
  2006/ … 2046/       dossiers des 13 escales jouables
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

En mode Histoire, chaque niveau terminé rapporte 100 LeoMoney au premier passage de son portail de sortie et 20 aux passages suivants. Le compte conserve la dernière escale atteinte, le solde, les achats et l’équipement. Réinitialiser l’histoire permet de rejouer les niveaux avec les mêmes cosmétiques.

Le Krach (2008), le Casino des échos (2024) et la boutique partagent le solde LeoMoney du joueur connecté. Les parties de démonstration utilisent un solde indépendant.

La boutique propose des tenues et des véhicules. Les articles achetés rejoignent la collection et peuvent être rééquipés gratuitement.

Conduisez le tracteur dans les portails du labyrinthe. Le portail doré débloque l’escale suivante, les portails violets permettent de revenir en arrière et les portails bleus mènent aux salles annexes. La frise permet de revenir aux escales déjà débloquées.

GitHub Actions lance les builds du front et du bundle « Le Mur », le lint, les tests PostgreSQL et les tests Playwright sur les PR. Pour lancer Playwright localement, démarrer une base PostgreSQL de test, puis exécuter `npm run build`, `npx playwright install chromium` et `npx playwright test` depuis `frontend/`. Playwright démarre Spring Boot et Vite sur des ports réservés au test. Le test crée un compte dans la base utilisée. Les variables `DB_URL`, `DB_USER` et `DB_PASSWORD` permettent de pointer vers une base dédiée.

## Cycle de vie des comptes

Le lien **RGPD** de l’accueil est accessible avant la connexion. Il décrit l’usage des données et la conservation. Une fois connecté, **Fermeture du compte** ouvre directement le formulaire. Avant un hébergement public, l’exploitant doit compléter la notice avec son identité, ses coordonnées et la base légale retenue.

- L’inscription enregistre une demande et l’apparence choisie. Le musée crée le compte seulement après l’acceptation. Le rôle administrateur décide dans **Paramètres → Demandes**. Une demande mise en pause doit être reprise avant une décision finale.
- La fenêtre de suivi actualise l’état toutes les deux secondes et annonce les changements. Le demandeur peut rouvrir le suivi depuis **Connexion**, ou saisir à nouveau ses identifiants depuis un autre navigateur. Après validation, le récapitulatif est disponible pour l’administrateur dans la liste des demandes et présenté au joueur avec le guide à sa première connexion.
- Dans **Paramètres → Fermeture**, le joueur fixe une échéance modifiable ou annulable. Le musée dépose un rappel dans l’application environ 24 heures avant l’échéance. L’accès expire à l’échéance et le traitement périodique révoque les sessions. La conservation standard efface les données à la fermeture. La conservation longue permet de se reconnecter uniquement pour télécharger le profil et la progression durant 30 jours, puis les données sont effacées automatiquement. Les demandes refusées sont supprimées après 30 jours et les demandes sans décision après 90 jours d’inactivité.
- Les messages restent dans l’application. Le parcours réutilise les dialogues, formulaires et commandes natifs pour conserver la navigation clavier. Le focus signale les nouvelles étapes et les statuts sont annoncés aux lecteurs d’écran.

La validation administrative sépare la demande du droit d’accès. Le suivi dans le musée évite de collecter une adresse électronique et présente le récapitulatif aux deux rôles dans leur espace. La fermeture standard limite la conservation des données. L’option longue laisse au joueur le temps d’exporter son profil et sa progression.

Le serveur calcule les gains et applique les mouvements de LeoMoney dans une transaction. Chaque passage et chaque coup porte un identifiant utilisé pour éviter de comptabiliser deux fois une demande renvoyée après une coupure.

Pour créer le premier administrateur, renseignez `MUSEUM_ADMIN_USERNAME` et `MUSEUM_ADMIN_PASSWORD` avant de lancer le serveur. Le mot de passe doit contenir 12 à 128 caractères. Au démarrage, le serveur crée ce compte administrateur s’il est absent. Le secret fourni sert à cette création initiale. Un pseudo déjà attribué à un joueur ou à une demande doit être remplacé par un pseudo disponible. Retirez les variables d’amorçage une fois le compte créé et utilisez l’onglet **Mot de passe** pour le modifier.

## Démo vidéo et remise au jury

- **Code et ZIP.** [Branche production sur GitHub](https://github.com/Gousasak/Nuit_de_l_info_2026/tree/production) ou [télécharger le ZIP de production](https://github.com/Gousasak/Nuit_de_l_info_2026/archive/refs/heads/production.zip).
- **Page.** En local, [Musée du temps](http://127.0.0.1:5173/) et [Démo express](http://127.0.0.1:5173/#demo). Ces liens nécessitent de lancer le projet. Si vous hébergez le musée, donnez au jury l’URL publique équivalente.
- **Vidéo.** Cliquez sur **Démo express**, sous les boutons de l’accueil. Ouvrez **Labyrinthe libre**, sélectionnez **2008** dans la frise et conduisez le tracteur dans le portail bleu. Pour une prise plus courte, ouvrez **Mini-jeux** et choisissez directement une table. Pour montrer le compte, utilisez **Parcours de compte** puis **Histoire**. Préparez un compte administrateur et un compte joueur dans deux profils de navigateur si vous filmez la validation.
- **Labyrinthe.** Pour la remise, fournissez le lien de la page, celui de la forge et la section suivante.

## Labyrinthe · activation et séquences cachées

**Start → Libre** permet de tester les 13 escales directement. **Start → Histoire** demande un compte validé et débloque la frise au fil du parcours. **Résumé** donne les commandes et les raccourcis depuis l’interface.

| Action | Résultat |
| --- | --- |
| Entrer dans le portail bleu de 2008, 2019 ou 2024 | Ouvre Le Krach, Le Mur ou le Casino des échos. Le bouton de retour au musée rend le véhicule. |
| Atteindre 2011 puis revenir en 2006 via la frise | Révèle un portail turquoise vers 2011 en mode Histoire. |
| Atteindre 2027 puis revenir en 2025 via la frise | Révèle un portail turquoise vers 2027 en mode Histoire. |
| Entrer dans le portail corail en 2046 | Lance la scène finale puis revient au menu. |
| Rejouer une sortie de niveau en mode Histoire | Rapporte 20 LeoMoney, contre 100 lors du premier passage. |

## Bugs

- **Page blanche après une mise à jour des dépendances.** Arrêtez Vite, lancez `./install --frontend`, puis `./run` afin de recharger la configuration CSS.
- **Le blackjack affiche « La main ne peut pas être chargée ».** Relancez Spring Boot via `./run` pour charger l’API du Krach et appliquer la migration LeoMoney, puis choisissez **Réessayer**.
- **Le pseudo change à la connexion.** C’est un bug volontaire et rare du défi. Le bouton **Rétablir mon pseudo** permet de corriger la saisie.
