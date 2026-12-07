---
title: PULSE V1 — Revue de version
footer: PULSE V1 « Coach & Challenges » · Revue de version · MSPR TPRE501
duration: 20
---

@cover @dark
^ MSPR TPRE501 · EPSI CDA 2026-2027
# PULSE V1 // « Coach & Challenges »
Revue de version · Squad PULSE : Xavier, Emma, Kilian, Alexandre

Note: M4 ouvre. Se présenter en une phrase chacun (prénom et rôle), puis annoncer le plan : 20 minutes, démo au milieu, puis vos questions.

---

^ Déroulé · 20 minutes
## Sept parties, chacun présente ce qu'il a porté

| # | Partie | Durée | Orateur |
|---|---|---|---|
| 1 | Contexte et mission | 2 min | Alexandre |
| 2 | Démarche et organisation | 2 min | Alexandre |
| 3 | Architecture et intégration de l'authentification | 3 min | Xavier |
| 4 | Démonstration | 8 min | Kilian, avec Emma et Alexandre |
| 5 | Sécurité et confidentialité | 2 min | Xavier |
| 6 | Recette | 1 min 30 | Alexandre |
| 7 | Bilan et recommandations V2 | 1 min 30 | Emma |

Note: Ne pas lire le tableau : dire seulement « quatre membres, sept parties, la démo au milieu ». Chacun cite sa contribution pendant sa partie.

---

^ 1 · Contexte
## HealthAI Coach fait évoluer son SI sans toucher au socle

::: cols
### Ce qui existait avant nous
- Plateforme web et mobile de coaching santé
- Socle Java/Spring, base PostgreSQL historique
- Service central d'authentification, au contrat imposé (HAC-API-001)
+++
### Ce que la Squad livre
- **PULSE V1**, une application web responsive, réellement exécutable
- Un **service d'authentification** conforme au contrat, isolé du reste du code
- Son intégration par HTTP, la recette, les documents L1 à L8
:::

Note: Message clé : on ne réécrit pas l'existant, on l'intègre. Le service d'auth respecte HAC-API-001 ; le remplacer par le vrai ne demande que de changer une URL (on le montrera).

---

^ 1 · Périmètre
## Six fonctions, toutes obligatoires sauf les contenus

| Fonction | Ce qu'elle permet |
|---|---|
| F1 · Connexion | Contrat HAC-API-001 : codes 200, 400, 401, 403, 503 |
| F2 · Préférences | Thème, fréquence et moment des rappels |
| F3 · Objectifs | Créer, suivre, suspendre, clôturer |
| F4 · Défis | Rejoindre, quitter, sans doublon |
| F5 · Progression | Synthèse personnelle, aucun classement |
| F6 · Administration | Défis réservés à l'admin fonctionnel ; contenus en SHOULD |

Note: Données 100 % fictives (HAC-DATA-001). Dire où en sont les contenus admin le jour J : [à compléter : faits ou non, et pourquoi].

---

^ 2 · Démarche
## Huit ambiguïtés relevées, chacune tranchée et tracée

::: cards
### Des dates toutes passées
Les défis ouverts ont des dates de 2026 déjà échues : le **statut stocké fait foi**, il n'est jamais recalculé.
+++
### Des règles introuvables
Le backlog cite RG-CHAL-09 et ACC-CHAL-09, qui n'existent pas : **signalé au Produit**, hypothèse documentée.
+++
### Un défi clôturé
Aucune règle n'interdit de le modifier, mais la maquette ne propose que « Consulter » : **lecture seule**.
:::

Toutes les décisions sont datées dans `docs/decisions.md` (L1, L2).

Note: Montrer qu'on a lu les sources de près et qu'on a tranché sans inventer : chaque choix a une source et une trace. Les huit sont dans L1 §4.

---

^ 2 · Organisation
## Quatre rôles, des relectures croisées, un tableau partagé

Une story Jira, une branche, une PR relue par un autre membre, puis intégration dans `dev`.

| Itération | Contenu | Réalisé |
|---|---|---|
| 0 · Cadrage | Lecture des sources, L1, L2, stack | 25/11 |
| 1 · Socle | Base, service d'auth, client, gardes de rôle | 25/11 |
| 2 · Parcours | F2 à F6, back et front | [à compléter] |
| 3 · Qualité | Revue croisée, recette complète | [à compléter] |
| 4 · Soutenance | L7, L8, répétition | [à compléter] |

