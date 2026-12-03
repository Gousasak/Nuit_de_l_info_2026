# Backend du Musée du temps

Spring Boot 4, JDK 27 et PostgreSQL 17. Le code est organisé par fonctionnalité sous `com.example.demo`. Les contrôleurs Spring MVC exposent les modèles en JSON. Le service de personnalisation applique les règles métier et les repositories utilisent Spring JDBC. Les données sont stockées dans PostgreSQL, ce qui permet à plusieurs instances de l’API de partager la même base.

## Démarrage local

Depuis `backend/demo`, avec Docker démarré :

```sh
docker compose up -d --wait postgres
./mvnw spring-boot:run -Dspring-boot.run.profiles=local
```

Le profil `local` utilise la base `musee` sur `127.0.0.1:5432`. Le volume Compose conserve les données après l’arrêt du conteneur. Pour utiliser un PostgreSQL existant, renseigner `DB_URL` (une URL JDBC), `DB_USER` et `DB_PASSWORD`. En dehors du profil local, ces trois variables fournissent la configuration. Les migrations numérotées dans `src/main/resources/db/migration` créent le schéma et chargent les 11 escales au premier démarrage.

## API locale

| Méthode | URL | Résultat |
| --- | --- | --- |
| GET | `/api/v1/epochs` | Escales triées par année |
| GET | `/api/v1/epochs/{year}` | Détail d’une escale |
| POST | `/api/v1/characters` | Crée un personnage et renvoie son identifiant et sa version |
| GET | `/api/v1/characters/{id}` | Lit un personnage |
| PUT | `/api/v1/characters/{id}` | Remplace son apparence avec la version lue précédemment |

```sh
curl -fsS http://127.0.0.1:8080/api/v1/epochs
curl -fsS -X POST http://127.0.0.1:8080/api/v1/characters \
  -H 'Content-Type: application/json' \
  -d '{"appearance":{"name":"Sam","color":"#FFB354","accessory":"Casque"}}'
```

Pour un `PUT`, ajouter `"version": 0` à côté de `appearance`, en reprenant la valeur reçue par le client. Si la version a changé, l’API renvoie `409 Conflict`. `accessory` est facultatif. Le serveur écoute par défaut sur `127.0.0.1` et ce socle est prévu pour un usage local, sans comptes joueurs.

## Vérification

`./mvnw test` lance les tests d’intégration sur une instance PostgreSQL 17 jetable via Testcontainers. Ces tests sont ignorés si Docker est indisponible.
