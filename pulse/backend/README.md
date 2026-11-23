# PULSE backend

API métier de PULSE V1. Les droits sont contrôlés ici, pas seulement dans l'interface (ACC-SEC-04).

## Structure prévue

```
src/
  server.js
  config/           lecture des variables d'environnement (AUTH_SERVICE_URL, ...)
  auth/             SEUL point d'appel au simulateur (ACC-QUAL-02)
                      authClient.js, middleware requireAuth / requireRole
  modules/
    preferences/    F2
    goals/          F3
    challenges/     F4 + F6 (admin)
    progress/       F5
    contents/       F6 SHOULD
  storage/          stockage simple de V1 (fichiers JSON ou SQLite)
  data/             jeux de départ issus de HAC-DATA-001 (*.example.json)
test/
```

## Règles

- Toujours dériver l'identité de l'utilisateur du jeton validé, jamais d'un id fourni par le client.
- Valider toutes les entrées. Messages d'erreur sans détail technique.
- Contrôle des réponses du simulateur avant usage.

## Lancement

```bash
npm run backend   # depuis la racine, port BACKEND_PORT (3000 par défaut)
```
