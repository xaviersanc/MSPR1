# L2 – Dossier de pilotage

> Responsable : M4 (voir `TODO.md`). Maximum 5 pages avec L1. Version du 2026-11-25.
> Les tâches détaillées et leur avancement sont dans `TODO.md` (seul fichier de suivi) ; ce dossier explique **comment** l'équipe s'organise et transforme le backlog produit en travail planifié.

## 1. Équipe et responsabilités

Les noms sont dans le tableau d'équipe de `TODO.md` ; ailleurs, on écrit M1 à M4.

| Code | Responsabilité principale | Relit le travail de | Livrables portés |
|---|---|---|---|
| M1 | Socle : init, Supabase, Vercel, simulateur d'authentification, client auth, sécurité | M2 | L3 (README), L5 avec M4 |
| M2 | Composants métier : préférences, objectifs, défis, progression | M1 | Règles et tests métier |
| M3 | Interfaces : écrans utilisateur, responsive, accessibilité | M4 | Cohérence avec HAC-UX-001 |
| M4 | Administration F6, recette, documents, pilotage | M3 | L1, L2, L6, L7, L8 |

Chacun code, relit un autre membre et doit savoir présenter tout le projet à la soutenance (HAC-TECH-001 §8).

## 2. Backlog opérationnel

Source : HAC-BACKLOG-001 (20 user stories). Estimations initiales en heures-personne, revues au point d'itération. « Dépend de » indique ce qui doit être livré avant de commencer.

| Story | Prio. | Back | Front | Itér. | Est. | Dépend de | Recette |
|---|---|---|---|---|---|---|---|
| US-AUTH-01 Se connecter | MUST | M1 | M3 | 1 | 5 h | – | REC-01, 03, 05 |
| US-AUTH-02 Messages d'échec et 503 | MUST | M1 | M3 | 1 | 3 h | AUTH-01 | REC-02, 04, S1, S2 |
| US-AUTH-03 Accès admin par rôle | MUST | M1 | M4 | 1-2 | 2 h | AUTH-01 | REC-11, 12 |
| US-PREF-01, 02 Consulter, modifier ses préférences | MUST | M2 | M3 | 2 | 4 h | Schéma, `requireAuth` | REC-06, S7 |
| US-GOAL-01 à 04 Objectifs : lister, créer, modifier, suspendre, clôturer | MUST | M2 | M3 | 2 | 8 h | Schéma, `requireAuth` | REC-07, S6, S8 |
| US-CHAL-01, 02 Lister et consulter les défis | MUST | M2 | M3 | 2 | 3 h | Schéma, seed | REC-08, 09, S4 |
| US-CHAL-03 Rejoindre un défi | MUST | M2 | M3 | 2 | 3 h | CHAL-01 | REC-08, S3, S5 |
| US-CHAL-04, 05 Suivre, quitter un défi | MUST | M2 | M3 | 2 | 3 h | CHAL-03 | REC-10, S5 |
| US-PROG-01, 02 Synthèse et états vides | MUST | M2 | M3 | 2 | 4 h | GOAL, CHAL | REC-10 |
| US-ADM-01 à 03 Lister, créer, modifier un défi | MUST | M4 | M4 | 2 | 7 h | `requireRole`, layout M3 | REC-11, 13, S9 |
| US-ADM-04 Contenus ARTICLE/FICHE/CONSEIL | SHOULD | M4 | M4 | 3 | 4 h | ADM-01 à 03 | REC-S12 |

Travaux transverses (hors stories) : initialisation, Supabase, Vercel et seed (M1, ≈ 6 h) ; layout et composants communs (M3, ≈ 4 h) ; documents L1 à L8 (M4, ≈ 10 h) ; revues de code (tous, ≈ 1 h par personne et par itération).

Charge MUST estimée : ≈ 42 h de stories + ≈ 36 h de transverse (6 + 4 + 10 + 16 h de revues), soit ≈ 78 h pour ≈ 84 h disponibles (4 × 21 h). **La marge n'est que de ≈ 6 h** : le SHOULD (US-ADM-04) n'est lancé que si l'itération 2 est terminée dans les temps, et toute story qui dépasse son estimation de plus de 50 % est signalée au point d'itération.

**Chemin critique** : socle M1 (schéma, simulateur, `requireAuth`, `requireRole`) → parcours M2/M3 et admin M4 → recette. Pour ne pas attendre, M2 et M4 écrivent d'abord leurs règles en modules purs testés (fait pour F6 : `lib/domain/challenge-rules.mjs`), M3 monte les écrans sur des données factices.

## 3. Itérations

