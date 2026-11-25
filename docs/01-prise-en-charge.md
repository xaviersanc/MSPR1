# L1 – Note de prise en charge

> Responsable : M4 (voir `TODO.md`). Maximum 5 pages avec L2. Version du 2026-11-25, à valider en point d'équipe.
> Cette note n'est pas une nouvelle étude de besoin : elle dit ce que la Squad a compris, ce qui reste flou et ce qu'elle retient.

## 1. Éléments reçus

| Document | Version | Rôle pour la Squad | Lecture |
|---|---|---|---|
| Cahier des charges MSPR (= HAC-PULSE-V1-001, ordre de mission) | 2026-27 | Ce qu'il faut réaliser, livrables L1 à L8 | Lu |
| HAC-PROD-001 Cadrage fonctionnel | 1.2 | Parcours P1-P6, règles RG-*, priorités MoSCoW, principes UX | Lu |
| HAC-TECH-001 SI existant | 1.2 | Contraintes d'intégration, périmètre de la Squad | Lu |
| HAC-API-001 API d'authentification | 1.2 | Contrat `/login` et `/me` à simuler puis consommer | Lu |
| HAC-BACKLOG-001 Backlog initial | 1.2 | 20 user stories (19 MUST, 1 SHOULD) | Lu |
| HAC-DATA-001 Données fictives | 1.2 | 6 comptes, 7 onglets de données synthétiques | Lu |
| HAC-UX-001 Parcours et écrans | Janv. 2026 | 11 pages : écrans de référence P1 à P6, états d'interface (PDF d'images) | Lu à l'écran |
| HAC-ACC-001 Critères d'acceptation | – | Critères ACC-*, scénarios REC-01 à 13, conditions bloquantes | Lu |

En cas de doute, une seule source fait foi par sujet (HAC-TECH-001 §9) : l'ordre de mission pour le périmètre, HAC-API-001 pour l'authentification, HAC-DATA-001 pour les données, HAC-ACC-001 pour la validation.

## 2. Objectifs de réalisation

1. Livrer **PULSE V1 « Coach & Challenges »**, une application web responsive **réellement exécutable** couvrant F1 à F6, avec les seules données synthétiques de HAC-DATA-001.
2. Développer un **simulateur du service d'authentification** conforme à HAC-API-001 (codes 200, 400, 401, 403, 503), clairement séparé du code de PULSE.
3. Faire consommer ce simulateur par PULSE **uniquement par HTTP**, via une URL configurable et un client unique, comme s'il s'agissait du service réel.
4. Garantir la sécurité et la confidentialité : droits contrôlés côté serveur, aucun mot de passe exposé (réponse, écran ou journal), aucune donnée individuelle accessible à l'employeur ni à l'admin.
5. Démontrer la version par les scénarios REC-01 à REC-13, sans anomalie critique, et préparer la reprise en V2.

## 3. Décisions déjà actées et décisions laissées à la Squad

| Actées par HealthAI Coach (non négociables) | Laissées à la Squad (à tracer dans `docs/decisions.md`) |
|---|---|
| Évolution progressive du SI, sans toucher au socle Java/Spring ni à la base PostgreSQL historique | Organisation du code, bibliothèques, stack |
| Le service central d'authentification est conservé ; son contrat HAC-API-001 fait référence | Mécanisme de stockage « simple » de V1 |
| Développer un **simulateur local** de ce service, alimenté par HAC-DATA-001 | Méthode de déclenchement du 503 (reproductible et documentée) |
| PULSE consomme le simulateur **uniquement via l'API documentée** | Ré-inscription après LEFT : nouvelle participation ou réactivation |
| Maquettes, personas, parcours et règles du Produit sont les références de départ | Réactivation d'un objectif SUSPENDED (optionnelle) |
| Architecture cible, SQL/NoSQL, Docker, CI/CD : renvoyés en V2 et V3 | Contenus admin (SHOULD) : faire ou non |

## 4. Ambiguïtés relevées

