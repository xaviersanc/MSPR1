# L6 – Dossier de recette

> Responsable : M4 (voir `TODO.md`). Maximum 5 pages. Source des scénarios : HAC-ACC-001 §11 (REC-01 à 13), complétés par des scénarios de la Squad (REC-S*).
> Le cahier ci-dessous est rédigé **avant** le code : les résultats attendus viennent des contrats (HAC-API-001, HAC-PROD-001, HAC-DATA-001). Pendant la campagne, on remplit seulement les colonnes Résultat, Date et Anomalie.

## 1. Conditions de la campagne

| Élément | Valeur |
|---|---|
| Version testée | Commit `……` de `main` (à noter à chaque campagne). **Campagne 1 (27/11)** : `dev` ad0f44f (code), en local |
| Environnement | Local (`npm run dev`, procédure du README) **et** déploiement Vercel |
| URL du service d'authentification | Valeur de `AUTH_SERVICE_URL` utilisée |
| Données | Seed HAC-DATA-001 **rejoué juste avant la campagne** (REC-07, 08 et 13 modifient les données). Campagne 1 : base Supabase de l'équipe, non rejouée, aucun scénario qui écrit des données |
| Navigateurs | Un navigateur de bureau + un affichage mobile (outils de développement, 375 px) |
| Exécutant | M4, avec le responsable du scénario en cas d'échec |
| Preuves | Capture d'écran ou sortie de script dans `docs/recette/` (campagne 1 : `2026-11-27-auth.txt`, `-admin.txt`, `-S2.txt`) |
| Automatisation | Côté API, REC-01 à 03, 05, S1 et le rôle de Léa : `AUTH_SERVICE_URL=… node scripts/recette-auth.mjs` (48 vérifications du contrat HAC-API-001) ; REC-04 : même commande avec `--indisponible`, après activation du 503. Les écrans restent à vérifier à la main. |
| Tests unitaires F6 | `node --test "lib/domain/*.test.mjs"` (règles et service admin) |

