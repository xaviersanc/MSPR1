# MSPR TPRE501 – PULSE V1 « Coach & Challenges »

> Lecture ≈ 5 min. Synthèse du dossier projet fourni (`Doc public/`) pour reprendre le projet rapidement.
> Source de vérité = les documents HAC-* ; ce README les résume, il ne les remplace pas.

## 1. Contexte

- **Formation** : EPSI, Concepteur Développeur d'Applications (RNCP 37873, niveau 6), Bloc 1 « Développer une application sécurisée ». MSPR 2026-27, travail en **équipe de 4** (5 si effectif impair).
- **Entreprise fictive** : **HealthAI Coach** (Lille, 2021), plateforme B2B de prévention et bien-être pour les salariés. L'employeur finance, mais **n'accède jamais aux données individuelles** (indicateurs agrégés et anonymisés uniquement). C'est la règle fondatrice du produit.
- **Programme PULSE** (lancé le 15/02/2026) : modernisation progressive du SI existant (Java/Spring, PostgreSQL, web + mobile), sans interrompre l'existant.
  - **V1** : un incrément métier complet et exécutable ← *ce projet*
  - V2 : architecture, données SQL/NoSQL, API
  - V3 : qualification, Docker, CI/CD, préproduction
- **Notre rôle** : la « Squad PULSE ». La Direction Produit a déjà fourni parcours, maquettes et règles de gestion. La Direction Technique a fixé les contraintes d'intégration.

## 2. Objectif

Livrer une **application web responsive réellement exécutable** (pas une maquette), avec :

1. un **simulateur local du service d'authentification** (le vrai service est inaccessible), conforme à HAC-API-001 ;
2. **PULSE V1**, qui consomme ce simulateur uniquement via son API HTTP/JSON.

### Périmètre fonctionnel (F1–F6, obligatoire)

| # | Fonction | Contenu |
|---|---|---|
| F1 | Authentification et accès | Login/`me` via simulateur, rôles `USER` / `FUNCTIONAL_ADMIN`, gestion des échecs et de l'indisponibilité |
| F2 | Profil et préférences | Thème (ACTIVITE, SOMMEIL, HYDRATATION, STRESS, NUTRITION), notifications, fréquence (QUOTIDIEN, HEBDOMADAIRE, AUCUN), moment (MATIN, MIDI, SOIR), participation aux défis |
| F3 | Objectifs personnels | Créer, modifier, suspendre, clôturer, mettre à jour la progression. États ACTIVE → SUSPENDED → CLOSED |
| F4 | Défis collectifs | Lister, rejoindre un défi OPEN, suivre sa participation, quitter (LEFT). UPCOMING et CLOSED ne se rejoignent pas |
| F5 | Progression | Synthèse personnelle (objectifs, participations, métriques) avec états vides propres, sans classement nominatif |
| F6 | Administration | Espace réservé à `FUNCTIONAL_ADMIN` : lister, créer, modifier des défis. Contenus ARTICLE/FICHE/CONSEIL en SHOULD |

### Règles clés à ne jamais casser

- Les droits sont contrôlés **côté logique applicative**, pas seulement en masquant des boutons.
- Un utilisateur ne peut pas accéder aux données d'un autre en changeant un identifiant.
- Aucun mot de passe renvoyé par une API, aucun secret réel dans le dépôt, aucune stack trace affichée.
- 503 (service indisponible) ≠ 401 (mauvais identifiants) : messages distincts.
- Pas d'accès admin générique aux données personnelles. Données 100 % synthétiques.
- Aucun diagnostic ni avis médical, aucun classement nominatif entre salariés.

### Règles de gestion à implémenter (HAC-PROD-001 §6)

| Zone | Règles |
|---|---|
| Objectifs | Champs obligatoires : libellé, catégorie, **cible > 0**, unité. Création à l'état **ACTIVE**. ACTIVE : modifiable, suspendable, clôturable. SUSPENDED : consultable et clôturable (réactivation optionnelle). **CLOSED : plus modifiable**. Progression jamais négative. |
| Défis | Statuts OPEN, UPCOMING, CLOSED. Seul un défi OPEN se rejoint. UPCOMING et CLOSED restent consultables. |
| Participations | États ACTIVE, LEFT, **COMPLETED**. **Une seule participation active par défi** : répéter l'action ne crée pas de doublon. Quitter un défi → LEFT. Après LEFT, on peut le rejoindre de nouveau tant qu'il est OPEN. |
| Préférences | Thème : ACTIVITE, SOMMEIL, HYDRATATION, STRESS, NUTRITION. Fréquence : QUOTIDIEN, HEBDOMADAIRE, AUCUN. Moment : MATIN, MIDI, SOIR. Notifications et participation aux défis : oui/non. Toute autre valeur est refusée. |
| Admin défis | Champs obligatoires : titre, catégorie, description, période, cible, unité, statut cohérent. |
| Admin contenus (SHOULD) | Types ARTICLE, FICHE, CONSEIL. Statuts DRAFT, PUBLISHED. Un contenu DRAFT n'est pas publié. |
| Progression | Strictement personnelle. Une donnée absente donne un état vide explicite, pas une erreur. |

