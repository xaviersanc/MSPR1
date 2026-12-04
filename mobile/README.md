# PULSE – application React Native (Expo)

Espace **utilisateur** de PULSE V1 (M3) en React Native : connexion (F1), préférences (F2),
objectifs (F3), défis (F4) et progression (F5). Une seule base de code pour **le web**
(Expo Router + React Native Web) et, en bonus, **Android et iOS**.

**C'est le seul front de l'espace utilisateur.** `npm run build` à la racine l'exporte en web
dans `public/` (`scripts/build-front.mjs`) et Next le sert sur `/`, `/connexion` et
`/espace/*`, sur la même origine que l'API : le cookie de session marche sans CORS, en local
comme sur Vercel. `npm run dev` à la racine le construit au premier lancement ; après une
modification de `mobile/`, relancer `npm run build:front` (ou travailler avec
`npm run web` ci-dessous, rechargement à chaud sur le port 8081).

Le serveur reste l'application Next.js à la racine du dépôt : l'app appelle ses routes `/api`
par HTTP (session, puis routes métier F2 à F5). L'administration des défis (F6, M4) reste sur
le web (`/admin`) : un compte FUNCTIONAL_ADMIN qui se connecte dans l'app est orienté vers elle.

## Ce qu'il faut dire au jury

- Le livrable est une **application web responsive** (exigence du sujet). Cette app React Native
  est **exportée en web et servie par Next** : c'est elle que le jury voit sur `/connexion` et `/espace`.
- Ce n'est **pas** une application mobile native livrée. Le lancement sur téléphone (Expo Go)
  est un bonus, non demandé, qui réutilise les mêmes routes et la même sécurité.
- Les règles et les droits restent **côté serveur** (routes de M2, `withAuth`) : l'app n'affiche
  que ce que le serveur renvoie et ne connaît jamais le jeton (cookie httpOnly).

## Prérequis

- Node.js ≥ 20 (testé avec Node 24) et npm.
- Le serveur PULSE lancé (racine du dépôt : `npm run dev`, voir `docs/deploiement.md`).
- Pour un téléphone : l'application **Expo Go** (Android / iOS), téléphone et PC sur le même réseau.

## Installation et lancement

```bash
cd mobile
npm install
cp .env.example .env.local      # puis adapter EXPO_PUBLIC_API_URL si besoin
npm run web                     # navigateur : http://localhost:8081
npm start                       # QR code à scanner avec Expo Go (Android / iOS)
```

| Variable | Rôle | Valeur locale |
| --- | --- | --- |
| `EXPO_PUBLIC_API_URL` | URL du serveur PULSE (Next.js) | `http://localhost:3000` ; téléphone : `http://<IP du PC>:3000` ; émulateur Android : `http://10.0.2.2:3000` |

Les variables `EXPO_PUBLIC_*` sont incluses dans l'app : **jamais de secret**.

Côté serveur, l'app web Expo (autre origine que Next) doit être autorisée en CORS :
`PULSE_APP_ORIGINS=https://url-de-l-app-expo` (en développement, `http://localhost:8081` est
autorisé d'office, voir `middleware.js`).

## Tests

```bash
npm test             # logique de l'app (node:test) : client API, faux backend, session, tableau de bord
npx expo-doctor      # cohérence des dépendances Expo
npm run export:web   # vérifie que l'app se construit pour le web (dossier dist/)
```

Ces tests sont aussi lancés par `npm test` à la racine du dépôt.

## Session

- `POST /api/session` pose un **cookie httpOnly** (`pulse_session`) : l'app ne voit ni ne stocke
  jamais le jeton. Le navigateur (web) ou le système (Android / iOS) renvoie le cookie à chaque
  appel (`credentials: 'include'`).
- `GET /api/session` redonne l'identité (le rôle vient toujours du serveur).
- `DELETE /api/session` efface le cookie (déconnexion).
- Fin de session imposée par le serveur : 401 → « Session expirée » ; 403
  `AUTH_ACCOUNT_DISABLED` (compte désactivé en cours de session) → « Compte désactivé » ;
  503 → « Service momentanément indisponible » avec « Réessayer ».

## Organisation

```
src/
├─ app/                  Écrans (Expo Router : un fichier = une route)
│  ├─ _layout.js         Session + navigation ; écran d'erreur générique
│  ├─ index.js           Aiguillage selon la session
│  ├─ connexion.js       P1 : messages distincts 401 / 403 / 503
│  ├─ administration.js  Arrivée d'un FUNCTIONAL_ADMIN (renvoi vers /admin web)
│  ├─ +not-found.js      Page 404
│  └─ espace/            Onglets de l'espace USER : accueil, objectifs, défis, progression, préférences
├─ api/
│  ├─ client.js          SEUL point d'appel réseau (fetch, codes d'erreur, cookie)
│  ├─ errors.js          Erreur typée (statut HTTP + code, jamais le message du serveur)
│  └─ routes.js          Routes utilisées : session (M1), F2 à F5 (M2, PR #24 et #40)
├─ components/           Composants visuels accessibles (boutons, champs, alertes, badges…)
├─ lib/                  Libellés français, formats, validation, tableau de bord
├─ session/              Contexte de session, chargement des données, règles de fin de session
└─ theme.js              Charte graphique (reprise de la maquette validée)
```

## Données

Toutes les données viennent du serveur (routes de M2 sur Supabase) : préférences (F2), objectifs (F3),
défis (F4) et progression (F5). L'app ne garde aucune donnée métier en local. Le faux backend
temporaire (`demoBackend`) a été supprimé le 04/12 une fois les routes de M2 livrées (#40).
