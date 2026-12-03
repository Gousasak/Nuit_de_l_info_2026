# Nuit de l’Info 2026 · Musée du temps

Depuis la racine du dépôt, sur macOS ou Linux :

```sh
./install --frontend
./run
```

Ouvrir l’URL affichée par Vite, habituellement `http://localhost:5173`. `Ctrl+C` arrête le serveur.

`./install` prépare aussi les dépendances Spring avec le wrapper Maven du projet. Cette option demande le JDK 27, déclaré dans `backend/demo/pom.xml`. L’accueil tourne avec Vite et fonctionne sans le backend.

Le [guide du backend](backend/demo/README.md) décrit le lancement de PostgreSQL, les migrations et les API du musée.
