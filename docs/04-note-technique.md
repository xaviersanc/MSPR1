# L5 – Note technique

> Responsable : M4, avec M1 (authentification). État du code au 2026-12-04 (branche `dev`, commit cf7930d).
> Lancer le projet : [README](../README.md) · installation détaillée : [installation.md](installation.md).

## Vue d'ensemble

Une seule application **Next.js 15** (React 19, JavaScript ES modules), hébergée sur **Vercel**, avec une base **Supabase** (PostgreSQL). Elle contient deux parties séparées dans le code :

- le **simulateur du service d'authentification** (HAC-API-001), isolé dans `auth/service/` et exposé en HTTP sur `/api/v1/auth/*` ;
- **PULSE V1** : les écrans et les routes métier, qui ne parlent au service d'authentification que **par HTTP**, via un seul client (`auth/authClient.js`) et l'adresse `AUTH_SERVICE_URL`.

```
Navigateur ──► espace utilisateur (React Native / Expo, mobile/, servi par Next) · écrans admin (app/admin)
                 │  mobile/src/api (seul point d'appel des écrans utilisateur), cookie httpOnly
                 ▼
           routes PULSE (app/api/session, preferences, goals, challenges, progress, admin/*)
                 │  lib/guards.js → auth/authClient.js ──HTTP──► /api/v1/auth/{login,me}
                 ▼                                                    │ auth/service/
           Supabase (données métier)  ◄───────────────────────────────┘ (comptes, sessions)
```

## Organisation du code

```
app/api/v1/auth/{login,me}     Simulateur HAC-API-001 (routes HTTP minces)
app/api/session                Connexion et identité côté PULSE (passe par le client auth) ; POST pose le cookie de session, DELETE l'efface
app/api/preferences           Préférences (F2) : lecture et modification de SES préférences
app/api/goals                  Objectifs (F3) : liste, création, modification, progression, statut (SUSPENDED, CLOSED)
app/api/challenges             Défis côté utilisateur (F4) : liste, détail, rejoindre, quitter
app/api/progress               Synthèse de progression (F5), strictement personnelle
app/api/admin/challenges       API d'administration des défis (F6), réservée à FUNCTIONAL_ADMIN
app/api/admin/ping             Route modèle réservée à FUNCTIONAL_ADMIN (REC-12)
app/api/health                 Santé du déploiement et de la base
mobile/src/app                 Écrans utilisateur (React Native, Expo Router) : connexion, tableau de bord, objectifs, défis, progression, préférences ; exportés en web dans public/ et servis par Next sur /, /connexion, /espace/* (next.config.mjs)
app/admin                      Écrans d'administration : liste, création, modification d'un défi
auth/service/                  Zone ISOLÉE du simulateur : logique (authService), jetons, accès Supabase
auth/authClient.js             SEUL appelant du service dans PULSE (URL = AUTH_SERVICE_URL)
auth/errors.js                 Codes et messages d'erreur HAC-API-001
lib/guards.js                  requireAuth, requireRole, withAuth (contrôle d'accès serveur)
lib/domain/                    Règles métier pures, sans framework : préférences, objectifs, défis, progression, règles des défis, service admin
lib/preferences, goals, challenges, progress   Routes (fabriques testables) et dépôts Supabase de F2 à F5 ; chaque requête filtre sur user_id
lib/admin/                     Branchement du domaine admin : routes, dépôt Supabase, identité des pages
lib/http.js, lib/errors.js     Format d'erreur {code, message}, 500 générique sans détail
lib/logger.js                  Journal à liste blanche (jamais de mot de passe ni de jeton)
lib/supabase.js                Client Supabase serveur (clé secrète, `server-only`)
mobile/src/api/                Seul point d'appel du backend pour les écrans (routes F2 à F5 de M2)
mobile/src/session, components Session (SessionProvider), mise en page, composants d'interface accessibles
db/, scripts/                  Schéma SQL, données de démo, seed, interrupteur 503, recette du service d'auth
mobile/                        Application React Native (Expo) de l'espace utilisateur F1 à F5 (M3), exportée en web et servie par Next : le livrable est une application web responsive (le sujet n'attend aucune application mobile native) ; l'usage sur téléphone via Expo est un bonus non évalué
tests/, lib/**/*.test.mjs      Tests node:test (service, client, gardes, cookie de session, identité admin, limitation de connexion, règles et routes admin)
```

