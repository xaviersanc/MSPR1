# Installation et lancement en local

> Retour au [README](../README.md). Déploiement Supabase + Vercel : [`deploiement.md`](deploiement.md).

PULSE V1 et le simulateur du service d'authentification (HAC-API-001) forment **une seule application Next.js** : le simulateur répond sur `/api/v1/auth/*`, et PULSE l'appelle **par HTTP** à l'adresse `AUTH_SERVICE_URL`, comme il appellerait le vrai service. Lancer l'application démarre donc les deux.

## Prérequis

- **Node.js 22.13 ou plus (ou 24.3 ou plus)** (`node -v`) et npm. C'est le minimum d'Expo SDK 58 et de React Native 0.88, qui construisent l'espace utilisateur ; avec Node 20, `npm run dev` échoue à l'export du front. Testé avec Node 24.
- Un projet **Supabase** (PostgreSQL, offre gratuite suffisante) : le simulateur y lit les comptes de démo, PULSE y range les données métier. Création du projet et application du schéma : [`deploiement.md`](deploiement.md) §1.
- **Connexion internet** au premier lancement (dépendances npm de la racine et de `mobile/`).
- **Environ 1 Go d'espace disque** : `node_modules` de la racine (≈ 335 Mo) et de `mobile/` (≈ 430 Mo).
- Facultatif : un compte **Vercel** pour le déploiement (même document, §2).

## Installation

```bash
git clone <url-du-dépôt> && cd MSPR1
npm install
cp .env.example .env.local     # fichier local, jamais versionné
```