| # | Constat | Source | Traitement proposé |
|---|---|---|---|
| A1 | Le backlog cite **RG-CHAL-09** (US-CHAL-03) et **ACC-CHAL-09** (US-CHAL-02 et 03), qui n'existent pas : les règles s'arrêtent à RG-CHAL-08, les critères à ACC-CHAL-08. | BACKLOG, PROD §6.4, ACC §7 | **À signaler au Produit** (H. Fernandez). En attendant, on suppose qu'ils désignent la règle non numérotée de PROD §6.4 (retour sur un défi OPEN après LEFT). |
| A2 | REC-08 propose « chl-001 ou chl-002 », mais Alex participe déjà à chl-001 (part-001, ACTIVE) : l'inscription serait refusée comme doublon (RG-CHAL-05). | ACC §11, DATA 05 | Démo avec Alex : **chl-005** (inscription normale) ou **chl-002** (retour après LEFT, part-006). chl-001 sert au refus de doublon. |
| A3 | Toutes les dates des défis sont passées (janvier à mars 2026), alors que chl-001, 002 et 005 sont OPEN. | DATA 04 | Le **statut stocké fait foi**, il n'est jamais recalculé depuis les dates (sinon tous les défis deviennent CLOSED et la recette échoue). |
| A4 | « Statut cohérent » d'un défi créé ou modifié par l'admin (RG-ADM-03) n'est pas défini. | PROD §6.6 | Hypothèse H5 ci-dessous ; à confirmer par le Produit. |
| A5 | Aucune règle ne dit **quand** une participation devient COMPLETED, ni ce que deviennent les participations ACTIVE quand l'admin passe un défi à CLOSED. | PROD §6.4, DATA 05 | Hypothèse H6 ci-dessous. |
| A6 | La pile « validée par la Direction Technique » (PROD §9) n'est décrite nulle part pour PULSE ; seul l'existant (Java/Spring, PostgreSQL) est connu. | PROD §9, TECH §6 | Choix de la Squad, justifié dans L5 ; PostgreSQL (Supabase) reste aligné avec la trajectoire. **À valider avec la Direction Technique.** |
| A7 | L'écran admin de HAC-UX-001 (p. 10) ne propose que « Consulter » sur un défi CLOSED, alors qu'aucune règle écrite n'interdit de le modifier. | UX p. 10, PROD §6.6 | Un défi CLOSED est en lecture seule dans l'admin (H5). La maquette fait foi pour les écrans (TECH §9). |
| A8 | Petites incohérences de données : goal-006 dépasse sa cible (165/150) ; goal-007 « Se coucher avant 23 h 30 » a pour unité jours/semaine. | DATA 03 | Données reprises telles quelles ; une progression supérieure à la cible est acceptée. |

## 5. Hypothèses de travail

- **H1 – Stack** : Next.js (pages et routes API), Supabase (PostgreSQL), hébergement Vercel. Décision M1 du 2026-11-25.
- **H2 – Simulateur** : le service d'authentification de la Squad *est* le simulateur exigé (ACC-AUTH-01). Il vit dans une zone de code séparée (`auth/`), **se lance en local** depuis le dépôt et peut aussi être déployé. PULSE l'appelle par `AUTH_SERVICE_URL`, jamais par import direct.
- **H3 – Séparation des données** : les tables du simulateur (`users`, `sessions`, `app_settings`) ne sont lues que par le code du simulateur. PULSE ne connaît d'un utilisateur que ce que renvoie `/me` (ACC-AUTH-10, condition bloquante).
- **H4 – 503** : interrupteur dans `app_settings`, basculé sans redéploiement (proposition M1, à documenter dans le README).
- **H5 – Défi administré** : champs obligatoires = titre, catégorie (les 5 thèmes de RG-PREF-02), description, date de début ≤ date de fin, cible > 0, unité, statut ∈ {OPEN, UPCOMING, CLOSED}. Le statut est choisi par l'admin et n'est pas contrôlé par rapport à la date du jour (cohérence avec A3). Un défi OPEN ou UPCOMING est modifiable, y compris pour le fermer ; un défi CLOSED ne l'est plus (A7).
- **H6 – Participations** : COMPLETED n'existe que dans les données fournies ; V1 ne crée aucune transition automatique vers COMPLETED. La fermeture d'un défi par l'admin ne modifie pas les participations existantes ; on ne peut simplement plus le rejoindre.
- **H7 – Session** : jeton valable 3 600 s, sans renouvellement (non demandé par HAC-API-001 §9). À expiration, PULSE renvoie vers la connexion avec un message clair.
- **H8 – Admin et données personnelles** : l'espace admin ne montre que des défis (et des contenus si le SHOULD est fait), jamais de participant nominatif ni de progression individuelle (RG-ADM-06).

