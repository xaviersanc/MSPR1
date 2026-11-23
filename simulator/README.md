# Simulateur d'authentification

Implémente le contrat **HAC-API-001** (`POST /api/v1/auth/login`, `GET /api/v1/auth/me`) avec les comptes de **HAC-DATA-001** (onglet 01_Utilisateurs).

Code strictement séparé de PULSE (ACC-QUAL-01). PULSE ne doit l'appeler que par HTTP.

## À faire (responsable : membre 1)

- [ ] Endpoints login et me, structures JSON conformes
- [ ] Codes 200, 400, 401, 403, 503
- [ ] Jeton de démo opaque valable pour `/me`
- [ ] Ne jamais renvoyer le mot de passe
- [ ] Mécanisme 503 documenté ici (variable `SIM_FORCE_UNAVAILABLE` prévue dans `.env.example`)
- [ ] Tests node:test sur les 5 codes

## Structure prévue

```
src/
  server.js        point d'entrée
  routes/          auth.routes.js
  data/            users.js (comptes de démo issus de HAC-DATA-001)
test/
```

## Lancement

```bash
npm run sim      # depuis la racine, port SIM_PORT (4000 par défaut)
```
