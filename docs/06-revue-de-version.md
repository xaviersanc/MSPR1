# L8 – Revue de version : plan du support et démo

> Responsable : M4 (voir `TODO.md`). Base du support de soutenance ; le jeu de diapositives (`docs/soutenance/`, 18 diapositives, produit le 27/11) est mis à jour à partir de ce plan ; dernière mise à jour : 04/12.
> Format : **20 min d'oral** (toute l'équipe parle) puis **30 min d'entretien**. Démo obligatoire : connexion via le simulateur **et** au moins une erreur (401 ou 503).

## 1. Plan de l'oral (20 min)

| # | Partie | Durée | Orateur | Contenu | Sources |
|---|---|---|---|---|---|
| 1 | Contexte et mission | 2 min | M4 | HealthAI Coach, programme PULSE (V1 → V3), ce qui existait avant nous, ce que la Squad livre | L1 §1-2 |
| 2 | Démarche et organisation | 2 min | M4 | Ambiguïtés et hypothèses clés, backlog opérationnel, itérations, règles Git et revues | L1, L2 |
| 3 | Architecture et intégration auth | 3 min | M1 | Code PULSE / code du simulateur, client auth unique, `AUTH_SERVICE_URL`, contrôle des réponses, mécanisme du 503 | L5 |
| 4 | Démonstration | 8 min | M3 (pilote), M2 et M4 commentent | Déroulé du §2 | L4 |
| 5 | Sécurité et confidentialité | 2 min | M1 | Droits côté serveur, aucune fuite (réponses, écrans, journaux), séparation données individuelles / admin | L5, L6 §6 |
| 6 | Recette | 1 min 30 | M4 | REC-01 à 13 et scénarios complémentaires : résultats des campagnes (27/11, 04/12 et 07/12), anomalies critiques corrigées, écarts restants, ce qui reste à rejouer | L6 |
| 7 | Bilan et recommandations V2 | 1 min 30 | M2 | Limites, dette technique, sujets V2 (architecture, persistance, API, frontend) | L7 |

Chacun cite en une phrase sa propre contribution pendant sa partie. Diapositive de secours : l'URL de l'appli, les comptes de démo et la commande de lancement local.

## 2. Déroulé de la démo (8 min)

Préparation la veille : base rejouée (seed), REC-01 à 13 passés, mécanisme du 503 testé, onglet privé, zoom navigateur à 125 %.

