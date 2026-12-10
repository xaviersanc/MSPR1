# PULSE V1 « Coach & Challenges »

![Node.js](https://img.shields.io/badge/Node.js-%E2%89%A520-5FA04E?logo=nodedotjs&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ES_modules-F7DF1E?logo=javascript&logoColor=black)
![Next.js](https://img.shields.io/badge/Next.js-15-000000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Supabase](https://img.shields.io/badge/Supabase-base_de_donn%C3%A9es-3FCF8E?logo=supabase&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-SQL-4169E1?logo=postgresql&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-h%C3%A9bergement-000000?logo=vercel&logoColor=white)
![Tests](https://img.shields.io/badge/tests-node%3Atest-339933?logo=nodedotjs&logoColor=white)

Application web de prévention et de bien-être pour les salariés de **HealthAI Coach** (entreprise fictive) : préférences, objectifs personnels, défis collectifs, progression et espace d'administration. Projet MSPR TPRE501, EPSI, 2026-27.

PULSE V1 et le **simulateur du service d'authentification** (contrat HAC-API-001) forment une seule application Next.js. PULSE appelle le simulateur par HTTP à l'adresse `AUTH_SERVICE_URL`, comme il appellerait le vrai service : le remplacer ne change que cette valeur.

## Lancer le projet

Prérequis : **Node.js 22.13 ou plus (ou 24.3 ou plus)**, exigé par Expo SDK 58 pour construire l'espace utilisateur, et un **projet Supabase** dont le schéma est appliqué (`db/schema.sql`, voir [installation](docs/installation.md)).

```bash
npm install
cp .env.example .env.local     # renseigner SUPABASE_URL, SUPABASE_SECRET_KEY, AUTH_SERVICE_URL
npm run db:seed                # une seule fois : charge les données de démo
npm run dev                    # PULSE + simulateur sur http://localhost:3000
```

**Premier `npm run dev` : environ 1 à 5 minutes, connexion internet nécessaire.** Avant de démarrer, il construit l'espace utilisateur (application React Native de `mobile/`) : installation de ses dépendances puis export web dans `public/`. Les lancements suivants sont immédiats. Détails : [installation](docs/installation.md#espace-utilisateur-application-expo).

Ouvrir http://localhost:3000/connexion et se connecter avec un compte de démo :

| Compte | Mot de passe | Rôle |
|---|---|---|
| `alex.martin@demo.healthaicoach.fr` | `DemoPassword!` | Utilisateur |
| `lea.bernard@demo.healthaicoach.fr` | `AdminDemo!` | Administratrice (accès à `/admin`) |
| `thomas.roy@demo.healthaicoach.fr` | `DemoPassword!` | Compte désactivé (refusé) |

Vérifier l'installation : http://localhost:3000/api/health doit répondre `"status":"ok"`.

## Commandes utiles

| Commande | Effet |
|---|---|
| `npm run dev` | Lance l'application en développement (construit l'espace utilisateur au premier lancement) |
| `npm run build:front` | Reconstruit l'espace utilisateur après une modification de `mobile/` |
| `npm run dev:front` | Espace utilisateur avec rechargement à chaud sur http://localhost:8081 (Next lancé à côté) |
| `npm test` | Tests unitaires |
| `npm run auth:503 -- on` / `off` | Rend le service d'auth indisponible (503), puis le rétablit (recette REC-04) |
| `node scripts/recette-auth.mjs` | Recette automatique du contrat HAC-API-001 (application lancée, `AUTH_SERVICE_URL` défini) |
| `npm run build && npm start` | Version de production |

## Documentation

| Pour… | Lire |
|---|---|
| Installer pas à pas, configurer, dépanner | [docs/installation.md](docs/installation.md) |
| Déployer sur Supabase et Vercel | [docs/deploiement.md](docs/deploiement.md) |
| Comprendre le sujet, les règles métier et la recette attendue | [docs/00-synthese-projet.md](docs/00-synthese-projet.md) |
| Contribuer : branches, commits, revues, sécurité | [CONTRIBUTING.md](CONTRIBUTING.md) |
| Décisions d'équipe | [docs/decisions.md](docs/decisions.md) |
| L1 Prise en charge · L2 Pilotage | [docs/01-prise-en-charge.md](docs/01-prise-en-charge.md) · [docs/02-pilotage.md](docs/02-pilotage.md) |
| L5 Note technique · L6 Recette · L7 Bilan et V2 | [docs/04-note-technique.md](docs/04-note-technique.md) · [docs/03-recette.md](docs/03-recette.md) · [docs/05-bilan-v2.md](docs/05-bilan-v2.md) |
| L8 Revue de version et support de soutenance | [docs/06-revue-de-version.md](docs/06-revue-de-version.md) · [docs/soutenance/](docs/soutenance/) |
| Dossier fourni (cahier des charges, annexes HAC-*) | [Doc public/](Doc%20public/) |

## Organisation du dépôt

```
app/            Écrans d'administration et routes API, dont le simulateur /api/v1/auth
auth/           Client du service d'auth (seul point d'appel) et simulateur
lib/            Gardes de rôle, erreurs, journalisation, logique d'administration
mobile/         Espace utilisateur F1–F5 (M3) en React Native (Expo) : servi en web par Next sur /, /connexion, /espace ; aussi lançable sur téléphone. Voir mobile/README.md
db/             Schéma, données de démo (HAC-DATA-001), scripts SQL
scripts/        Seed, interrupteur du 503, recette du service d'auth
tests/          Tests unitaires
docs/           Livrables et documentation
```

## Équipe et suivi

M1 Xavier (socle, authentification) · M2 Emma (backend métier) · M3 Kilian (interface) · M4 Alexandre (administration, recette, documents). Les tâches sont suivies dans Jira (projet KAN).
