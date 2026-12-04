# TODO M1 (Xavier) : correctifs issus de l'audit du 4 décembre 2026

> Fichier **temporaire** : à supprimer (`git rm TODO-M1.md`) quand toutes les cases sont cochées.
> Source : `docs/rapport-audit-mspr1.html`, §6 « M1 ».
> Hors périmètre : le déploiement Vercel (consigne : ne jamais s'en occuper).
> Légende : **P1** bloquant, **P2** important, **P3** si le temps le permet.
> Case cochée = fait et vérifié. « (à relire) » = fait par Claude le 2026-12-04 sur la branche `M1-correctifs-audit`, non commité : à relire, commiter, pousser, PR vers `dev`.

## Ordre conseillé (à partir de maintenant)

1. Relire le diff, commiter, ouvrir la PR `M1-correctifs-audit` vers `dev` (relecteur : M2), prévenir M4 pour ANO-01
2. Demander à M2 si elle a reçu les accès, et relire ses PR au fil de l'eau (chemin critique de l'équipe)
3. Décider de la base de recette et la préparer avant la campagne de M4
4. Préparer l'oral, supprimer ce fichier

## P1 : bloquant pour la démo

- [x] Envoyer le zip d'accès Supabase à M2, M3 et M4 (fait, case cochée dans `TODO.md`)
- [ ] Demander à M2 (Emma) de confirmer qu'elle a reçu les accès et lance `npm run dev` + `npm test`
- [x] ANO-01 : identité des pages admin lue dans le cookie `pulse_session` puis validée par `authClient.me`, fermé par défaut (à relire : `lib/admin/identity.js`, `identity-core.js`, `tests/identity.test.js`)
  - Vérifié en local contre la vraie base : sans cookie et cookie bidon → « session expirée » ; cookie de Léa → liste des défis
  - [ ] Prévenir M4 qu'il n'a plus à l'écrire : il rejoue REC-11, 12, 13 à l'écran et passe ANO-01 à « Vérifiée »
- [ ] Base de recette rejouable (procédure écrite dans `docs/deploiement.md` §5) :
  - [ ] Choisir : second projet Supabase « recette » (recommandé) ou même base avec `auth:503 -- off` systématique
  - [ ] Si second projet : créer le projet, `db/schema.sql`, `npm run db:seed`, `.env` de recette pour M4
  - [ ] Juste avant la campagne : `reset.sql` > `schema.sql` > `db:seed` > `verify.sql`
  - [x] Écart du 04/12 expliqué (requête en lecture seule) : 2 comptes de test hors seed, `usr-test-admin` et `usr-test-user`, créés le 04/12 à 08:52. `npm run db:reset-data -- --yes` les supprime (branche `feat/recette-reset-data`)
  - [x] Commande `npm run db:reset-data -- --yes` : remet les données à l'état du seed sans toucher au schéma, à lancer sur la base de recette seulement
  - [ ] Jouer REC-04 (503) avec M4, puis `npm run auth:503 -- off` et `-- status`

## P2 : important pour la note

- [ ] Relire les PR de M2 (relecteur désigné). Relecture du code faite par Claude le 04/12 sur `dev` (lib/goals, preferences, challenges, progress) : identité via `withAuth` partout, requêtes filtrées sur `user_id`, erreurs Supabase en 500 générique, journal à liste blanche, aucun écart trouvé. Reste à valider à l'écran avec M4 sur la base de recette. Pour chaque route :
  - [ ] identité venant de `withAuth`, un `userId` envoyé est ignoré
  - [ ] requêtes filtrées sur `user_id` (objectif d'autrui : 403 ou 404)
  - [ ] 400 hors liste, 404, 500 sans détail
  - [ ] aucun journal de donnée de bien-être (`lib/logger.js` à liste blanche)
  - [ ] F2 : REC-S7 (thème `YOGA`, préférences d'autrui)
- [x] ANO-03 : écart assumé et consigné dans `docs/decisions.md` (à relire)
- [x] Sécurité de L5 (`docs/04-note-technique.md`) : cookie httpOnly, gardes, identité admin, limites (à relire). M4 garde la mise en page, le reste de L5 et la limite de pages
- [x] `docs/decisions.md` : cookie, ANO-03, limitation de débit, CORS, position sur `mobile/` (à relire)
- [ ] Demander à M3 ou M4 de rejouer `docs/installation.md` sur une machine propre (L3) : c'est leur livrable, pas celui de M1

## P3 : si le temps le permet

- [x] Limitation de débit sur la connexion : `lib/rate-limit.js`, 429 après 10 échecs / 15 min, sur `/api/session` (à relire). Limite : en mémoire, par instance Vercel ; message ajouté dans `components/pulse/labels.js` et `mobile/src/lib/labels.js`
- [x] Purge des sessions expirées à chaque connexion (`auth/service/supabaseRepo.js`)
- [x] CORS Expo en production : déjà limité à `PULSE_APP_ORIGINS`. Décision consignée

## Reste à faire pour clore ce fichier

- [ ] Relire le diff (`git diff`), puis commiter sur `M1-correctifs-audit` et ouvrir la PR vers `dev` (relecteur : M2)
- [x] `npm test` (89 verts) et `npm run build` passés le 04/12 ; à rejouer seulement si vous modifiez le code après relecture
- [x] Essai local contre la vraie base : admin fermé sans cookie ou avec cookie bidon, ouvert avec la session de Léa, 429 à la 11e tentative ratée
- [ ] Préparer les trois réponses orales :
  - Où est vérifiée l'identité ? `withAuth` côté serveur, jamais l'id du client
  - Que se passe-t-il si le service d'auth tombe ? 503 maîtrisé, distinct de 401 et 403, REC-04 rejouée
  - Où est la clé Supabase ? Serveur uniquement (`server-only`), RLS sans policy, jamais dans Git
- [ ] Supprimer ce fichier
