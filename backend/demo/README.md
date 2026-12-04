# Backend du Musée du temps

Spring Boot 4, JDK 27 et PostgreSQL 17. Le code est organisé par fonctionnalité sous `com.example.demo`. Les contrôleurs Spring MVC exposent les modèles en JSON. Le service de personnalisation applique les règles métier et les repositories utilisent Spring JDBC. Les données sont stockées dans PostgreSQL, ce qui permet à plusieurs instances de l’API de partager la même base.

## Démarrage local

Depuis la racine, `./run` démarre le musée complet et `./run --backend-only` lance le backend seul.

Depuis `backend/demo`, avec Docker démarré :

```sh
docker compose up -d --wait postgres
./mvnw spring-boot:run -Dspring-boot.run.profiles=local
```

Le profil `local` utilise la base `musee` sur `127.0.0.1:5432`. Le volume Compose conserve les données après l’arrêt du conteneur. Pour utiliser un PostgreSQL existant, renseigner `DB_URL` (une URL JDBC), `DB_USER` et `DB_PASSWORD`. En dehors du profil local, ces trois variables fournissent la configuration. Les migrations numérotées dans `src/main/resources/db/migration` créent le schéma et chargent les 13 escales au premier démarrage.

En développement, Vite transmet `/api` à Spring Boot sur `http://127.0.0.1:8080`. `MUSEE_API_URL` permet de changer cette adresse. Pour un hébergement HTTPS, servir le front et `/api` sur la même origine. Le cookie sécurisé est activé par défaut hors du profil `local`.

## API locale

| Méthode | URL | Résultat |
| --- | --- | --- |
| GET | `/api/v1/epochs` | Escales triées par année |
| GET | `/api/v1/epochs/{year}` | Détail d’une escale |
| POST | `/api/v1/characters` | Crée un personnage et renvoie son identifiant et sa version |
| GET | `/api/v1/characters/{id}` | Lit un personnage |
| PUT | `/api/v1/characters/{id}` | Remplace son apparence avec la version lue précédemment |
| GET | `/api/v1/auth/session` | Renvoie le pseudo connecté ou `401` |
| POST | `/api/v1/auth/register` | Crée un compte et ouvre sa session |
| POST | `/api/v1/auth/login` | Ouvre la session d’un compte existant |
| POST | `/api/v1/auth/logout` | Ferme la session |
| PUT | `/api/v1/auth/password` | Vérifie le mot de passe actuel et ferme les sessions après modification |
| GET | `/api/v1/avatar` | Lit l’avatar du compte connecté ou renvoie `404` avant sa création |
| PUT | `/api/v1/avatar` | Crée ou modifie l’avatar du compte connecté |
| PUT | `/api/v1/progress` | Sauvegarde la dernière escale du compte connecté |

```sh
curl -fsS http://127.0.0.1:8080/api/v1/epochs
```

Pour un `POST` ou un `PUT`, récupérer le jeton avec `GET /api/v1/auth/csrf`, conserver le cookie et envoyer `token` dans l’en-tête indiqué par `headerName`. L’inscription et la connexion attendent les champs JSON `username` et `password`. Le site envoie aussi l’objet `avatar` lors de l’inscription pour l’enregistrer dans la même transaction que le compte. Les pseudos sont uniques à la casse près. Les sessions sont stockées dans PostgreSQL et leur cookie HttpOnly est conservé jusqu’à 30 jours.

Pour modifier un personnage, ajouter `"version": 0` à côté de `appearance`, en reprenant la valeur reçue par le client. Si la version a changé, l’API renvoie `409 Conflict`. `accessory` est facultatif.

## Vérification

`./mvnw test` lance les tests d’intégration sur une instance PostgreSQL 17 jetable via Testcontainers. Ces tests sont ignorés si Docker est indisponible.
