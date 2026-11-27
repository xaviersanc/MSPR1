# Journal des décisions

| Date | Décision | Raison | Auteur |
|---|---|---|---|
| 2026-11-23 | Monorepo Node.js : `simulator/`, `pulse/backend/`, `pulse/frontend/` | Séparer clairement PULSE et le simulateur (ACC-QUAL-01) ; stack simple à reproduire | Équipe |
| 2026-11-25 | Vrai site : Vercel (hébergement) + Supabase (PostgreSQL) ; le service d'auth suit HAC-API-001 mais est un vrai service isolé, plus un simulateur local | Plus simple à déployer et à démontrer ; remplace le stockage JSON/SQLite | Xavier |
| 2026-11-25 | Admin : un défi CLOSED est consultable mais plus modifiable ; OPEN et UPCOMING restent modifiables, y compris pour les fermer | Écran de référence HAC-UX-001 p. 10 (« Consulter » sur CLOSED) ; à confirmer par le Produit (L1 A7) | M4 |
| 2026-11-25 | Contenus admin (SHOULD, US-ADM-04) : reportés à l'itération 3, lancés seulement si l'itération 2 est finie dans les temps | Marge de charge d'environ 6 h (L2 §2) : les MUST d'abord | M4 |
| 2026-11-27 | Ré-inscription après LEFT : **nouvelle ligne** de participation (la LEFT est conservée) | Historique conservé ; l'index unique partiel garantit une seule participation ACTIVE par (user, défi) | Équipe |
| 2026-11-25 | Méthode de déclenchement du 503 : interrupteur en base `app_settings.auth_service_unavailable`, piloté par `npm run auth:503 -- on\|off` | Reproductible, sans redéploiement (REC-04) | Xavier |
| | Réactivation d'un objectif SUSPENDED | Optionnelle (RG-GOAL-06) | |
| 2026-11-25 | Next.js (App Router, JavaScript) à la racine, routes API dans le même projet ; `@supabase/supabase-js` côté serveur uniquement (`lib/supabase.js`, `server-only`) ; schéma versionné dans `db/schema.sql` avec RLS sans policy | Un seul projet à déployer sur Vercel, clé `service_role` jamais exposée | Xavier |
| 2026-11-25 | Service d'auth hébergé dans le même projet Next.js, zone `auth/service`, appelé uniquement en HTTP par `auth/authClient` ; jeton opaque haché SHA-256 en base, expiration 3600 s | Remplacement par le vrai service = changer `AUTH_SERVICE_URL` seulement | Xavier |
| 2026-11-27 | Schéma V2 (branche M2-SQL) : référentiels `category`, `unit`, `role`, `account_status` en tables ; autres statuts en `check` ; clés primaires nommées `user_id`, `goal_id`... ; `metrics` renommée `progress_metrics` ; `created_at` sur goals, challenges, participations ; `contents.body` facultatif | Normalisation, tri des listes par création, rejoindre après LEFT départagé à la milliseconde. Libellés d'affichage = interface | Équipe |
| 2026-11-27 | Unités : seules les 9 unités de la table `unit` sont acceptées (FK) pour objectifs et défis ; `progress_metrics.unit` reste libre | HAC-DATA-001 ; les unités d'indicateurs (jours, check-ins) sont hors liste | Équipe |