### Hors périmètre

IAM/SSO/OAuth2/MFA, application mobile native, architecture microservices ou cible, modèle de base cible, NoSQL, Docker industriel, CI/CD, Kubernetes, entraînement d'IA, nouvelles études UX ou personas.

## 3. Contrat du simulateur d'authentification (HAC-API-001)

| Endpoint | Rôle | Réponses |
|---|---|---|
| `POST /api/v1/auth/login` | Body `{email, password}` | **200** `{userId, email, displayName, role, accountStatus, accessToken, tokenType:"Bearer", expiresIn:3600}` ; **400** `AUTH_BAD_REQUEST` ; **401** `AUTH_INVALID_CREDENTIALS` ; **403** `AUTH_ACCOUNT_DISABLED` (seulement si email et mot de passe sont corrects) ; **503** `AUTH_SERVICE_UNAVAILABLE` |
| `GET /api/v1/auth/me` | Header `Authorization: Bearer <token>` | **200** identité (sans token) ; **401** `AUTH_INVALID_TOKEN` ; **503** `AUTH_SERVICE_UNAVAILABLE` ; 403 facultatif sur `/me` |

- Erreurs au format `{code, message}`. JSON en camelCase, dates en ISO 8601 UTC.
- `/login` : un champ absent ou une **chaîne vide** donne 400. Les propriétés supplémentaires peuvent être ignorées. Le message 401 ne doit pas révéler si l'email existe.
- L'`accessToken` est **opaque** : PULSE ne doit pas dépendre de sa forme (ne pas extraire l'id de `demo-token-usr-10027`).
- PULSE doit aussi gérer une **réponse invalide ou inattendue** du service, pas seulement les codes prévus (HAC-TECH-001 §4.5).
- L'**URL du service doit être configurable**. Les appels sont **regroupés dans une zone unique du code**. Les réponses sont contrôlées avant usage.
- La méthode pour déclencher le **503** est libre mais doit être **documentée et reproductible**.

## 4. Données de référence (HAC-DATA-001, classeur Excel, 7 onglets)