Note: Flux : story Jira (projet KAN, une epic par membre), branche de fonctionnalité, PR vers la branche du membre, relue, puis dev, puis main démontrable. Relecteurs : M1 relit M2, M2 relit M1, M3 relit M4, M4 relit M3. L'historique Git prouve la contribution de chacun. Compléter les dates réelles et un arbitrage marquant (L2).

---

^ 3 · Architecture
## PULSE n'appelle l'authentification qu'en HTTP, par un seul client

::: flow
- Écran PULSE dans le navigateur
- Route serveur PULSE, protégée par withAuth
- Client unique auth/authClient
- AUTH_SERVICE_URL
- Service d'auth isolé dans auth/service
:::

::: cols
### Stack
Next.js (pages et routes API), Supabase (PostgreSQL), hébergement Vercel.
+++
### Isolement
PULSE ne lit jamais les tables du service : il ne connaît d'un utilisateur que la réponse de `/me`.
:::

Note: Xavier. Expliquer pourquoi un service séparé même dans le même déploiement : on simule le vrai service, on le consomme comme lui. Jeton opaque de 256 bits, seul son hachage est stocké, expiration 3 600 s.

---

^ 3 · Intégration
## Le client ne fait confiance à aucune réponse

::: cards
### Réponse contrôlée
Forme, rôle, statut du compte, type de jeton : tout est vérifié avant usage.
+++
### Panne maîtrisée
Réponse invalide, délai de 5 s dépassé ou réseau coupé : **503**, jamais un crash.
+++
### 503 reproductible
`npm run auth:503 -- on` bascule l'indisponibilité en base, sans redéployer.
:::

!! 1 variable
à changer pour passer au vrai service : `AUTH_SERVICE_URL`

Note: Xavier. Le texte d'erreur du service n'est jamais relayé tel quel : PULSE écrit ses propres messages. Le 401 est identique pour un email inconnu et un mauvais mot de passe.

---

@alt
^ 4 · Démonstration · 8 minutes
## Un parcours salarié, un parcours admin, deux erreurs

::: timeline
- 0:00 | Mauvais mot de passe : 401 sans indice
- 0:40 | Alex se connecte : tableau de bord
- 1:10 | Préférences, puis objectif créé et suspendu
- 3:10 | Défi rejoint ; défi clôturé refusé
- 4:10 | Progression personnelle
- 4:50 | Alex tente l'URL admin : refus serveur
- 5:20 | Léa crée et modifie un défi
- 6:40 | Service coupé : message 503
:::

Note: Kilian pilote, Emma commente F2 à F5, Alexandre commente l'admin. Préparation la veille : seed rejoué, 503 testé, onglet privé, zoom 125 %. Au 04/12, F2 à F5 sont réelles (routes de M2) ; écritures et 503 rejoués sur une base rejouée le 07/12 (campagne 4, conformes) ; rejouer le seed la veille. Plan B : démo en local (npm run dev) ou vidéo enregistrée. Déroulé complet : L8 §2.

---

^ 4 · Écrans
## L'interface suit la maquette validée

