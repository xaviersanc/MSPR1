# Base de données PULSE V1 : note de reprise

> Résumé du travail sur la BDD (branche `M2-SQL`, 2026-11-27) pour reprendre dans une autre conversation.
> Contexte projet : `README.md`. Tâches : `TODO.md`. Décisions : `docs/decisions.md`. Déploiement : `docs/deploiement.md`.

## 1. Contexte

- MSPR TPRE501, PULSE V1 « Coach & Challenges » : Next.js (App Router, JS) sur Vercel, base **PostgreSQL Supabase**, une seule base, schéma `public`.
- Le schéma `auth` de Supabase n'est **pas** utilisé : l'authentification est celle de PULSE (HAC-API-001, tables `users` + `sessions`).
- Accès aux données uniquement par le serveur Next.js avec la clé secrète (`service_role`). RLS activé partout, **aucune policy**, aucun droit pour `anon`/`authenticated`. Les droits (rôle, propriété des données) sont contrôlés dans le code.
- Sources de données : `Doc public/Annexe/06_HAC-DATA-001.xlsm` (copié dans `db/seed-data.json`) et le PDF M3 « Données nécessaires par page » (`docs/donnees-par-page`, 16 p., dates 27/11/2026).

## 2. Modèle (MLD)

Base de départ : le MLD rédigé par Xavier, complété ainsi.

| Niveau | Tables |
|---|---|
| Référentiels | `category(code, label)`, `unit(code)`, `role(code)`, `account_status(code)` |
| Identité et accès | `users(user_id, email, password_hash, display_name, #role, #account_status, created_at)`, `sessions(session_id, token_hash, expires_at, created_at, #user_id)` |
| Données métier (liées à `user_id` seulement) | `preferences`, `goals`, `participations`, `progress_metrics` |
| Données partagées (créées par un admin) | `challenges`, `contents` |
| Technique | `app_settings(key, value, updated_at)` : interrupteur du 503 (REC-04) |

Clés primaires : `user_id`, `preference_id`, `goal_id`, `challenge_id`, `participation_id`, `metric_id`, `content_id` (texte, format HAC-DATA-001 : `usr-10027`, `goal-001`...). Les nouvelles lignes reçoivent un défaut `préfixe-xxxxxxxx`.