## 6. Dépendances et risques

| # | Risque | Prob. | Impact | Parade |
|---|---|---|---|---|
| R1 | **Écart avec « simulateur local »** : un service seulement hébergé (Vercel + Supabase) peut être jugé non conforme à ACC-AUTH-01 et à HAC-TECH-001 §3.4. | Moyenne | Bloquant | H2 : lancement local documenté et vocabulaire « simulateur » dans le code et le README. |
| R2 | **Jury incapable de lancer l'app** (ACC-GEN-01, bloquant) : Supabase exige des clés qui ne sont pas dans le dépôt. | Moyenne | Bloquant | Procédure de lancement testée sur un poste neuf par un autre membre que M1 ; script de seed ; instance de démo + `.env.example` complet ; plan B décidé par M1 (Supabase local ou stockage de secours). |
| R3 | **Couplage PULSE / simulateur** : même projet et même base, tentation de lire `users` directement. | Moyenne | Bloquant | H3, client `authClient` unique, relecture croisée ciblée sur ce point. |
| R4 | **Socle M1 en retard** : M2, M3 et M4 en dépendent (schéma, auth, `requireRole`). | Moyenne | Fort | Socle en itération 1 ; en attendant, règles, cas de test et écrans préparés hors base. |
| R5 | **Fuite de données sensibles** dans les journaux (mot de passe, jeton) ou dans l'admin. | Faible | Bloquant | Checklist sécurité de `CONTRIBUTING.md` à chaque PR ; recherche de `console.log` en itération 3. |
| R6 | **Statuts recalculés depuis les dates** par erreur (A3). | Faible | Fort | Règle écrite dans le README et le seed ; cas couverts par REC-08 et REC-09. |
| R7 | **Charge sur 21 h** : 6 fonctions, 8 livrables, chacun doit savoir expliquer tout le projet. | Forte | Fort | MUST d'abord ; contenus admin seulement en itération 3 si capacité ; L5 et L6 remplis au fil de l'eau. |
| R8 | **Contribution inégale visible dans Git** (compétence notée). | Moyenne | Moyen | Commits signés par leur auteur, une PR par story, relecteur désigné. |

Dépendance externe : aucune, hormis les comptes Vercel et Supabase (gratuits), dont l'accès doit être partagé avec toute l'équipe.

## 7. Périmètre retenu

- **Inclus (MUST)** : F1 à F6 et les 19 user stories MUST de HAC-BACKLOG-001, démontrés par REC-01 à REC-13. F6 couvre la consultation, la création et la modification des défis.
- **Si capacité, en itération 3 (SHOULD)** : administration des contenus (US-ADM-04), états vides et confirmations soignés, confort responsive.
- **Exclu** : tout ce que listent le cahier des charges §6 et HAC-ACC-001 §13 (IAM/SSO/OAuth2/MFA, application mobile native, architecture cible, NoSQL, Docker, CI/CD de production, IA), ainsi que la suppression de défis, la gestion de comptes et le renouvellement de jeton.
- **Démo** : connexion d'Alex, une erreur (401 **et** 503 si le temps le permet), préférences, objectif, inscription à chl-005, refus sur chl-004, synthèse, puis Léa en admin et refus d'Alex sur l'admin.

## 8. Questions à remonter

- **Produit** : A1 (RG-CHAL-09 / ACC-CHAL-09), A4 (statut cohérent), A5 (passage à COMPLETED).
- **Direction Technique** : A6 (stack), R1 (simulateur hébergé et local).
