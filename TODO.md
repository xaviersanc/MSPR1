# TODO – PULSE V1 « Coach & Challenges »

> Seul fichier de suivi des tâches. Le contexte du projet est dans `README.md`, les règles de travail dans `CONTRIBUTING.md`.
> Cocher `[x]` une tâche terminée, dans la PR qui la livre.

## Équipe (seul endroit à modifier)

Remplacer uniquement la colonne **Nom**. Partout ailleurs, on écrit `M1`, `M2`, `M3`, `M4`.

| Code | Nom | Rôle | Relecteur |
|---|---|---|---|
| **M1** | Xavier | Socle et backend : init du projet, Supabase, Vercel, authentification, sécurité | M2 |
| **M2** | Emma | Backend métier : préférences, objectifs, défis, progression | M1 |
| **M3** | Kilian | Frontend : écrans utilisateur, responsive, accessibilité | M4 |
| **M4** | Alexandre | Admin (F6), recette, documents, pilotage | M3 |

Tout le monde contribue au code, relit un autre membre, et doit savoir expliquer le projet entier et sa propre part à la soutenance.

## Cible technique

Un vrai site, pas une maquette : **Vercel** (hébergement) + **Supabase** (base PostgreSQL).

- Proposition : **Next.js** (frontend et routes API dans un seul projet), `@supabase/supabase-js` côté serveur uniquement. M1 confirme ou change dans `docs/decisions.md`.
- Le service d'authentification suit le contrat **HAC-API-001** (`POST /api/v1/auth/login`, `GET /api/v1/auth/me`, codes 200/400/401/403/503). Il vit dans une zone isolée du code (`auth/`), et le reste de PULSE ne l'appelle que par HTTP via `AUTH_SERVICE_URL`. Remplacer par le vrai service ne doit changer que cette URL.
- Les droits se contrôlent côté serveur. La clé Supabase `service_role` ne quitte jamais le serveur (jamais de variable `NEXT_PUBLIC_*` pour elle). RLS activé sur toutes les tables.

---

## M1 – Socle et backend (Xavier)

**Bloquant pour les autres : à livrer en premier (itération 1).**

### Initialisation
- [x] Créer le projet Next.js à la racine, mettre à jour `package.json` racine
- [x] Supprimer le squelette obsolète `simulator/` et `pulse/` (plus référencé par le `package.json` racine)
- [x] Créer le projet Supabase, relever URL et clé secrète
- [x] Créer le projet Vercel relié au dépôt GitHub, déploiement automatique de `main` + previews de PR
- [x] Variables d'environnement (Vercel + `.env.local`) et mise à jour de `.env.example` : `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `AUTH_SERVICE_URL`
- [x] Brancher `develop`, protéger `main` (PR obligatoire)

### Base de données
- [x] Script SQL versionné `db/schema.sql` : users, sessions, preferences, goals, challenges, participations, metrics, contents, app_settings
- [x] Contrainte « une seule participation ACTIVE par (user, défi) » en base (index unique partiel)
- [x] RLS activé sur toutes les tables, accès uniquement via le serveur
- [x] Script de seed `db/seed` depuis HAC-DATA-001 : décimales à virgule (`7,5`) et booléens `VRAI/FAUX` à convertir, statuts de défis **stockés** (ne pas les calculer depuis les dates), mots de passe **hachés** (bcrypt/argon2), jamais en clair
- [ ] Donner à M2, M3 et M4 le schéma et les accès (clé `service_role` en privé, jamais dans Git)