**Ajouts par rapport au MLD initial**
- `sessions` et `app_settings` (techniques, requises par l'auth et REC-04).
- `created_at` sur `goals`, `challenges` (tri des listes) et `participations` (départage deux inscriptions le même jour).
- `contents.body` (texte facultatif, le PDF M3 signale l'absence de corps d'article).
- `metric_type` contraint à 6 valeurs : `WEEKLY_ACTIVE_DAYS`, `STREAK_DAYS`, `WELLBEING_CHECKINS`, `CHALLENGES_ACTIVE`, `GOALS_CLOSED`, `HYDRATION_DAYS`.

**Contraintes en base** : cible > 0, progression ≥ 0, `end_date >= start_date`, `unique(user_id)` sur `preferences`, index unique partiel `participations(user_id, challenge_id) where status='ACTIVE'`, contenu DRAFT non publié (`status='DRAFT' or published_at is not null`), statuts/fréquences/moments en `check`.

## 3. Décisions prises

| Sujet | Décision |
|---|---|
| Tables de référence | Version mixte : `category`, `unit`, `role`, `account_status` en tables. Les autres statuts en `check`. Les libellés d'affichage (Actif, Ouvert...) relèvent de l'interface |
| `display_name` | Reste dans `users` |
| Ré-inscription après LEFT | **Nouvelle ligne** de participation, la LEFT est conservée |
| Unités | Seules les 9 unités de `unit` sont acceptées (FK) pour objectifs et défis |
| `progress_metrics.unit` | Texte libre (`jours`, `check-ins`, `défis` ne sont pas dans la liste des 9 unités) |
| Statut des défis | Stocké, jamais calculé depuis les dates (elles sont passées) |
| Échéance d'un objectif | `end_date` nullable en base ; demander ou non dans le formulaire = question UI |

Les 9 unités : `pas/jour`, `min/jour`, `min/semaine`, `h/nuit`, `L/jour`, `séances/jour`, `séances/semaine`, `jours/semaine`, `portions/jour`.

## 4. Fichiers

| Fichier | Rôle |
|---|---|
| `db/schema.sql` | Schéma complet, rejouable (`if not exists`, `on conflict do nothing`), référentiels inclus, RLS et droits Supabase |
| `db/reset.sql` | Destructif (dev uniquement), supprime aussi l'ancienne table `metrics` |
| `db/verify.sql` | Contrôle en lecture seule : volumes, RLS, absence de policy et de droits `anon`/`authenticated` |
| `db/seed-data.json`, `scripts/seed.mjs` | Données de démo (upsert par clé primaire, mots de passe hachés bcrypt) |
| `auth/service/supabaseRepo.js` | Alias PostgREST `id:user_id`, donc `authService` inchangé |
| `lib/admin/challenge-repository.js` | Utilise `challenge_id` |

## 5. Procédure Supabase

1. SQL Editor : `db/reset.sql` (efface les données et les sessions, **obligatoire** car `schema.sql` ne modifie pas une table existante).
2. `db/schema.sql`.
3. `npm run db:seed` (nécessite `.env.local` : `SUPABASE_URL`, `SUPABASE_SECRET_KEY`).
4. `db/verify.sql`. Attendu : 5 / 9 / 2 / 2 lignes de référentiels ; 6 users, 5 preferences, 10 goals, 6 challenges, 10 participations, 8 progress_metrics, 6 contents ; RLS vrai partout ; deux requêtes finales de droits vides.

## 6. Vérifications faites

- `npm test` : 52 tests passent.
- Schéma testé sur PostgreSQL local (PGlite) : rejoué deux fois, seed chargé, `reset.sql` puis schéma OK. Refus confirmés : doublon ACTIVE (Alex / chl-001), cible 0, unité hors liste, progression négative, fin avant début, 2e préférence, contenu publié sans date, rôle inconnu. Rejoindre chl-002 après LEFT crée bien une nouvelle ligne.
- **Non fait** : exécution sur le vrai projet Supabase, commit et PR.

## 7. À faire

- [ ] Exécuter la procédure du §5 sur Supabase et contrôler avec `verify.sql`.
- [ ] Commiter sur `M2-SQL` et ouvrir la PR (relecteur de M1 : M2).
- [ ] **M4** : l'admin accepte une unité libre (`lib/domain/challenge-rules.mjs`, 30 caractères). Avec la FK, une unité hors liste donne un 500. Valider contre les 9 unités (liste déroulante).
- [ ] **M2, M3, M4** : prévenir des nouveaux noms (`user_id`, `goal_id`... ; `metrics` devient `progress_metrics` ; colonnes `category` et `unit` = FK vers les référentiels).
- [ ] Questions de la maquette à trancher avec le Produit : corps des contenus (`body`), échéance à la création d'un objectif, ordre d'affichage des listes (le `created_at` permet le tri par création).
- [ ] Mettre à jour `docs/04-note-technique.md` (L5) avec le schéma, et `README.md` §9 si besoin.

## 8. Pièges à garder en tête

- Alex (`usr-10027`) est déjà inscrit à chl-001 : le refus de doublon est attendu. Cas de démo : chl-005 (normal), chl-002 (après LEFT), chl-003 et chl-004 (refus).
- Alex n'a pas de `WELLBEING_CHECKINS` ni de `HYDRATION_DAYS` : état vide, jamais une erreur.
- Aucun mot de passe, jeton ou email dans une réponse ou un journal. Les administrateurs n'accèdent à aucune donnée personnelle.
- Supabase gratuit : le projet se met en pause après environ 7 jours d'inactivité.