- **Comptes** (mot de passe de démo `DemoPassword!`, sauf l'admin `AdminDemo!`) :
  - `alex.martin@demo.healthaicoach.fr` (USER, usr-10027), le persona principal
  - samira.benali, chloe.nguyen, mehdi.laurent (USER)
  - `thomas.roy@demo.healthaicoach.fr` (USER, **DISABLED**)
  - `lea.bernard@demo.healthaicoach.fr` (**FUNCTIONAL_ADMIN**, adm-10001)
- Onglets : préférences (pref-001..005), objectifs (goal-001..010), défis (chl-001..006), participations (part-001..010), progression (met-001..008), contenus (cnt-001..006).
- Cas utiles : chl-001 et chl-002 sont OPEN. chl-003 et chl-006 sont UPCOMING. **chl-004 est CLOSED**. chl-005 est OPEN. part-006 est LEFT. part-007 et part-008 sont COMPLETED. goal-004 est SUSPENDED. goal-006 et goal-009 sont CLOSED.
- Ces données ne sont **pas un schéma de base cible**. Le stockage de V1 reste simple et libre.

### Pièges des données

- **Alex participe déjà à chl-001** (part-001, ACTIVE). Pour Alex, rejoindre chl-001 doit être **refusé comme doublon**. Les cas de démo du backlog (US-CHAL-03) sont : **chl-005** pour une inscription normale, chl-001 pour le refus de doublon, **chl-002** pour une nouvelle inscription après LEFT (part-006), chl-003 et chl-004 pour les refus.
- **Les dates des défis sont passées** (février-mars 2026). Il faut utiliser le **statut stocké**. Calculer le statut à partir des dates rendrait tous les défis CLOSED et ferait échouer la recette.
- **État vide à montrer** : Alex n'a aucune métrique `WELLBEING_CHECKINS` ni `HYDRATION_DAYS` (US-PROG-02).
- **Format du classeur** : décimales à virgule (`7,5`, `1,8`) et booléens `VRAI`/`FAUX`, à convertir à l'import.
- Thomas Roy (DISABLED) a des préférences (pref-003), mais il ne peut pas ouvrir de session.

## 5. Recette minimale (HAC-ACC-001)

REC-01 connexion Alex → REC-02 mauvais identifiants → REC-03 compte DISABLED (Thomas) → **REC-04 503** → REC-05 `/me` avec token → REC-06 modifier pref-001 → REC-07 créer un objectif + changer son état ou sa progression → REC-08 rejoindre un défi OPEN (pour Alex : chl-005 ou chl-002, voir §4) → **REC-09 refus sur chl-004** → REC-10 synthèse de progression → REC-11 accès admin (Léa) → **REC-12 USER refusé en admin (accès direct)** → REC-13 créer ou modifier un défi.

**Bloquant pour l'acceptation** :

- app non lançable depuis le dépôt ;
- écrans statiques ;
- simulateur absent ou contourné ;
- USER qui accède à l'admin ;
- mot de passe ou information individuelle sensible exposé dans une réponse, un écran **ou un journal applicatif** (attention aux logs) ;
- création/modification de défi impossible ;
- erreurs d'auth non maîtrisées ;
- données réelles.

**Anomalie critique** = elle empêche un scénario de recette ou viole la sécurité (§4.1) ou la confidentialité (§4.5).

## 6. Livrables (cahier des charges §7)

| ID | Livrable | Contrainte |
|---|---|---|
| L1 | Note de prise en charge (éléments reçus, ambiguïtés, hypothèses, risques, périmètre) | L1+L2 fusionnables, ≤ 5 p |
| L2 | Dossier de pilotage (backlog opérationnel, rôles, itérations, règles d'équipe, arbitrages) | idem |
| L3 | Dépôt Git + **README** (prérequis, installation, config, conventions, lancement de PULSE **et** du simulateur) | historique Git exploitable |
| L4 | **PULSE V1 exécutable** + simulateur intégré via HAC-API-001 | |
| L5 | Note technique (organisation du code, composants, intégration auth, sécurité, limites) | peut aller dans le README |
| L6 | Dossier de recette (scénarios, résultats, anomalies, corrections, écarts) | ≤ 5 p |
| L7 | Bilan de version et recommandations V2 (dette, limites) | peut aller dans L8 |
| L8 | Support de revue de version (démarche, choix, démo, recette, reco V2) | |

## 7. Évaluation et soutenance

- **Préparation : 21 h**, en équipe. **Soutenance : 50 min** = 20 min d'oral + 30 min d'entretien avec un jury de 2 évaluateurs externes.
- **Démo obligatoire** : connexion via le simulateur **et au moins une erreur (401 ou 503)**.
- **Chaque membre** doit savoir expliquer : le fonctionnement général, une partie du code, les règles métier, l'intégration auth, la sécurité, et sa propre contribution.
- **8 compétences notées /20** : environnement (coef 2), interfaces (4), composants métier (3), gestion de projet (2), intégration d'un service externe (2), sécurité et confidentialité (3), recette et anomalies (2), présentation et reprise (1).
- **Validation** : moyenne ≥ 12/20, **aucune note ≤ 7**, et pas deux notes entre 7,1 et 11.
- **Questions à préparer** (HAC-TECH-001 §8) : ce qui existait avant nous, ce que la Squad a réellement développé, pourquoi on ne redéfinit pas le service d'auth, pourquoi un simulateur, comment PULSE le consomme, **ce qui changerait si on le remplaçait par le vrai service** (réponse attendue : uniquement l'URL), les limites à reprendre en V2.
- **Travaux attendus en plus du code** (cahier des charges §5.2 et §5.6) : tableau de suivi, revues de code, vérifications automatisées simples.
- **IA générative autorisée**, mais tout ce qu'elle produit doit être compris, vérifié et conforme aux contrats. Ce qu'on ne sait pas expliquer n'est pas considéré comme maîtrisé.

## 8. Cadre et contacts fictifs

- **Produit** : Nadia Benali (directrice), Hugo Fernandez (PO). Toute ambiguïté fonctionnelle remonte au Produit avant arbitrage. Toute ambiguïté technique remonte à la Direction Technique.
- **Priorités MoSCoW** : MUST = F1 à F6 (admin = défis). SHOULD = contenus admin, états vides et confirmations soignés, confort responsive. COULD = bonus sans risque pour les MUST. Une expérimentation en plus n'est permise qu'**après** démonstration de F1 à F6.
- **Qui fait foi en cas de doute** (HAC-TECH-001 §9, une source par sujet) : cahier des charges (= « HAC-PULSE-V1-001 Ordre de mission » cité dans les annexes) pour ce qu'il faut réaliser · HAC-API-001 pour le contrat d'auth · HAC-DATA-001 pour les données · HAC-ACC-001 pour ce qu'il faut valider · HAC-TECH-001 pour les contraintes · HAC-PROD-001, BACKLOG et UX pour le cadrage, les stories et les écrans.
- **Ambiguïté relevée** : le backlog cite RG-CHAL-09 et ACC-CHAL-09, qui n'existent dans aucun document (à signaler au Produit, voir `docs/01-prise-en-charge.md`).

## 9. Contenu du dépôt

```
README.md                ← ce fichier
CONTRIBUTING.md          Branches, commits, revues, checklist sécurité, lancement
.env.example             Ports, AUTH_SERVICE_URL, SIM_FORCE_UNAVAILABLE (à copier en .env)
package.json             Monorepo npm (workspaces) : npm run sim | backend | frontend
simulator/               Simulateur d'authentification HAC-API-001 (séparé de PULSE)
pulse/backend/           API métier : seul appelant du simulateur (src/auth/), contrôle des droits
pulse/frontend/          Interface web responsive (n'appelle que le backend)
docs/                    L1, L2, L6, L5, L7 et journal des décisions
Doc public/
├─ 2026-2027 CDA Sujet MSPR TPRE501 - PULSE V1.pdf   Cahier des charges (mission, périmètre, livrables, notation)
└─ Annexe/
   ├─ 02_HAC-PROD-001  Cadrage fonctionnel : objectifs, personas, parcours P1-P6, règles de gestion RG-*
   ├─ 03_HAC-TECH-001  SI existant, principes d'intégration, responsabilités de la Squad
   ├─ 04_HAC-API-001   Contrat de l'API d'authentification (à simuler et intégrer)
   ├─ 05_HAC-BACKLOG-001.xlsx   Backlog produit (user stories US-*, priorités MoSCoW, liens RG/ACC)
   ├─ 06_HAC-DATA-001.xlsm      Données fictives (utilisateurs, préférences, objectifs, défis, participations, métriques, contenus)
   ├─ 07_HAC-UX-001    Parcours et écrans de référence (PDF image, voir note)
   └─ 08_HAC-ACC-001   Critères d'acceptation ACC-* et scénarios de recette REC-01..13
```

> **Note** : `07_HAC-UX-001` est un PDF composé d'images, sans texte extractible. Il n'a pas été résumé ici : **à ouvrir à la main** pour les maquettes. Les règles UX générales sont dans HAC-PROD-001 §8 (sobre, rassurant, sans ton culpabilisant ou médical, états vides utiles, retour visible sur chaque action, accessibilité et contrastes).

## 10. État actuel et prochaines étapes

**Squelette en place, aucun code applicatif.** La structure du monorepo, la configuration, les règles d'équipe et les modèles de documents existent. Les scripts `npm run sim` et `npm run backend` échoueront tant que `src/server.js` n'existe pas. Le frontend reste à initialiser. La procédure de lancement est dans `CONTRIBUTING.md` (Node.js ≥ 20).

1. ~~Lire les documents~~, compléter L1 (`docs/01-prise-en-charge.md`) avec ambiguïtés, hypothèses et risques.
2. ~~Stack et structure~~ (fait : monorepo Node.js, voir `docs/decisions.md`). Attribuer les rôles Membre 1 à 4 et créer le tableau de suivi (L2, `docs/02-pilotage.md`).
3. Développer **le simulateur d'abord** (endpoints, 5 codes HTTP, mécanisme 503 documenté), puis le client auth isolé dans PULSE.
4. Dérouler F1 → F6, en traitant la sécurité (contrôle des droits côté serveur) au fil de l'eau.
5. Passer REC-01..13, corriger les anomalies critiques, rédiger L5, L6, L7.
6. Préparer le support (L8) et répéter la démo, avec chacun capable d'expliquer le code.

### Décisions laissées à l'équipe (à consigner dans `docs/decisions.md`)

- Stockage simple de V1 (JSON ou SQLite).
- Statut des défis : stocké, et non calculé depuis les dates (voir §4, pièges des données).
- Rejoindre à nouveau un défi après LEFT : nouvelle participation ou réactivation (**à documenter**).
- Réactivation d'un objectif SUSPENDED (optionnelle).
- Méthode de déclenchement du 503.
- Contenus admin : à faire ou non.
