# L7 – Bilan de version et recommandations PULSE V2

> Responsable : M4 (voir `TODO.md`), avec toute l'équipe. Peut être intégré au support L8.
> Pré-rempli le 2026-11-25 avec les limites **assumées dès le cadrage** (L1). Le retour d'expérience, la dette constatée et les écarts de recette sont à compléter à l'itération 4.

## Retour d'expérience

<!-- Itération 4 : ce qui a marché, ce qui a coincé (estimations de L2 contre le réel), ce qu'on referait autrement. -->

## Dette technique identifiée

<!-- Itération 4 : compléter depuis les revues de code et L6 (anomalies non critiques laissées ouvertes). -->

Constatée au 27/11 (campagne de recette 1, revue du code de `dev` ad0f44f) :

| Dette | Effet | Piste | Source |
|---|---|---|---|
| Écrans F2 à F5 branchés sur un backend simulé dans le navigateur (`services/api/demoBackend.js`) | Données non persistées, règles non contrôlées côté serveur | Brancher les routes de M2 ; seul `services/api/index.js` change | L5, Limites |
| Deux mécanismes de session : jeton en `sessionStorage` pour l'espace utilisateur, pages admin rendues côté serveur sans accès au jeton | Espace admin inaccessible à l'écran (ANO-01) | Un seul mécanisme pour toute l'application (cookie `httpOnly` ou pages client) | L6 ANO-01 |
| Données de démo du navigateur recopiées à la main depuis `db/seed-data.json` | Écarts possibles avec la base : types de métriques tronqués (ANO-02) | Générer `demoData.js` depuis le seed, ou le supprimer une fois M2 branché | L6 ANO-02 |
| `/api/health` lit des tables du simulateur | Couplage PULSE ↔ simulateur, contraire à ACC-AUTH-10 | Santé du simulateur exposée par le simulateur lui-même | L6 ANO-03 |
| Interrupteur du 503 en base partagée | Tester REC-04 rend aussi la production indisponible | Base de recette séparée, ou interrupteur par environnement | L6 §2 |
| Pas de limitation de débit sur `/login`, pas de purge des sessions expirées | Force brute possible, table `sessions` qui grossit | Limiteur par IP et par compte ; purge planifiée | L5, Limites |

## Limites de PULSE V1

Limites choisies et documentées dès le cadrage :

| Limite | Pourquoi en V1 | Source |
|---|---|---|
| Pas de renouvellement de jeton : la session expire au bout d'une heure | Non demandé par HAC-API-001 §9 | L1 H7 |
| Le passage d'une participation à COMPLETED n'est pas géré (seules les données fournies en contiennent) | Aucune règle ne le définit | L1 A5, H6 |
| Le statut d'un défi est saisi par l'admin, jamais déduit des dates | Données de référence aux dates passées | L1 A3, H5 |
| Un défi CLOSED n'est plus modifiable, même pour le rouvrir | Écran de référence HAC-UX-001 p. 10 | L1 A7 |
| Stockage simple, sans modèle de données cible | Persistance cible renvoyée en V2 | Cahier des charges §3.6 |
| Le simulateur n'est pas un IAM (mots de passe de démonstration, pas de MFA, pas de gestion de comptes) | Hors périmètre V1 | HAC-API-001 §9 |
| Pas de suppression de défi | Non demandé (RG-ADM-02 : créer et modifier) | L1 §7 |
| Contenus admin (ARTICLE, FICHE, CONSEIL) non réalisés | SHOULD, priorité donnée aux MUST F1 à F6 | Cahier des charges, MoSCoW |
| Pas de déconnexion côté serveur : PULSE oublie le jeton, qui reste valide jusqu'à son expiration | HAC-API-001 ne prévoit pas de route de déconnexion | HAC-API-001 |
<!-- Ajouter : écarts de recette restants (L6 §7). -->

## Recommandations V2 (architecture, persistance, données, services, frontend)

Thèmes imposés par le cahier des charges (§5.7). **Proposition de M4 au 27/11, à valider en équipe** après la recette.

- **Architecture applicative** : généraliser le découpage de F6 à toutes les fonctions : règles métier pures (`lib/domain/`), stockage injecté, routes minces. Il rend les règles testables sans base ni framework.
- **Persistance et modélisation des données** : migrations versionnées à la place d'un `schema.sql` rejoué à la main ; base de recette séparée de la production ; modèle relationnel cible à partir du schéma V1 (voir `docs/deploiement.md`), NoSQL seulement pour un besoin identifié (journaux d'activité, par exemple).
- **Organisation des services et API** : un contrat OpenAPI pour les API PULSE, comme HAC-API-001 pour l'authentification ; service d'authentification déployé séparément (aujourd'hui dans le même déploiement), ce qui ne change que `AUTH_SERVICE_URL`.
- **Évolution du frontend** : un seul mécanisme de session pour toute l'application ; accessibilité mesurée (contrastes, clavier) ; tests d'interface sur les parcours de recette.
- **Qualité** (préparation de V3) : exécuter `npm test` et `scripts/recette-auth.mjs` en intégration continue à chaque PR ; étendre la recette automatisée aux API métier ; environnement Docker reproductible pour la préproduction.
