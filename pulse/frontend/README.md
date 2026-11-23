# PULSE frontend

Application web **responsive et accessible**, fidèle aux écrans de HAC-UX-001.

## À faire (responsable : membre 3)

- [ ] Initialiser le framework (proposé : Vite + React) et remplacer le script `dev` du `package.json`
- [ ] Écrans : connexion, préférences, objectifs, défis, progression, espace admin
- [ ] États vides, confirmations, erreurs (401, 403, 503 distincts), formulaires validés
- [ ] Accessibilité : contrastes, labels, navigation clavier
- [ ] Garde de routes par rôle (en complément du contrôle backend, pas à sa place)

## Structure prévue

```
src/
  pages/        un dossier par écran
  components/
  services/     api.js (seul module qui appelle le backend)
  auth/         contexte utilisateur et rôle
```

Config via `VITE_API_URL` (voir `.env.example`).