## Composants métier principaux

| Composant | Fichiers | Rôle |
|---|---|---|
| Service d'authentification | `auth/service/` | `login` et `me` conformes à HAC-API-001 ; mots de passe bcrypt, jetons opaques, sessions en base |
| Client d'authentification | `auth/authClient.js` | Appelle le service, **contrôle chaque réponse** avant usage, transforme toute réponse anormale en 503 |
| Gardes d'accès | `lib/guards.js` | Lit le jeton dans l'en-tête `Bearer` (outils, recette) ou, à défaut, dans le cookie de session (navigateur, application mobile), demande l'identité au service (`me`), vérifie le rôle avant tout accès aux données |
| Règles des défis | `lib/domain/challenge-rules.mjs` | Champs obligatoires, listes fermées (catégorie, unité, statut), dates, cible > 0 ; un défi CLOSED n'est plus modifiable |
| Administration des défis (F6) | `lib/domain/admin-challenges.mjs`, `lib/admin/` | Lister, créer, modifier ; contrôle du rôle refait dans le service (défense en profondeur) ; réponses sans participant ni progression individuelle |
| Accès aux données des écrans | `mobile/src/api/client.js` | Session par cookie httpOnly (`credentials: include`), appels aux routes F2 à F5 de M2 ; l'identité n'est jamais envoyée, le serveur la lit dans le cookie |
| Limitation de connexion | `lib/rate-limit.js`, `app/api/session/route.js` | 429 après 10 échecs en 15 min par IP + email (en mémoire, par instance) |
| Session côté écran | `mobile/src/session/SessionProvider.js` | Redemande l'identité au serveur à chaque page ; renvoie vers la connexion si la session est absente ou expirée |

Les règles métier sont écrites **sans dépendance à Next.js ni à Supabase** : le stockage est injecté (`repository`). Les tests les vérifient avec un stockage en mémoire et un client d'authentification simulé.

## Dépendances externes

| Dépendance | Usage | Remarque |
|---|---|---|
| Next.js 15, React 19 | Écrans et routes API | Rendu serveur pour l'admin, rendu client pour l'espace utilisateur |
| `@supabase/supabase-js` | Accès à la base PostgreSQL | Clé secrète côté serveur uniquement |
| `bcryptjs` | Hachage des mots de passe de démo | Utilisé par le simulateur et le seed |
| `server-only` | Empêche l'import d'un module serveur dans le navigateur | Protège la clé Supabase |
| Supabase | Base PostgreSQL hébergée | Offre gratuite : mise en pause après ~7 jours d'inactivité |
| Vercel | Hébergement et URL publique | Région `cdg1` (Paris) |

Les tests utilisent le module `node:test` de Node.js, sans dépendance supplémentaire.

## Intégration du service d'authentification

