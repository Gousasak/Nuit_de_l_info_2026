# Nuit de l’Info 2026 · Musée du temps

Depuis la racine du dépôt, sur macOS ou Linux :

```sh
./install --frontend
./run
```

Avec Docker démarré et le JDK 27 installé, `./run` lance PostgreSQL, Spring Boot puis Vite. Ouvrir l’URL affichée, habituellement `http://localhost:5173`. Si le musée est déjà ouvert avec Vite, `./run` démarre le backend et réutilise le front existant.

`./run --backend-only` lance le backend seul. `./run --frontend` lance Vite seul pour travailler sur l’interface. `Ctrl+C` arrête les processus lancés dans ce terminal. Le conteneur PostgreSQL conserve les comptes dans son volume.

`./install` prépare aussi les dépendances Spring via le wrapper Maven du projet.

Le [guide du backend](backend/demo/README.md) décrit le lancement de PostgreSQL, les migrations et les API du musée.