**État au 04/12 (à relire avant la répétition)** : F2 à F5 passent par les routes serveur de M2 (PR #24 et #40), branchées sur les écrans (PR #42) : toutes les données affichées viennent de Supabase, il n'y a plus de données simulées dans le navigateur. Les écritures (REC-06 à 08 et 13) et REC-04 ont été rejouées sur une base rejouée le 07/12 (campagne 4, conformes) ; la veille, rejouer le seed (`npm run db:reset-data -- --yes`) avant la répétition. La connexion garde le cookie de session `httpOnly` : ne jamais montrer le jeton dans les outils du navigateur comme s'il était lisible, c'est justement la protection.

| Temps | Compte | Action | Ce qu'on montre | REC |
|---|---|---|---|---|
| 0:00 | – | Écran de connexion, Alex avec un mauvais mot de passe | Message clair, aucun indice sur l'existence du compte | REC-02 |
| 0:40 | Alex | Connexion correcte | Tableau de bord personnel, mention de confidentialité | REC-01 |
| 1:10 | Alex | Préférences : moment MATIN → SOIR, enregistrer, recharger | Confirmation, valeur conservée | REC-06 |
| 2:00 | Alex | Objectifs : créer « Marcher 30 minutes », progression 10, suspendre | Validation de la cible, changement d'état | REC-07 |
| 3:10 | Alex | Défis : rejoindre chl-005 ; tenter chl-004 | Inscription confirmée ; refus d'un défi CLOSED | REC-08, 09 |
| 4:10 | Alex | Progression | Synthèse personnelle, états vides utiles, aucun classement | REC-10 |
| 4:50 | Alex | Saisir l'URL de l'admin | Accès refusé par le serveur | REC-12 |
| 5:20 | Léa | Connexion, espace admin, modifier chl-006, créer un défi | Contrôles de saisie, chl-004 en lecture seule | REC-11, 13 |
| 6:40 | – | Activer le 503 (mécanisme du README), tenter une connexion, puis le désactiver | Message « service indisponible », distinct du 401 | REC-04 |
| 7:30 | – | Montrer `AUTH_SERVICE_URL` dans la configuration | Remplacer le simulateur = changer cette URL | ACC-AUTH-11 |

**Plan B** : si le déploiement Vercel ne répond pas, la démo se fait en local (`npm run dev`, procédure du README, testée la veille). Une capture vidéo de la démo complète est enregistrée à l'itération 4.

## 3. Questions de l'entretien à préparer

Réponses à valider en équipe ; tout le monde doit savoir répondre à toutes (HAC-TECH-001 §8).

| Question | Éléments de réponse |
|---|---|
| Qu'existait-il avant vous ? | Plateforme web et mobile, socle Java/Spring, PostgreSQL historique, service central d'authentification. Nous n'y touchons pas. |
| Qu'avez-vous réellement développé ? | PULSE V1 (écrans, composants métier F2 à F6), le simulateur d'authentification, son intégration, la recette. |
| Pourquoi ne pas redéfinir le service d'authentification ? | Il existe et son contrat est imposé (HAC-API-001) : on l'intègre, on ne le réécrit pas. |
| Pourquoi un simulateur ? | Aucun accès au service réel (isolement, sécurité) : le simulateur reproduit le contrat pour développer et recetter. |
| Comment PULSE consomme-t-il le simulateur ? | Uniquement en HTTP/JSON, via un client unique, URL dans `AUTH_SERVICE_URL`, réponses contrôlées avant usage, erreurs 400/401/403/503 traitées, réponse invalide traitée comme une indisponibilité. |
| Que changerait le passage au vrai service ? | La valeur de `AUTH_SERVICE_URL`, rien d'autre : PULSE ne lit jamais les données internes du simulateur. |
| Comment empêchez-vous un USER d'accéder à l'admin ? | Contrôle du rôle côté serveur sur chaque route admin, à partir de l'identité validée par `/me` ; masquer le lien n'est qu'un confort. Démontré par REC-12. |
| Comment protégez-vous les données individuelles ? | Chaque requête filtre sur l'utilisateur du jeton, jamais sur un identifiant envoyé par le client ; l'admin ne voit que des défis (RG-ADM-06) ; aucun classement nominatif. |
| Pourquoi le statut des défis n'est-il pas calculé depuis les dates ? | Les données de référence ont des dates passées : le recalcul fermerait tous les défis. Le statut stocké fait foi (L1 A3). |
| Quelles limites pour V2 ? | Voir L7 : persistance cible, API documentée OpenAPI, découpage en services, tests plus larges, renouvellement de jeton. |
| Pourquoi un cookie `httpOnly` plutôt que `sessionStorage` ? | Le jeton n'est plus lisible par le JavaScript de la page (vol par XSS) ni renvoyé dans le corps de la réponse ; `SameSite=Lax` et `Secure` en production. Les pages admin rendues côté serveur peuvent aussi le lire, ce qui a corrigé KAN-7 (ANO-01). Limite : pas de route de déconnexion côté service, le jeton reste valide jusqu'à son expiration (3600 s). |
| Pourquoi React Native pour l'espace utilisateur ? | **Parce que HealthAI Coach est une plateforme web et mobile.** PULSE est un module de cette plateforme : écrire l'espace utilisateur en React Native (Expo) donne une seule base de code qui sert le web aujourd'hui et pourra rejoindre l'application mobile existante en V2, sans réécrire les écrans. **Pour la V1, le livrable reste l'application web responsive demandée** : l'app est exportée en web et servie par Next sur la même origine que l'API, donc cookie httpOnly sans CORS, mêmes routes, droits contrôlés par le serveur. React Native Web produit du HTML accessible (rôles, `aria-*`) : 0 violation axe à 375 et 1280 px. Contreparties assumées : une étape de construction du front (environ 1 minute, documentée dans `installation.md`) et un bundle plus lourd qu'une page Next simple. Pas de publication sur les stores : hors périmètre V1 (« aucune application mobile native n'est attendue »). |
| Qu'est-ce qui est encore simulé ? | Plus aucune fonction : F1 à F6 passent par des routes serveur sur Supabase (faux backend du navigateur supprimé le 04/12, PR #42). Ce qui reste simulé l'est **par construction du sujet** : le **service d'authentification** est notre simulateur du contrat HAC-API-001 (le remplacer par le vrai ne change que `AUTH_SERVICE_URL`), les **données** sont le jeu synthétique HAC-DATA-001, et les **métriques de progression** sont chargées par le seed (aucune collecte réelle en V1). Le 503 est provoqué par un interrupteur en base. |
| Comment avez-vous utilisé l'IA ? | Réponse honnête et individuelle : pour quoi, comment le résultat a été vérifié, ce que chacun sait expliquer sans elle. |
