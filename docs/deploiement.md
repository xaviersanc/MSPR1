# Déploiement : Supabase + Vercel

Procédure à faire **une fois** par M1. Aucune clé n'est versionnée.

## 1. Supabase (base PostgreSQL)

1. https://supabase.com > *New project* (région UE, ex. Paris/Frankfurt). Noter le mot de passe de la base (gestionnaire de mots de passe, pas dans Git).
2. **SQL Editor** > coller `db/schema.sql` > *Run*. Le script est rejouable.
3. **Project Settings > API** : relever
   - *Project URL* → `SUPABASE_URL`
   - clé **secrète** `sb_secret_...` (ex-`service_role`) → `SUPABASE_SECRET_KEY` (secrète : serveur uniquement, ne jamais la mettre dans une variable `NEXT_PUBLIC_*`, ni dans Git, ni dans le chat d'équipe en clair).
4. En local : `cp .env.example .env.local`, renseigner `SUPABASE_URL` et `SUPABASE_SECRET_KEY`, puis `npm run db:seed` (charge HAC-DATA-001, mots de passe de démo hachés en bcrypt).
5. Contrôle : exécuter `db/verify.sql` (SQL Editor). Attendu : 6 users, 5 preferences, 10 goals, 6 challenges, 10 participations, 8 progress_metrics, 6 contents ; RLS activé sur chaque table, aucune policy, aucun droit pour `anon`/`authenticated`.

Repartir de zéro (dev uniquement) : exécuter `db/reset.sql`, puis `db/schema.sql`, puis `npm run db:seed`.

**Migration depuis l'ancien schéma** (tables `users.id`, `metrics`...) : `db/schema.sql` ne modifie pas une table qui existe déjà. Exécuter d'abord `db/reset.sql` (efface les données, y compris les sessions), puis `db/schema.sql`, puis `npm run db:seed`. Le schéma `auth` de Supabase n'est pas utilisé.

### Schéma de la base

Une seule base, schéma `public`. Les tables se lisent en quatre groupes : référentiels (listes de valeurs), identité et accès, données métier d'un utilisateur, données partagées créées par un admin. `app_settings` (interrupteur du 503) est isolée et n'a aucun lien avec les autres tables.

```mermaid
erDiagram
    %% Référentiels
    category {
        string code PK "ACTIVITE, SOMMEIL, HYDRATATION, STRESS, NUTRITION"
        string label
    }
    unit {
        string code PK "pas/jour, min/jour, L/jour..."
    }
    role {
        string code PK "USER, FUNCTIONAL_ADMIN"
    }
    account_status {
        string code PK "ACTIVE, DISABLED"
    }

    %% Identité et accès
    users {
        string user_id PK "usr-10027, adm-10001"
        string email UK
        string password_hash "bcrypt"
        string display_name
        string role FK
        string account_status FK
        timestamptz created_at
    }
    sessions {
        uuid session_id PK
        string token_hash UK "SHA-256, jeton jamais stocké"
        timestamptz expires_at
        timestamptz created_at
        string user_id FK
    }

    %% Données métier d'un utilisateur
    preferences {
        string preference_id PK
        string frequence_rappel "QUOTIDIEN, HEBDOMADAIRE, AUCUN"
        string moment_prefere "MATIN, MIDI, SOIR"
        boolean notifications
        boolean participation_defis
        string theme_prioritaire FK
        string user_id FK, UK "un seul jeu par utilisateur"
    }
    goals {
        string goal_id PK
        string label
        decimal target_value "> 0"
        decimal current_value ">= 0"
        string status "ACTIVE, SUSPENDED, CLOSED"
        date start_date "facultative"
        date end_date "facultative"
        timestamptz created_at
        string unit FK
        string category FK
        string user_id FK
    }
    progress_metrics {
        string metric_id PK
        date period_start
        date period_end
        string metric_type "6 types, ex. STREAK_DAYS"
        string label
        decimal value
        string unit "texte libre : jours, check-ins"
        string user_id FK
    }
    participations {
        string participation_id PK
        date joined_at
        decimal progress_value ">= 0"
        string status "ACTIVE, LEFT, COMPLETED"
        timestamptz created_at
        string user_id FK
        string challenge_id FK
    }

    %% Données partagées (créées par un admin)
    challenges {
        string challenge_id PK
        string title
        text description
        date start_date
        date end_date
        decimal target_value "> 0"
        string status "OPEN, UPCOMING, CLOSED (stocké, non calculé)"
        timestamptz created_at
        string created_by FK
        string unit FK
        string category FK
    }
    contents {
        string content_id PK
        string title
        string type "ARTICLE, FICHE, CONSEIL"
        string status "DRAFT, PUBLISHED"
        text body "facultatif"
        date published_at "vide si DRAFT"
        date updated_at
        string author_id FK
        string category FK
    }

    %% Technique (aucun lien)
    app_settings {
        text key PK "auth_service_unavailable"
        text value "true ou false"
        timestamptz updated_at
    }

    role ||--o{ users : "attribue"
    account_status ||--o{ users : "qualifie"
    users ||--o{ sessions : "ouvre"
    users ||--o| preferences : "possède"
    category ||--o{ preferences : "thème prioritaire"
    users ||--o{ goals : "possède"
    category ||--o{ goals : "classe"
    unit ||--o{ goals : "mesure"
    users ||--o{ progress_metrics : "possède"
    users ||--o{ participations : "participe"
    challenges ||--o{ participations : "reçoit"
    users ||--o{ challenges : "crée (admin)"
    category ||--o{ challenges : "classe"
    unit ||--o{ challenges : "mesure"
    users ||--o{ contents : "rédige (admin)"
    category ||--o{ contents : "classe"
```

Points de lecture :

- Un utilisateur a **au plus une** ligne `preferences`, et **au plus une** participation `ACTIVE` par défi (index unique partiel). Après `LEFT`, rejoindre à nouveau crée une **nouvelle** ligne.
- Les tables métier ne contiennent que `user_id` : email et nom restent dans `users`.
- `challenges` et `contents` sont créés par un `FUNCTIONAL_ADMIN` (`created_by`, `author_id`) ; l'admin ne lit aucune donnée personnelle.
- `unit` est une clé étrangère pour `goals` et `challenges`, mais pas pour `progress_metrics.unit` (unités d'indicateurs hors liste).

## 2. Vercel (hébergement)

1. https://vercel.com > *Add New > Project* > importer le dépôt GitHub. Framework détecté : Next.js (config dans `vercel.json`, région `cdg1` Paris).
2. **Environment Variables** (cocher Production **et** Preview) :

   | Variable | Valeur |
   |---|---|
   | `SUPABASE_URL` | URL du projet Supabase |
   | `SUPABASE_SECRET_KEY` | clé secrète `sb_secret_...` |
   | `AUTH_SERVICE_URL` | URL publique du déploiement (ex. `https://pulse-xxx.vercel.app`) |

   La commande de build (`npm run build`) construit d'abord l'espace utilisateur React Native (`mobile/`, export web dans `public/`, voir `scripts/build-front.mjs`), puis Next. Les variables `EXPO_PUBLIC_*` finissent dans le navigateur : jamais de secret.

3. *Deploy*. `main` déploie en production, chaque PR obtient une URL de preview.
4. Une fois l'URL connue, mettre à jour `AUTH_SERVICE_URL` puis *Redeploy*.

## 3. Vérification

- `GET https://<url>/api/health` → `{"status":"ok","database":"up","data":"seeded"}`. Un `503 {"status":"degraded","database":"down"}` signifie variables manquantes/erronées ou schéma non appliqué ; `"data":"empty"` signifie base joignable mais `npm run db:seed` jamais lancé.
- Les logs Vercel (*Logs*) ne doivent contenir ni mot de passe ni token.

## 4. Interrupteur du 503 (REC-04)

Commande : `npm run auth:503 -- on` (indisponible), `-- off` (normal), `-- status`. Elle agit sur la table `app_settings`, ligne `auth_service_unavailable`, sans redéploiement : le service d'auth répond alors `503 AUTH_SERVICE_UNAVAILABLE`, et PULSE affiche son message d'indisponibilité. Sans le CLI, modifier la valeur dans *Table Editor* ou en SQL :
`update app_settings set value = 'true', updated_at = now() where key = 'auth_service_unavailable';`


## 5. Base de recette (campagne 2)

REC-04 coupe le service d'auth pour **tous** ceux qui utilisent la même base, production comprise. Deux options :

- **Recommandé : un second projet Supabase « recette »** (gratuit). Appliquer `db/schema.sql` puis `npm run db:seed` avec un `.env.local` qui pointe dessus, et lancer l'application en local (`npm run dev`) ou sur un déploiement *preview* dont les variables `SUPABASE_URL` et `SUPABASE_SECRET_KEY` visent ce projet. `npm run auth:503` n'agit alors que sur la recette.
- **Même base que la production** : prévenir l'équipe, jouer REC-04 en dernier, puis exécuter `npm run auth:503 -- off` et vérifier avec `-- status`. Ne jamais laisser le 503 actif.

Avant la campagne (REC-06, 07, 08, 13 modifient les données) : `npm run db:reset-data -- --yes` supprime les lignes absentes du seed et toutes les sessions, rejoue le seed et remet l'interrupteur 503 sur « disponible », sans toucher au schéma. Ne le lancer que sur la base de **recette** (le script affiche l'hôte visé et exige `--yes`). Ensuite `db/verify.sql`. Pour repartir aussi du schéma : `db/reset.sql`, `db/schema.sql`, `npm run db:seed`. Contrôle rapide : `GET /api/health` renvoie `seeded`.

## 6. Points d'attention

- **`AUTH_SERVICE_URL` et previews** : PULSE appelle le service d'auth par HTTP sur cette URL. Mettre l'URL de production stable. Les URL *preview* sont protégées par défaut (Vercel Authentication) : un appel serveur vers une preview recevrait une page de connexion Vercel, donc un 503. Sur une preview, pointer `AUTH_SERVICE_URL` vers la production, ou désactiver la protection pour les previews.

- Supabase gratuit : le projet se met en pause après ~7 jours d'inactivité. Le réveiller (dashboard) avant la recette et la soutenance.
- `service_role` contourne le RLS : toute route API doit contrôler rôle et propriété côté code.
- Vercel gratuit (Hobby) : les fonctions ont un timeout court, suffisant pour V1.