- Le service (`auth/service`) implémente `POST /api/v1/auth/login` et `GET /api/v1/auth/me` avec les codes 200/400/401/403/503. Jeton opaque (256 bits aléatoires), seul son hachage SHA-256 est stocké (`sessions`), expiration 3600 s. Mots de passe en bcrypt.
- PULSE n'appelle jamais le service en direct : tout passe par `auth/authClient.js`, qui lit `AUTH_SERVICE_URL`. Remplacer le service par le vrai ne change que cette variable.
- Le client contrôle chaque réponse avant usage (forme, rôle, statut, `tokenType`, code d'erreur attendu pour le statut). Réponse invalide, inattendue, timeout (5 s) ou erreur réseau = **503 `AUTH_SERVICE_UNAVAILABLE`**, jamais un 500 ni un crash (HAC-TECH-001 §4.5). Le texte d'erreur du service n'est pas relayé.
- **503 reproductible (REC-04)** : `npm run auth:503 -- on` (puis `off`) bascule `app_settings.auth_service_unavailable`, sans redéploiement. Équivalent SQL dans `docs/deploiement.md`.
- 401 identique pour « email inconnu » et « mauvais mot de passe » (hachage factice comparé dans les deux cas) ; 403 seulement si email et mot de passe sont corrects.
- Côté écran, le jeton n'est jamais visible : `POST /api/session` le pose dans un cookie `httpOnly` (`pulse_session`, SameSite=Lax, Secure en production) que le navigateur renvoie seul ; `DELETE /api/session` l'efface. L'identité affichée vient toujours de `GET /api/session`, jamais d'une donnée locale.
- `scripts/recette-auth.mjs` vérifie le contrat en boîte noire : il doit passer contre tout service conforme, y compris le vrai.

## Choix de sécurité et contrôles

- Identité issue du jeton validé (`requireAuth`), jamais d'un identifiant fourni par le client ; rôle contrôlé côté serveur (`requireRole`), 403 `FORBIDDEN` pour un USER sur une route admin. Pour F6, le service refait ce contrôle (défense en profondeur, ACC-SEC-04).
- L'API admin ne renvoie que des défis : aucun participant, aucune progression individuelle (RG-ADM-06).
- Entrées validées sur listes fermées (catégorie, unité, statut) : une valeur hors liste donne 400 sur le champ, jamais une erreur de base.
- Clé secrète Supabase serveur uniquement (`server-only`, jamais `NEXT_PUBLIC_*`) ; RLS activé sans policy sur toutes les tables.
- Erreurs `{code, message}`, 500 générique sans stack trace ; les écrans n'affichent jamais le message du serveur, seulement un texte associé au code. Journal à liste blanche (`status`, `code`, `route`...) : mot de passe, jeton, email jamais écrits. Réponses `Cache-Control: no-store`.

## Limites connues

- **Espace admin (KAN-7), corrigé le 04/12 et vérifié dans un navigateur** : l'identité des pages `app/admin` (rendues côté serveur) vient du cookie de session `httpOnly`, lu avec `cookies()` (asynchrone en Next 15) dans `lib/admin/identity.js`, validé par `authClient.me` ; toute anomalie (jeton absent, expiré, falsifié, compte désactivé, service indisponible) donne `null` : l'espace reste fermé par défaut (PR #25). Les pages refusées répondent 401 ou 403 (PR #37, regroupée dans la PR #41).
- **Déconnexion et cookie** : `SameSite=Lax` protège les POST intersites ; un jeton volé reste valide jusqu'à son expiration (3600 s), faute de route de déconnexion côté service.
- Contenus admin (ARTICLE, FICHE, CONSEIL, en SHOULD) non réalisés : l'onglet est affiché mais désactivé.
- Limitation de débit de la connexion **en mémoire** (par instance serverless) : elle freine un essai répété mais n'est pas partagée entre instances ; une limite globale demande un stockage partagé (V2). Elle ne s'applique pas à `/api/v1/auth/login`, dont le contrat HAC-API-001 est inchangé. Les sessions expirées sont purgées à chaque connexion, sans tâche planifiée.
- CORS pour l'application Expo : en production, seules les origines de `PULSE_APP_ORIGINS` sont autorisées (vide sur Vercel par défaut) ; `localhost:8081` n'est accepté qu'en développement.
- `GET /api/health` ne lit aucune table du simulateur d'authentification : il compte les lignes de `challenges` (table de PULSE, remplie par le seed) pour vérifier que la base est joignable (200 `seeded`) ou vide (503 `empty`, seed à lancer). Réponse minimale, sans détail technique (ANO-03, `lib/health.js`, voir `docs/decisions.md`).
- Pas de route de déconnexion dans HAC-API-001 : PULSE oublie le jeton, la session reste valide en base jusqu'à son expiration.
- Le service d'auth est hébergé dans le même déploiement que PULSE (isolé dans `auth/`, appelé par HTTP) : il partage donc la même base et la même disponibilité.
- Sur les déploiements *preview* Vercel, la protection d'accès de Vercel peut bloquer l'appel du service vers `AUTH_SERVICE_URL` (voir `docs/deploiement.md`).