### Authentification (HAC-API-001)
- [x] `POST /api/v1/auth/login` : 200 (`userId, email, displayName, role, accountStatus, accessToken, tokenType:"Bearer", expiresIn:3600`), 400 (champ absent **ou chaîne vide**), 401 (sans révéler si l'email existe), 403 (compte DISABLED, **uniquement si email et mot de passe sont corrects**)
- [x] `GET /api/v1/auth/me` : 200 sans token dans la réponse, 401 `AUTH_INVALID_TOKEN`
- [x] Erreurs au format `{code, message}`, JSON camelCase, dates ISO 8601 UTC
- [x] Jeton **opaque** (aléatoire, stocké haché dans `sessions`, avec expiration)
- [x] Mécanisme **503** `AUTH_SERVICE_UNAVAILABLE` : proposition = interrupteur dans la table `app_settings` (pas besoin de redéployer sur Vercel). **Fait** : `npm run auth:503 -- on|off`, documenté dans `docs/deploiement.md` et `docs/04-note-technique.md` (REC-04)
- [x] Aucun mot de passe renvoyé ni journalisé
- [x] Tests `node:test` sur les 5 codes

### Client auth et sécurité côté PULSE
- [x] Client auth unique `auth/authClient` : seul appelant du service, URL via `AUTH_SERVICE_URL`, réponses **contrôlées avant usage**, réponse invalide ou inattendue gérée comme une indisponibilité (HAC-TECH-001 §4.5)
- [x] Middleware `requireAuth` et `requireRole` : l'identité vient du jeton validé, jamais d'un id fourni par le client
- [x] Gestionnaire d'erreurs commun : pas de stack trace, pas de détail technique
- [x] Journaux sans mot de passe, sans token, sans donnée individuelle sensible
- [x] Livrer REC-01 à 05 et REC-12 (USER refusé sur l'admin par accès direct)

---

## M2 – Backend métier

*Démarre après le socle de M1 (schéma + auth). En attendant : préparer les règles de gestion et les cas de test.*

### F2 – Préférences (US-PREF-01, 02)
- [x] Lire et modifier ses préférences. Thème : ACTIVITE, SOMMEIL, HYDRATATION, STRESS, NUTRITION. Fréquence : QUOTIDIEN, HEBDOMADAIRE, AUCUN. Moment : MATIN, MIDI, SOIR. Notifications et participation aux défis : booléens. *Fait : `GET/PATCH /api/preferences` (`lib/domain/preferences.mjs`, tests `node:test`). REC-06 vérifié sur Supabase réel le 4/12 (`scripts/recette-metier.mjs`).*
- [x] Toute autre valeur est refusée (400)

### F3 – Objectifs (US-GOAL-01 à 04)
*Fait : `GET/POST /api/goals`, `GET/PATCH /api/goals/:id`, `PATCH /api/goals/:id/progress`, `PATCH /api/goals/:id/status` (`lib/domain/goals.mjs`).*
- [x] Création : libellé, catégorie, **cible > 0**, unité obligatoires, état ACTIVE
- [x] Modifier (ACTIVE), suspendre, clôturer, mettre à jour la progression (jamais négative)
- [x] SUSPENDED : consultable et clôturable. **CLOSED : plus modifiable**
- [x] Un utilisateur ne voit et ne modifie que **ses** objectifs (changer l'id dans l'URL donne 403 ou 404) *(404 : on ne révèle pas l'existence de l'objectif d'un autre)*

### F4 – Défis côté utilisateur (US-CHAL-01 à 05)
*Fait : `GET /api/challenges`, `GET /api/challenges/:id`, `POST /api/challenges/:id/join`, `POST /api/challenges/:id/leave` (`lib/domain/challenges.mjs`).*
- [x] Lister, consulter (UPCOMING et CLOSED restent consultables)
- [x] Rejoindre : seulement si OPEN. Doublon refusé (**Alex a déjà chl-001**). Répéter l'action ne crée pas de doublon *(vérifié : 5 envois simultanés → une seule participation)*
- [x] Quitter → LEFT. Après LEFT, on peut rejoindre de nouveau (chl-002) : *tranché dans `docs/decisions.md` : nouvelle ligne de participation, la LEFT est conservée*
- [x] Cas de démo : chl-005 (inscription normale), chl-001 (doublon), chl-002 (après LEFT), chl-003 et chl-004 (refus)

### F5 – Progression (US-PROG-01, 02)
*Fait : `GET /api/progress` (`lib/domain/progress.mjs`).*
- [x] Synthèse personnelle : objectifs, participations, métriques. Aucun classement nominatif
- [x] État vide explicite (pas une erreur) : Alex n'a aucune métrique `WELLBEING_CHECKINS` ni `HYDRATION_DAYS` *(liste `missingMetrics` dans la réponse)*

### Qualité
- [x] Tests `node:test` sur les règles de gestion (RG-GOAL, RG-CHAL) *(`lib/domain/goals.test.mjs`, `challenges.test.mjs`, `progress.test.mjs` : 35 tests)*
- [x] Livrer REC-06 à 10 *(API vérifiée sur Supabase réel avec REC-S3 à S5, S7, S8 : `PULSE_URL=… node --env-file=.env.local scripts/recette-metier.mjs`, 42 vérifications, la base est remise en état à la fin. Branchement des écrans `mobile/` : M3. Reste à M4 : exécution à l'écran dans `docs/03-recette.md`)*

---

## M3 – Frontend

*Peut démarrer dès l'init de M1 (layout, thème, composants). Ouvrir à la main `07_HAC-UX-001` (PDF image) pour les maquettes.*

- [x] Layout responsive, navigation, composants communs (boutons, formulaires, messages)
- [x] Écran de connexion : messages **distincts** pour 401 (identifiants), 403 (compte désactivé), 503 (service indisponible)
- [x] Contexte utilisateur et rôle, déconnexion, session expirée (cookie httpOnly, « compte désactivé » distinct)
- [x] Écran préférences (F2) avec validation et confirmation visible *(branché sur `/api/preferences` de M2)*
- [x] Écrans objectifs (F3) : liste, création, modification, suspension, clôture, progression
- [x] Écrans défis (F4) : liste, détail, rejoindre, quitter, messages de refus clairs (doublon, CLOSED, UPCOMING)
- [x] Écran progression (F5) avec états vides utiles
- [x] Garde de routes par rôle (en complément du contrôle serveur, pas à sa place)
- [x] Tous les appels au backend passent par un seul module (`mobile/src/api`, ex-`services/api`)
- [x] Ton sobre et rassurant, sans formulation culpabilisante ni médicale
- [x] Accessibilité : contrastes, labels, navigation clavier ; test sur mobile (375 px) : voir `docs/accessibilite.md`
- [x] Brancher F3, F4, F5 sur les routes de M2 (#40), puis retirer `demoBackend` *(fait le 04/12 : faux backend, données de démo et bandeau supprimés)*

---

## M4 – Admin, recette et documents (Alexandre)

### F6 – Administration (US-ADM-01 à 03)
- [x] Routes admin défis, réservées à `FUNCTIONAL_ADMIN` (contrôle serveur via `requireRole` de M1). *Fait : `/api/admin/challenges` (liste, création, détail, modification), rôle contrôlé côté serveur dans `lib/domain/admin-challenges.mjs`. Identité des pages branchée sur le cookie de session (`lib/admin/identity.js`, KAN-7) ; fermé par défaut, 8 tests.*
- [x] Lister, créer, modifier un défi : titre, catégorie, description, période, cible, unité, statut cohérent obligatoires (`lib/domain`, tests `node:test`, un défi CLOSED n'est plus modifiable ; à valider sur Supabase réel avec REC-13)
- [ ] Écrans admin (Léa Bernard : adm-10001) et refus propre pour un USER. *Fait : écrans `app/admin` (liste, création, détail). Auth branchée (cookie) ; reste la passe navigateur : refus USER et écrans de Léa (recette 2).*
- [ ] *(SHOULD, itération 3 si capacité)* Contenus ARTICLE/FICHE/CONSEIL, statuts DRAFT/PUBLISHED, un DRAFT n'est pas publié
- [x] Pas d'accès admin générique aux données personnelles (l'admin ne lit que la table des défis)
- [ ] Livrer REC-11 et 13 (l'auth de M1 est dans `dev`). *REC-11 conforme en passe locale le 04/12 ; REC-13 : page de création accessible, création non exécutée (base commune), à rejouer sur une base rejouée.*

### Documents et pilotage
- [x] **L1** `docs/01-prise-en-charge.md` : hypothèses et risques (signaler au Produit RG-CHAL-09 / ACC-CHAL-09 inexistants)
- [x] **L2** `docs/02-pilotage.md` : itérations réelles, arbitrages. *Fait : backlog opérationnel, charge, définition de terminé ; colonne « Réalisé » remplie au 04/12 à partir de l'historique git et des PR (PR #29).*
- [x] **L5** `docs/04-note-technique.md` : à jour au 04/12 (session par cookie, pages admin, limites ; PR #27). À relire après les routes de M2.
- [ ] **L6** `docs/03-recette.md` : exécuter REC-01 à 13, consigner résultats et anomalies. *Fait : plan de recette, campagne 1 (27/11, API) et campagne 2 (04/12, passe HTTP locale : REC-11 et 12 conformes), ANO-01 et 02 corrigées, ANO-03 acceptée (PR #26). Reste : REC-06 à 10 (routes de M2), REC-04 et 13 en API (base rejouée), REC-S11 (journaux Vercel), passe visuelle dans un navigateur pour passer ANO-01 et 02 en « Vérifiée ».*
- [ ] **L7** `docs/05-bilan-v2.md`. *Pré-rempli avec les limites assumées dès le cadrage ; retour d'expérience et dette à l'itération 4.*
- [ ] **L8** `docs/06-revue-de-version.md` : plan de l'oral, démo minutée, questions du jury (fait) ; diapositives à produire
- [ ] Tenir ce TODO à jour, animer le point d'équipe de début d'itération

---

## Tous (M1 à M4)

- [ ] Au moins 1 relecteur par PR (voir tableau d'équipe), PR liée à une story
- [ ] Vérifications automatisées simples (`npm test`)
- [ ] Itération 3 : revue croisée, zéro anomalie critique
- [ ] Itération 4 : répétition de la démo, chacun sait expliquer le code, la sécurité, l'intégration auth et sa contribution
- [ ] Démo obligatoire : connexion + au moins une erreur (401 **ou** 503)

## Bloquants d'acceptation (à ne jamais laisser)

- App non lançable depuis le dépôt, ou écrans statiques
- Service d'auth absent ou contourné (PULSE doit l'appeler par HTTP)
- USER qui accède à l'admin
- Mot de passe ou information sensible dans une réponse, un écran **ou un journal**
- Création ou modification de défi impossible
- Erreurs d'auth non maîtrisées, données réelles

## Décisions à consigner dans `docs/decisions.md`

- [x] Stack (Next.js + Supabase + Vercel) : M1
- [x] Mécanisme du 503 : M1
- [x] Ré-inscription après LEFT : nouvelle participation ou réactivation : M2 (nouvelle ligne de participation, la LEFT est conservée)
- [ ] Réactivation d'un objectif SUSPENDED (optionnelle) : M2 (implémenté sans réactivation en V1 : SUSPENDED → CLOSED seulement ; reste à l'écrire dans `docs/decisions.md`)
- [x] Contenus admin : faire ou non : M4 (itération 3 si capacité, voir `docs/decisions.md`)

## Planning indicatif (21 h)

| Itération | Durée | Contenu |
|---|---|---|
| 0 Cadrage | 2 h | Docs lus, L1, stack, dépôt, ce TODO |
| 1 Socle | 5 h | M1 : init, Supabase, Vercel, auth ; M3 : layout ; M2/M4 : préparation |
| 2 Parcours | 7 h | F2 à F6 en back et front |
| 3 Qualité | 4 h | Revue croisée, anomalies, L5, L6 |
| 4 Soutenance | 3 h | L7, L8, répétition |
