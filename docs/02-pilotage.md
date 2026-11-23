# L2 – Dossier de pilotage

> À compléter par l'équipe. Maximum 5 pages si fusionné avec L1.

## 1. Équipe et responsabilités

Remplacer `Membre N` par les noms. Chacun contribue au code **et** reste responsable de sa zone. Les relectures se font en croisé.

| Rôle | Responsable | Périmètre principal | Relecteur |
|---|---|---|---|
| **1. Auth et sécurité** | Membre 1 | Simulateur (`/simulator`), client auth backend, middleware rôles, cas 400/401/403/503, REC-01 à 05, REC-12 | Membre 2 |
| **2. Backend métier** | Membre 2 | F2 préférences, F3 objectifs, F4 défis (côté utilisateur), F5 progression, stockage simple, REC-06 à 10 | Membre 1 |
| **3. Frontend** | Membre 3 | Tous les écrans utilisateur, responsive, accessibilité, états vides et erreurs, garde de routes | Membre 4 |
| **4. Administration, QA et pilotage** | Membre 4 | F6 admin (back et front), contenus SHOULD, backlog et tableau de suivi, recette (L6), documents L1, L2, L5, L7, support L8, REC-11 et 13 | Membre 3 |

Transverse : tout le monde prépare la soutenance et doit savoir expliquer le projet entier et sa propre contribution.

## 2. Découpage par itération (proposition sur 21 h)

| Itération | Contenu | Sortie attendue |
|---|---|---|
| **0 – Cadrage** (≈ 2 h) | Lecture des docs, L1, choix de stack, création du dépôt, tableau de suivi | Dépôt prêt, backlog opérationnel |
| **1 – Socle** (≈ 5 h) | Simulateur complet (M1) ; squelette backend et frontend, stockage et connexion/rôles (M2, M3) ; modèle de défi et routes admin (M4) | REC-01 à 05 passent |
| **2 – Parcours utilisateur** (≈ 7 h) | F2, F3, F4, F5 en backend et frontend ; F6 défis admin | REC-06 à 13 passent |
| **3 – Qualité et recette** (≈ 4 h) | Revue croisée, correction des anomalies critiques, tests simples, REC complets, L5 et L6 | Zéro anomalie bloquante |
| **4 – Soutenance** (≈ 3 h) | L7, support L8, répétition de la démo (dont un cas 401 ou 503) | Démo fluide |

## 3. Backlog opérationnel

Source : `Doc public/Annexe/05_HAC-BACKLOG-001.xlsx`. Un ticket = une story ou une sous-tâche.

| Story | Priorité | Responsable | Itération | Statut |
|---|---|---|---|---|
| US-AUTH-01 Connexion | MUST | M1 | 1 | À faire |
| US-AUTH-02 Messages d'échec et 503 | MUST | M1 + M3 | 1 | À faire |
| US-AUTH-03 Accès admin par rôle | MUST | M1 + M4 | 1 | À faire |
| US-PREF-01, 02 Préférences | MUST | M2 (back) + M3 (UI) | 2 | À faire |
| US-GOAL-01 à 04 Objectifs | MUST | M2 + M3 | 2 | À faire |
| US-CHAL-01 à 05 Défis | MUST | M2 + M3 | 2 | À faire |
| US-PROG-01, 02 Progression | MUST | M2 + M3 | 2 | À faire |
| US-ADM-01 à 03 Admin défis | MUST | M4 (back + front) | 2 | À faire |
| US-ADM-04 Contenus admin | SHOULD | M4 | 3 (si capacité) | À faire |

## 4. Règles de fonctionnement

Voir `CONTRIBUTING.md` (branches, commits, revues). Point d'équipe court à chaque début d'itération et daily de 5 min lors de chaque séance.

## 5. Journal des arbitrages

Voir `docs/decisions.md`.