`npm install` n'installe que la racine. Les dépendances de l'espace utilisateur (`mobile/`) sont installées automatiquement au premier `npm run dev` (voir [plus bas](#espace-utilisateur-application-expo)).

## Configuration (`.env.local`)

| Variable | Valeur | Rôle |
|---|---|---|
| `SUPABASE_URL` | *Project URL* du projet Supabase | Accès à la base, côté serveur uniquement |
| `SUPABASE_SECRET_KEY` | clé secrète `sb_secret_...` | Idem. **Jamais** dans Git ni dans une variable `NEXT_PUBLIC_*` |
| `AUTH_SERVICE_URL` | `http://localhost:3000` en local, l'URL publique sur Vercel | Adresse du service d'authentification. Remplacer le simulateur par le vrai service ne change **que** cette valeur |

## Base de données (une fois)

1. Supabase > *SQL Editor* : exécuter `db/schema.sql` (rejouable).
2. `npm run db:seed` : charge les données de HAC-DATA-001 (mots de passe de démo hachés en bcrypt).
3. Contrôle facultatif : exécuter `db/verify.sql` (6 users, 5 preferences, 10 goals, 6 challenges, 10 participations, 8 progress_metrics, 6 contents).

Repartir de zéro : `db/reset.sql`, puis `db/schema.sql`, puis `npm run db:seed`.

## Lancer

```bash
npm run dev                    # PULSE + simulateur sur http://localhost:3000
```

| Adresse | Contenu |
|---|---|
| `http://localhost:3000/connexion` | Écran de connexion PULSE |
| `http://localhost:3000/espace` | Espace utilisateur (F2 à F5) |
| `http://localhost:3000/admin` | Espace d'administration (F6), réservé à `FUNCTIONAL_ADMIN` |
| `http://localhost:3000/api/health` | Santé : `{"status":"ok","database":"up","data":"seeded"}` attendu |
| `http://localhost:3000/api/v1/auth/login` et `/me` | Simulateur HAC-API-001 |

Comptes de démo : `alex.martin@demo.healthaicoach.fr` / `DemoPassword!` (USER), `lea.bernard@demo.healthaicoach.fr` / `AdminDemo!` (admin), `thomas.roy@demo.healthaicoach.fr` / `DemoPassword!` (compte DISABLED, refusé en 403). Liste complète : [synthèse §4](00-synthese-projet.md#4-données-de-référence-hac-data-001-classeur-excel-7-onglets).

Si `/api/health` répond `503` : `"database":"down"` signale des variables absentes ou un schéma non appliqué, `"data":"empty"` un seed jamais lancé.

Version de production : `npm run build && npm start`. Sur Vercel, `AUTH_SERVICE_URL` doit pointer vers l'URL de **production** (les previews sont protégées, voir [`deploiement.md`](deploiement.md) §6).

## Espace utilisateur (application Expo)

L'espace utilisateur (`/`, `/connexion`, `/espace/*`) est une application **React Native (Expo)** rangée dans `mobile/`. Elle est **exportée en web** puis **servie par Next sur la même origine que l'API** : le cookie de session httpOnly fonctionne sans CORS. Le livrable V1 est l'application web responsive ; le même code pourra servir l'application mobile de la plateforme en V2. L'administration (`/admin`) est faite en Next et n'est pas concernée.

**Ce que fait le premier `npm run dev`** (script `predev` → `scripts/build-front.mjs --if-absent`) :

1. si `mobile/node_modules` n'existe pas : `npm ci` dans `mobile/` ;
2. `expo export --platform web` ;
3. copie du résultat dans `public/` (`pulse.html`, `_expo/`, `assets/`, `favicon.ico`, ignorés par Git) ;
4. démarrage de Next.

Durée mesurée le 04/12 sur un clone neuf (Windows 11, Node 24, cache npm déjà rempli) : `npm ci` racine 25 s, construction du front 40 s. **Sur une machine sans cache npm, compter plusieurs minutes** (téléchargement d'environ 430 Mo pour `mobile/`). Les lancements suivants ne reconstruisent rien.

| Situation | Commande |
|---|---|
| Après une modification de `mobile/` | `npm run build:front`, puis recharger la page |
| Travailler sur les écrans avec rechargement à chaud | `npm run dev` dans un terminal, `npm run dev:front` dans un autre, puis http://localhost:8081 (l'origine 8081 est autorisée en CORS en développement) |
| Version de production (identique à Vercel) | `npm run build && npm start` : `build` reconstruit toujours le front, puis Next |
| Lancer sur téléphone (hors périmètre V1, préparation V2) | voir [`mobile/README.md`](../mobile/README.md) |

**Dépannage**

- Page blanche ou 404 sur `/connexion` : le front n'est pas construit. Lancer `npm run build:front`.
- Écran ancien après un `git pull` : `predev` ne reconstruit pas un front déjà présent. Lancer `npm run build:front`.
- Échec de `npm ci` dans `mobile/` (réseau, proxy) : relancer `npm --prefix mobile ci`, puis `npm run build:front`.
- Les variables `EXPO_PUBLIC_*` finissent dans le navigateur : jamais de secret. Le build fixe `EXPO_PUBLIC_API_URL=/` (même origine).

## Simuler l'indisponibilité du service (REC-04)

```bash
npm run auth:503 -- on         # le simulateur répond 503 AUTH_SERVICE_UNAVAILABLE
npm run auth:503 -- status
npm run auth:503 -- off        # retour à la normale
```

L'interrupteur est une ligne de la table `app_settings` : effet immédiat, sans redémarrage ni redéploiement. PULSE affiche alors un message d'indisponibilité, distinct de celui des mauvais identifiants (401).

## Vérifications automatisées

```bash
npm test                                                         # tests unitaires (node --test)
AUTH_SERVICE_URL=http://localhost:3000 node scripts/recette-auth.mjs                  # recette boîte noire HAC-API-001, application lancée
AUTH_SERVICE_URL=http://localhost:3000 node scripts/recette-auth.mjs --indisponible   # idem pour REC-04, après auth:503 -- on
```

`recette-auth.mjs` ne s'appuie que sur le contrat HAC-API-001 : il doit passer contre tout service conforme, y compris le vrai.

## Conventions

Branches, format des commits, revues et checklist de sécurité : [`CONTRIBUTING.md`](../CONTRIBUTING.md). Décisions d'équipe : [`decisions.md`](decisions.md).