![Tableau de bord d'Alex Martin (maquette M3)](maquette-tableau-de-bord.png)

Note: [à compléter : remplacer par une capture de l'application réelle avant la soutenance.] Points à montrer : mention « vos données restent personnelles », aucun classement entre salariés.

---

^ 4 · Administration
## L'admin gère les défis, jamais les données des salariés

![Espace d'administration de Léa Bernard (maquette M3)](maquette-admin.png)

Note: Alexandre. Contrôles de saisie (date de fin avant début refusée, cible > 0), défi clôturé en lecture seule. [à compléter : capture de l'application réelle.]

---

^ 5 · Sécurité
## Les droits se contrôlent sur le serveur, jamais dans l'écran

::: cards
### Identité
Tirée du jeton validé, jamais du navigateur.
+++
### Rôle
Route admin : 403 pour un salarié, même par l'URL.
+++
### Confidentialité
L'admin ne voit que les défis, aucune donnée individuelle.
+++
### Aucune fuite
Mots de passe hachés, journal filtré, erreurs sans détail.
:::

Note: Xavier. Masquer un lien n'est qu'un confort : la preuve, c'est REC-12 en démo. Mots de passe en bcrypt, jeton haché, journal à liste blanche, clé Supabase côté serveur uniquement, RLS activé.

---

^ 6 · Recette
## Treize scénarios officiels, quatre campagnes de recette

| Bloc | Scénarios | Résultat |
|---|---|---|
| Connexion et erreurs | REC-01 à 05 | Conformes en API (48 vérifications) ; REC-04 conforme (07/12) |
| Parcours salarié | REC-06 à 10 | Conformes en API (42 vérifications) et à l'écran, écritures comprises (07/12) |
| Administration et droits | REC-11 à 13 | REC-11 et 12 conformes à l'écran (04/12) ; REC-13 conforme en API et à l'écran (07/12) |
| Complémentaires | REC-S1 à S12 | S1 à S5, S7 à S9 conformes ; S11 local seulement |

ANO-01 à 03 vérifiées ; aucune critique ouverte. 145 tests passent ; navigateur : 32 vérifications sur 32.

Note: Alexandre. Trois anomalies relevées en campagne 1 : l'espace admin fermé à l'écran (ANO-01, corrigée par le cookie de session, vérifiée à l'écran), la synthèse sans métriques (ANO-02, types tronqués corrigés, test de non-régression, vérifiée à l'écran) et l'écart de la route technique de santé (ANO-03, corrigée : elle ne lit plus les tables du simulateur). Plus rien n'est simulé : dire sans détour ce qui reste à rejouer sur une base rejouée (écritures REC-06 à 08, REC-13, REC-04). Campagne 3 : e2e navigateur du 04/12 sur dev cf7930d. Détail : L6 §2 et §7.

---

^ 7 · Bilan
## Des limites choisies dès le cadrage, pas subies

- La session expire au bout d'une heure, sans renouvellement
- Le statut d'un défi est saisi par l'admin, jamais déduit des dates
- Un défi clôturé ne se rouvre pas ; pas de suppression de défi
- Limitation des tentatives de connexion en mémoire, par instance (429 après 10 échecs en 15 min)
- Le service d'auth n'est pas un IAM complet : ni MFA, ni gestion des comptes

Note: Emma. Dette constatée : pas de route de déconnexion côté service ; limite de débit propre à chaque instance ; base de recette partagée (REC-04 coupe aussi la production ; rejoué le 07/12 en 2 s). Corrigées au 04/12 : routes F2 à F5 livrées et branchées (données de démo supprimées), pages admin refusées en 401 ou 403, santé de PULSE sans lecture des tables du simulateur, limitation des tentatives de connexion. Retour d'expérience et avis : à écrire par l'équipe (L7).

---

^ 7 · Recommandations
## Pour V2 : séparer, documenter, persister

::: cards
### Architecture
[à compléter] Séparer métier, accès aux données et routes, à partir des modules de lib/domain.
+++
### Données
[à compléter] Modèle relationnel cible et migrations versionnées.
+++
### Services et API
[à compléter] Contrat OpenAPI des API PULSE, comme HAC-API-001.
+++
### Qualité
[à compléter] Recette rejouée automatiquement, tests d'interface.
:::

Note: Emma. Thèmes imposés par le cahier des charges §5.7. Une recommandation par thème, avec sa raison.

---

^ Contributions
## Chacun peut expliquer le tout, et sa part en détail

::: cards
### Xavier · Socle
Projet, base, déploiement, service d'authentification, client auth, gardes de rôle.
+++
### Emma · Métier
[à compléter] Préférences, objectifs, défis, progression.
+++
### Kilian · Interfaces
[à compléter] Maquette, écrans, responsive, accessibilité.
+++
### Alexandre · Admin et pilotage
Administration des défis, recette, documents L1, L2, L6 à L8, suivi Jira.
:::

Note: Chacun dit en une phrase ce qu'il a écrit lui-même et comment il a utilisé l'IA (pour quoi, comment il a vérifié).

---

@dark
^ Merci
## Vos questions

Démo en ligne : [à compléter : URL de l'application]

Note: Enchaîner sur l'entretien de 30 minutes. Questions préparées : L8 §3, dont « pourquoi un cookie httpOnly », « pourquoi du mobile » (le sujet n'attend aucune application mobile native : prolongement de M3, pas un livrable) et « qu'est-ce qui est encore simulé ».

---

@alt
^ Secours
## Si la démo en ligne ne répond pas

::: cols
### Lancer en local
- `npm install`
- `cp .env.example .env.local`, renseigner Supabase
- `npm run db:seed`, puis `npm run dev`
- 503 : `npm run auth:503 -- on`, puis `off`
+++
### Comptes de démonstration
| Compte | Rôle |
|---|---|
| alex.martin@demo.healthaicoach.fr | USER |
| thomas.roy@demo.healthaicoach.fr | USER, compte désactivé |
| lea.bernard@demo.healthaicoach.fr | Admin fonctionnel |
:::

Note: Slide à montrer seulement en cas de panne. Mots de passe de démonstration dans L6 (données fictives HAC-DATA-001).