| Itération | Contenu | Sortie attendue | Réalisé (à remplir) |
|---|---|---|---|
| **0 – Cadrage** (≈ 2 h) | Lecture des docs, L1, stack, dépôt, ce backlog | Dépôt prêt, L1 et L2 validés | 23 au 25/11 : dépôt initialisé (23/11), répartition des tâches (25/11), L1, L2, L6 (cahier) rédigés le 25/11 (PR #3) ; stack décidée (M1) |
| **1 – Socle** (≈ 5 h) | Init, Supabase, Vercel, simulateur et client auth (M1) ; layout (M3) ; règles métier en modules purs (M2, M4) | REC-01 à 05 passent en local | 25 au 27/11 : socle M1 (PR #2), base Supabase alimentée (PR #5, #8, #9). REC-01 à 05 conformes en API le 27/11 (48 vérifications du contrat HAC-API-001) |
| **2 – Parcours** (≈ 7 h) | F2 à F5 back et front (M2, M3) ; F6 admin (M4) | REC-06 à 13 passent | **Partiel au 04/12.** F6 : routes admin protégées (PR #6), unités des défis en liste fermée (PR #12, #16), pages admin ouvertes par l'identité du cookie (PR #25) ; REC-11 et 12 conformes en passe locale. F1 à F5 côté écran : M3 (PR #14, puis application React Native PR #21, 03/12). **F2 à F5 côté serveur : livrées** (préférences PR #24, puis objectifs, défis et progression PR #40, branchées dans les écrans par la PR #42, 04/12) ; REC-06 à 10 vérifiés en API et en lecture à l'écran ; **07/12 (campagne 4, base rejouée)** : écritures REC-06 à 08 et REC-13 conformes en API et à l'écran, REC-04 conforme |
| **3 – Qualité** (≈ 4 h) | Revue croisée, campagne de recette complète, corrections, L5 et L6 ; SHOULD si capacité | Zéro anomalie critique | Campagne 1 le 27/11 (API, 62 tests unitaires) et audit du dépôt ; campagne 2 le 04/12 (passe HTTP locale, 92 tests) : ANO-01 et ANO-02 **vérifiées** dans un navigateur le 04/12 ; ANO-03 corrigée (PR #36, regroupée dans la PR #41) ; refus admin en 401 ou 403 (PR #37, regroupée dans la PR #41). Revue de la #34 par Xavier le 04/12. Note technique L5 mise à jour le 04/12 (PR #27) |
| **4 – Soutenance** (≈ 3 h) | L7, support L8, répétition de la démo (connexion + 401 ou 503) | Démo fluide, chacun sait tout expliquer | Support de soutenance L8 en 18 diapositives produit le 27/11 (PR #10, #11) ; à actualiser (mobile, cookie, recette 2) puis répétition : **à faire** |

Chaque itération commence par un point d'équipe de 15 min (M4 l'anime) : ce qui est fini, ce qui bloque, estimations revues, `TODO.md` mis à jour. Chaque séance commence par un tour de 5 min.

## 4. Règles de fonctionnement

Détail dans `CONTRIBUTING.md` ; l'essentiel :

- **Branches** : `main` toujours démontrable, alimentée seulement par PR ; `dev` pour l'intégration ; une branche de travail par lot ou par story.
- **Commits** : `type(zone): message à l'impératif`, petits, signés par leur auteur réel (l'historique Git prouve la contribution de chacun).
- **Pull Requests** : modèle `.github/pull_request_template.md`, story et REC liés, **au moins un relecteur** (colonne « Relit » ci-dessus), checklist sécurité cochée.
- **Définition de « terminé »** pour une story :
  1. règles de gestion implémentées côté serveur, droits contrôlés côté serveur ;
  2. tests `node:test` sur les règles quand il y en a ;
  3. scénarios REC liés joués sur la preview Vercel, avec les données de HAC-DATA-001 ;
  4. aucun mot de passe, jeton ou trace technique dans les réponses, les écrans et les journaux ;
  5. PR relue et fusionnée, case cochée dans `TODO.md`.
- **Ambiguïtés** : fonctionnelles → Produit, techniques → Direction Technique (L1 §8) ; en attendant la réponse, l'hypothèse retenue est écrite dans `docs/decisions.md`.
- **IA générative** : autorisée ; ce qu'elle produit est relu, testé et doit pouvoir être expliqué par son auteur.

## 5. Suivi et arbitrages

- **Tableau de suivi** : `TODO.md` (tâches par membre, cases cochées dans la PR qui livre) et la liste des PR GitHub (revues, discussions).
- **Recette et anomalies** : `docs/03-recette.md` (L6).
- **Journal des arbitrages** : `docs/decisions.md`, une ligne par décision (date, décision, raison, auteur). Arbitrages ouverts au 2026-11-25 (voir l'état réel dans `docs/decisions.md`) : mécanisme du 503 (M1), simulateur local et lancement par le jury (M1, risques R1 et R2 de L1), ré-inscription après LEFT et réactivation d'un objectif SUSPENDED (M2), contenus admin (M4).