Comptes (mots de passe de démonstration de HAC-DATA-001, jamais d'autres) :

| Compte | Rôle / état | Mot de passe | Utilisé par |
|---|---|---|---|
| alex.martin@demo.healthaicoach.fr (usr-10027) | USER / ACTIVE | `DemoPassword!` | REC-01, 02, 05 à 10, 12 |
| thomas.roy@demo.healthaicoach.fr (usr-10029) | USER / DISABLED | `DemoPassword!` | REC-03 |
| lea.bernard@demo.healthaicoach.fr (adm-10001) | FUNCTIONAL_ADMIN / ACTIVE | `AdminDemo!` | REC-11, 13 |

**Règles de verdict** : *OK* = tous les résultats attendus sont observés ; *KO* = au moins un écart, qui ouvre une anomalie (§4) ; *Bloqué* = le scénario ne peut pas être exécuté. Une anomalie est **critique** si elle empêche un scénario REC ou viole la sécurité (cahier des charges §4.1) ou la confidentialité (§4.5).

## 2. Synthèse des résultats

| ID | Scénario | Resp. | Résultat | Date | Anomalie |
|---|---|---|---|---|---|
| REC-01 | Connexion Alex Martin (USER) | M1 | OK (API) | 27/11 |  |
| REC-02 | Mauvais identifiants (401, sans fuite d'existence) | M1 | OK (API) | 27/11 |  |
| REC-03 | Compte DISABLED Thomas Roy (403) | M1 | OK (API) | 27/11 |  |
| REC-04 | Service indisponible (503) | M1 | OK (API, interrupteur en base, 503 actif 2 s, connexion rétablie sans redéploiement) | 07/12 |  |
| REC-05 | Vérification de session `/me` | M1 | OK (API) | 27/11 |  |
| REC-06 | Modifier les préférences (pref-001) | M2 | OK (API, base rejouée), OK (écran : Soir enregistré et conservé après rechargement) | 07/12 |  |
| REC-07 | Créer un objectif puis changer son état ou sa progression | M2 | OK (API, base rejouée), OK (écran : création, progression 10/30, suspension, conservées après rechargement) | 07/12 |  |
| REC-08 | Rejoindre un défi OPEN (chl-005) | M2 | OK (API, base rejouée), OK (écran : chl-005 rejoint, requête rejouée 409, une seule participation ACTIVE) | 07/12 |  |
| REC-09 | Refus sur défi CLOSED (chl-004) | M2 | OK (API et e2e navigateur : 409) | 04/12 |  |
| REC-10 | Synthèse de progression | M2 | OK (écran, e2e navigateur : états vides explicites, aucun classement) | 04/12 | ANO-02 |
| REC-11 | Accès admin (Léa Bernard) | M4 | OK (API), OK (écran, passe visuelle 04/12) | 04/12 | ANO-01 |
| REC-12 | USER refusé en admin (accès direct) | M1 | OK (API), OK (écran, passe visuelle 04/12) | 04/12 |  |
| REC-13 | Créer ou modifier un défi | M4 | OK (API et écran, base rejouée : chl-006 modifié, « Marche du midi » créé, vu en OPEN et rejoint par Alex) | 07/12 | ANO-01 |
| REC-S1 à S12 | Scénarios complémentaires (§3.2) | voir §3.2 | S1 à S5, S7 à S9 OK ; S11 OK en local, Vercel à faire ; S6 vu en campagne 3 (404) ; S10, S12 à faire | 07/12 |  |

**Campagne 4 (07/12, M4, en local, `dev` 90135c9, base commune remise à l'état du seed avant et après)** : contrat d'auth 48/48, REC-04 4/4, API métier 42/42 (données d'Alex remises en état), REC-13 en API 8/8, passe à l'écran REC-06, 07, 08, 13, S3, S5, S8 conforme, S11 en local conforme, `npm test` 145/145. Preuves : `docs/recette/2026-12-07-*.txt`. Restent : S11 sur Vercel, S10, S12.

Campagne 1 (27/11, M4, en local) : 48 vérifications du contrat d'authentification et 14 vérifications de l'API admin, toutes conformes ; 62 tests unitaires verts. Les passes dans l'interface sont décrites plus bas (campagne 2, passe visuelle du 04/12) et en campagne 3 (§7, e2e navigateur sur `dev` cf7930d). Scénarios encore en attente avant la campagne 4 (levés le 07/12, sauf S11 sur Vercel) :

- **REC-04** et **REC-13 (API)** : non exécutés volontairement. L'interrupteur du 503 est en base, donc il rendrait aussi la production indisponible ; REC-13 crée un défi dans la base commune. À faire sur une base rejouée, au moment convenu avec l'équipe.
- **REC-06 à 10, écritures à l'écran** : les routes de M2 sont livrées et branchées (PR #24, #40, #42, faux backend supprimé) ; reste à rejouer l'enregistrement d'une préférence, la création et le changement d'état d'un objectif, rejoindre et quitter un défi, sur une base rejouée (S3, S5, S8 aussi).
- **REC-11 et 12 à l'écran** : vérifiés le 04/12 (ANO-01 levée). **REC-13 à l'écran** : page de création accessible, création à rejouer sur une base rejouée.

## 3. Scénarios

### 3.1 Scénarios minimaux (HAC-ACC-001)

**REC-01 – Connexion utilisateur active** · ACC-AUTH-03, 12
- Étapes : se connecter avec Alex / `DemoPassword!`.
- Attendu : réponse `/login` 200 avec `userId=usr-10027`, `role=USER`, `accountStatus=ACTIVE`, `accessToken`, `tokenType=Bearer`, `expiresIn=3600`, **sans mot de passe**. PULSE affiche l'espace personnel d'Alex (« Alex Martin ») sans lien d'administration.

**REC-02 – Mauvais identifiants** · ACC-AUTH-05, 16
- Étapes : (a) Alex avec `Mauvais!1` ; (b) `inconnu@demo.healthaicoach.fr` avec `DemoPassword!`.
- Attendu : 401 `AUTH_INVALID_CREDENTIALS` dans les deux cas, **corps de réponse et message affiché identiques** (on ne peut pas savoir si l'adresse existe). Message du type « Adresse ou mot de passe incorrect », pas de session ouverte.

**REC-03 – Compte désactivé** · ACC-AUTH-06, RG-AUTH-02
- Étapes : (a) Thomas avec `DemoPassword!` ; (b) Thomas avec un mauvais mot de passe.
- Attendu : (a) 403 `AUTH_ACCOUNT_DISABLED`, message propre au compte désactivé, distinct du 401 ; (b) 401 (le 403 n'est renvoyé que si les identifiants sont corrects).

**REC-04 – Indisponibilité du service** · ACC-AUTH-07, 16, RG-AUTH-06
- Étapes : activer le mécanisme de 503 documenté dans le README (proposition : interrupteur `app_settings`), tenter la connexion d'Alex, puis désactiver le mécanisme et réessayer.
- Attendu : 503 `AUTH_SERVICE_UNAVAILABLE` ; PULSE affiche « service momentanément indisponible », **jamais** « identifiants incorrects », sans trace technique ; après désactivation, la connexion réussit sans redéploiement.

**REC-05 – Vérification de session** · ACC-AUTH-08
- Étapes : après REC-01, appeler `GET /api/v1/auth/me` avec `Authorization: Bearer <accessToken>` ; puis sans en-tête ; puis avec `Bearer faux-jeton`. Recharger une page de PULSE.
- Attendu : 200 avec `userId, email, displayName, role, accountStatus`, **sans jeton ni mot de passe** ; 401 `AUTH_INVALID_TOKEN` dans les deux autres cas ; après rechargement, Alex reste connecté.

**REC-06 – Préférences personnelles** · ACC-PREF-01 à 05
- Étapes : en Alex, ouvrir les préférences ; passer le moment préféré de MATIN à SOIR ; enregistrer ; recharger.
- Attendu : valeurs initiales de pref-001 (ACTIVITE, notifications oui, QUOTIDIEN, MATIN, participation aux défis oui) ; confirmation visible ; SOIR conservé après rechargement.

**REC-07 – Gestion d'un objectif** · ACC-GOAL-01 à 08
- Étapes : en Alex, créer « Marcher 30 minutes » (ACTIVITE, cible 30, `min/jour`) ; mettre la progression à 10 ; suspendre l'objectif.
- Attendu : la liste montre goal-001, goal-002, goal-009 puis le nouvel objectif en ACTIVE ; progression 10/30 affichée ; état SUSPENDED après suspension, objectif toujours consultable.

**REC-08 – Inscription à un défi ouvert** · ACC-CHAL-01 à 05
- Étapes : en Alex, ouvrir la liste des défis ; rejoindre **chl-005** « 5 fruits et légumes » ; cliquer une seconde fois sur l'action (ou rejouer la requête).
- Attendu : 6 défis listés avec titre, catégorie, période, objectif et statut ; participation ACTIVE visible dans l'espace d'Alex ; **pas de seconde participation** active. *Note : chl-001, cité par HAC-ACC-001, ne convient pas pour Alex, déjà inscrit (part-001) ; voir L1 A2.*

**REC-09 – Refus sur défi fermé** · ACC-CHAL-06, RG-CHAL-04
- Étapes : en Alex, ouvrir chl-004 « Pause respiration » et tenter de le rejoindre (bouton s'il existe, sinon requête directe).
- Attendu : défi consultable, inscription refusée avec un message clair ; aucune participation ACTIVE créée ; part-007 (COMPLETED) inchangée.

**REC-10 – Synthèse de progression** · ACC-PROG-01 à 05, RG-PROG-04
- Étapes : en Alex (base rejouée), ouvrir la synthèse.
- Attendu : métriques met-001 (5 jours avec activité) et met-002 (série de 4 jours) ; objectifs goal-001 (6 250 / 8 000 pas), goal-002 (7,1 / 7,5 h), goal-009 (CLOSED) ; participations chl-001 (ACTIVE, 7 800), chl-002 (LEFT), chl-004 (COMPLETED) ; **état vide explicite** pour WELLBEING_CHECKINS et HYDRATION_DAYS ; aucun nom d'autre salarié, aucun classement.

**REC-11 – Accès administrateur** · ACC-AUTH-14, ACC-ADM-01, 03
- Étapes : se connecter en Léa / `AdminDemo!`, ouvrir l'espace d'administration.
- Attendu : rôle FUNCTIONAL_ADMIN, espace « Administration PULSE » distinct (en-tête « Léa Bernard • FUNCTIONAL_ADMIN », HAC-UX-001 p. 10) ; liste chl-001 à chl-006 avec titre, catégorie, statut et période ; action « Modifier » sur OPEN et UPCOMING, « Consulter » sur CLOSED ; **aucune donnée personnelle** (ni participant nominatif, ni progression individuelle).

**REC-12 – Refus d'administration à un USER** · ACC-AUTH-13, 15, ACC-ADM-02
- Étapes : en Alex, (a) saisir directement l'URL de l'espace admin ; (b) appeler l'API admin de création de défi avec le jeton d'Alex ; (c) la même requête sans jeton.
- Attendu : (a) page de refus ou redirection, sans contenu admin ; (b) 403, aucun défi créé ; (c) 401. Le refus vient du serveur, pas seulement du masquage du lien.

**REC-13 – Création ou modification d'un défi** · ACC-ADM-04 à 06
- Étapes : en Léa, (a) modifier la description de chl-006 ; (b) créer « Marche du midi » (ACTIVITE, 2026-12-01 → 2026-12-07, cible 20, `min/jour`, OPEN) ; recharger ; se connecter en Alex et ouvrir la liste des défis.
- Attendu : confirmations visibles ; modifications et nouveau défi présents après rechargement ; Alex voit « Marche du midi » en OPEN et peut le rejoindre.

### 3.2 Scénarios complémentaires de la Squad

| ID | Scénario | Attendu | Réf. | Resp. |
|---|---|---|---|---|
| REC-S1 | `/login` avec email vide, puis sans champ `password` | 400 `AUTH_BAD_REQUEST`, message de formulaire clair | ACC-AUTH-04 | M1 |
| REC-S2 | Réponse invalide du service : `AUTH_SERVICE_URL` vers une URL qui renvoie du HTML ou un JSON sans `accessToken` | Traité comme une indisponibilité, sans plantage ni trace technique | TECH §4.5, ACC-SEC-05 | M1 |
| REC-S3 | Alex rejoint chl-001 | Refus « déjà inscrit », pas de doublon | RG-CHAL-05 | M2 |
| REC-S4 | Alex rejoint chl-003 (UPCOMING) | Défi consultable, inscription refusée | RG-CHAL-03 | M2 |
| REC-S5 | Alex rejoint chl-002 (après LEFT, part-006), puis le quitte | Participation active selon le choix consigné dans `decisions.md`, puis LEFT | PROD §6.4, RG-CHAL-07 | M2 |
| REC-S6 | Alex lit puis modifie goal-003 (Samira) en changeant l'identifiant dans l'URL ou la requête | 403 ou 404, aucune donnée de Samira renvoyée | ACC-GOAL-09 | M2 |
| REC-S7 | Alex modifie les préférences d'un autre utilisateur ; envoie le thème `YOGA` | Refus dans les deux cas, pref-002 et pref-001 inchangées | ACC-PREF-05, 06 | M2 |
| REC-S8 | Création d'objectif avec cible 0, -5, vide ; progression négative ; modification de goal-009 (CLOSED) | Refus avec message près du champ, rien d'enregistré | ACC-GOAL-04, RG-GOAL-07, 08 | M2 |
| REC-S9 | Léa crée un défi sans titre, avec cible 0, avec fin avant début, avec statut `ARCHIVED` ; puis tente de modifier chl-004 (CLOSED) | Refus champ par champ, rien d'enregistré ; chl-004 consultable mais non modifiable | ACC-ADM-05, L1 A7 | M4 |
| REC-S10 | Jeton expiré (ou supprimé) pendant la navigation | Retour à la connexion avec un message, sans erreur technique | H7 de L1 | M3 |
| REC-S11 | Revue des journaux serveur (local et Vercel) après une campagne complète | Aucun mot de passe, aucun jeton, aucune donnée de bien-être individuelle | ACC-SEC-02, condition bloquante | M4 |
| REC-S12 | Contenus (si le SHOULD est fait) : Léa crée un contenu FICHE en DRAFT | Visible dans l'admin, absent côté utilisateur tant qu'il n'est pas PUBLISHED | ACC-ADM-07, RG-ADM-05 | M4 |

## 4. Anomalies

| ID | Scénario | Description | Critique ? | Statut | Correctif (PR / commit) |
|---|---|---|---|---|---|
| ANO-01 | REC-11, REC-13 | Espace admin inaccessible à l'écran, même pour Léa : « session expirée ». Les pages `app/admin`, rendues côté serveur, ne reçoivent pas le jeton (rangé en `sessionStorage`) ; `lib/admin/identity.js` renvoie `null`. L'API admin fonctionne. Jira KAN-7 | Oui (empêche REC-11 et 13 à l'écran) | **Vérifiée (04/12)** | Cookie de session `httpOnly` (M3, b592045) puis identité des pages admin branchée dessus : PR #25, commit 1b30ee7. Rejoué dans un navigateur le 04/12 : Léa voit l'espace admin, Alex « Accès réservé », sans session « Connexion nécessaire » |
| ANO-02 | REC-10 | Aucune métrique affichée dans la synthèse : `services/api/demoData.js` contient `WEEKLY_ACT` et `STREAK_DAY` au lieu de `WEEKLY_ACTIVE_DAYS` et `STREAK_DAYS` (attendus par l'écran et présents dans `db/seed-data.json`) | Oui (REC-10 attend met-001 et met-002) | **Vérifiée (04/12)** | 8813ef7 (M3). Test de non-régression `tests/demo-data.test.js` (sur `mobile/src/api/demoData.js` depuis la PR #35). Rejoué à l'écran le 04/12 : la progression d'Alex affiche « Jours actifs : 5 jours » et « Série en cours : 4 jours » (met-001, met-002) |
| ANO-03 | Revue §6 | `app/api/health` lit les tables `users` et `app_settings` du simulateur (comptage seulement, aucune donnée renvoyée). Écart avec « PULSE ne lit jamais les tables du simulateur » | Non (route technique, aucune donnée exposée) | **Vérifiée** (04/12, `dev` cf7930d) | `/api/health` contrôle la table `challenges` de PULSE et ne lit plus aucune table du simulateur ; test `tests/health.test.js`. Vérifiée en campagne 3 : e2e navigateur et `tests/health.test.js` |

Statuts : Ouverte → Corrigée → Vérifiée (scénario rejoué OK). Toute anomalie critique doit être **Vérifiée** avant la revue de version.

## 5. Couverture des critères d'acceptation

| Zone | Critères | Scénarios |
|---|---|---|
| Général | ACC-GEN-01 à 07 | Toute la campagne (lancement depuis le README) ; GEN-06 : REC-02 à 04, S2 ; GEN-07 : REC-10, 11 |
| Simulateur | ACC-AUTH-01 à 09 | REC-01 à 05, S1 |
| Intégration auth | ACC-AUTH-10 à 16 | REC-01, 04, 11, 12, S2 ; AUTH-10 et 11 : revue de code (§6) |
| Préférences | ACC-PREF-01 à 06 | REC-06, S7 |
| Objectifs | ACC-GOAL-01 à 09 | REC-07, S6, S8 |
| Défis | ACC-CHAL-01 à 08 | REC-08, 09, 10, S3 à S5 |
| Progression | ACC-PROG-01 à 05 | REC-10 |
| Administration | ACC-ADM-01 à 07 | REC-11 à 13, S9, S12 |
| Sécurité et qualité | ACC-SEC-01 à 07, ACC-QUAL-01 à 03 | REC-02 à 05, 12, S2, S11 ; revue de code (§6) |

## 6. Vérifications par revue de code

Certains critères ne se voient pas à l'écran ; ils sont vérifiés une fois, sur le commit testé (campagne 1 : `dev` ad0f44f, 27/11) :

- [x] Aucun secret dans le dépôt : `git grep -nE "service_role|eyJ|sk_|password\s*[:=]"` ne trouve que des exemples ou les mots de passe de démonstration (ACC-SEC-01).
- [x] Un seul module appelle le service d'authentification, via `AUTH_SERVICE_URL` (ACC-AUTH-10, 11, ACC-QUAL-02).
- [x] **ANO-03 corrigée et vérifiée (campagne 3)** (`app/api/health`, commit 8732467). Avant correction : écart accepté. Le code de PULSE ne devrait jamais lire les tables du simulateur (`users`, `sessions`, `app_settings`) (ACC-AUTH-10, condition bloquante). La route technique `/api/health` lit `app_settings` (une ligne) et compte les lignes de `users`, sans renvoyer aucune donnée, pour signaler une base sans seed (503 `degraded`). Aucune page ni route métier ne lit ces tables. Accepté pour V1 car non critique ; V2 : déplacer ce contrôle dans le service d'auth.
- [x] Code de PULSE et code du simulateur dans des dossiers distincts (ACC-QUAL-01).
- [x] Chaque route admin appelle `requireRole('FUNCTIONAL_ADMIN')` côté serveur (ACC-SEC-04).

## 7. Écarts restants et limites

<!-- À compléter en fin de campagne : écarts acceptés (non critiques), limites connues de V1, renvoi vers L7. -->

**Campagne 4 (07/12, M4, en local, `dev` 90135c9)** : base commune remise à l'état du seed (`npm run db:reset-data -- --yes`) avant la campagne, entre l'API et l'écran, et à la fin (`/api/health` : `seeded`). Application lancée avec `npm run dev`, écrans pilotés dans un navigateur à 1280 px.

| Passe | Résultat | Preuve |
|---|---|---|
| Contrat HAC-API-001 (REC-01 à 03, 05, S1, rôle de Léa) | 48/48 | `2026-12-07-auth.txt` |
| REC-04 par l'interrupteur (`npm run auth:503 -- on`, puis `off`) | 4/4 ; 503 `AUTH_SERVICE_UNAVAILABLE` sur `/login` et `/me`, corps sans trace technique ; actif 2 s (14:07:51 → 14:07:53), connexion à nouveau 200 sans redéploiement | `2026-12-07-rec04-503.txt` |
| API métier (REC-06 à 10, S3 à S5, S7, S8) | 42/42, données d'Alex remises comme au départ | `2026-12-07-metier.txt` |
| REC-13 en API (Léa modifie chl-006, crée « Marche du midi », Alex le voit en OPEN et le rejoint ; S9 : chl-004 409) | 8/8 | `2026-12-07-rec13.txt` |
| Écran : REC-06, 07, 08, 13, S3, S5, S8 ; S11 en local | conforme | `2026-12-07-ecran.txt` |

Le script de REC-04 se termine par une assertion de Node sous Windows (`UV_HANDLE_CLOSING`, code 127) **après** son verdict : défaut de l'environnement, sans effet sur les vérifications. Aucune anomalie nouvelle. Restent : S11 sur Vercel (après déploiement), S10 (jeton expiré, M3), S12 (contenus, SHOULD).

**Campagne 2 (04/12, M4, en local)** : application lancée avec `next start` sur le commit `7e28a1e` (branche `M4`), service d'auth et base partagés par `.env.local`. Passe HTTP sur les pages rendues côté serveur (pas encore de passe visuelle dans un navigateur) :

| Cas | Résultat observé |
|---|---|
| Léa (`FUNCTIONAL_ADMIN`) connectée par `POST /api/session` | Cookie `pulse_session` posé en `HttpOnly`, corps sans jeton ; `/admin` et `/admin/defis/nouveau` affichent « Administration PULSE » ; `/api/admin/challenges` : 200 |
| Alex (`USER`) | `/admin` et `/admin/defis/nouveau` affichent « Accès réservé » ; `/api/admin/challenges` : 403 `FORBIDDEN` |
| Thomas (`DISABLED`) | Connexion refusée (403), aucun cookie ; `/admin` : « Connexion nécessaire » |
| Sans cookie | `/admin` : « Connexion nécessaire » ; `/api/admin/challenges` : 401 `AUTH_INVALID_TOKEN` |

Les pages de refus répondaient en HTTP 200 (le contenu admin n'était pas rendu) : corrigé dans la PR #37 (regroupée dans la PR #41, fusionnée dans `dev`), vérifié sur un build local : sans cookie ou cookie falsifié 401, USER 403, Léa 200. Autres vérifications du 04/12 : `scripts/recette-auth.mjs` 48/48, `npm test` 92/92, `next build` sans erreur. Non exécutés, comme en campagne 1 : REC-04, REC-13 en API (base commune), REC-S11 (journaux Vercel), REC-06 à 10 (routes de M2 alors absentes ; livrées depuis, voir campagne 3).

**Écarts acceptés pour V1** : aucun au 04/12 (ANO-03 vérifiée en campagne 3). **Limites connues** : voir L5 (note technique, « Limites connues ») et L7.

**Passe visuelle (04/12, bloc web Wave, application locale `M4` 58ea109)** : Léa se connecte et voit « Administration PULSE » avec 6 défis ; le défi clôturé `chl-004` est en « Consulter » (« n'est plus modifiable ») ; le formulaire de création propose des listes fermées (catégorie, statut, unité). Le cookie `pulse_session` n'est pas lisible par le JavaScript de la page (`sessionStorage` : un drapeau, pas de jeton). Déconnectée, `/admin` affiche « Connexion nécessaire » ; Alex (USER) obtient « Accès réservé ». Constats mineurs traités : bandeau de confidentialité rouge (PR #38, regroupée dans la PR #41) ; capture d'écran bloquée deux fois par le bloc masqué. Les REC-06 à 10 : route F2 des préférences livrée (PR #24), à rejouer sur la base, sans modifier les données partagées sans accord ; REC-07 à 10 : routes de M2 absentes.

**Bilan des anomalies au 04/12** : ANO-01 et ANO-02 **vérifiées** ; ANO-03 **vérifiée** (campagne 3) ; refus admin en HTTP 401 ou 403 corrigé (PR #37, regroupée dans la PR #41) et vérifié en campagne 3. Aucune anomalie critique ouverte.

**Campagne 3 (04/12, `dev` cf7930d, e2e navigateur sur la base commune, lecture seule)** : 32 vérifications sur 32 conformes, à 1280 et 375 px, avec 22 captures ; `npm test` 145/145. F2 à F5 s'appuient sur les routes de M2 (plus de données simulées) : objectif d'un autre utilisateur 404, thème hors liste 400, cible 0 400, défis CLOSED et UPCOMING 409. Admin : Léa 200, USER 403, sans session 401, défi CLOSED en lecture seule, aucune donnée personnelle. 503 : message distinct vérifié avec une seconde instance dont `AUTH_SERVICE_URL` est injoignable (l'interrupteur en base n'a pas été touché). **Non rejoué** (écritures sur la base commune) : REC-06 (enregistrer), REC-07 (créer, mettre à jour, suspendre), REC-08 (rejoindre), REC-13 (créer ou modifier un défi), S3, S5, S8, REC-04 par l'interrupteur, REC-S11 (journaux Vercel) : à jouer sur une base rejouée. Captures et résultats bruts : rapport d'audit du 04/12 (`resultats.json`, 22 PNG).
