# Règles de travail de l'équipe

## Branches

- `main` : toujours démontrable. Pas de commit direct, merge par Pull Request uniquement.
- `develop` : intégration (à créer au premier commit de code).
- Branches de travail : `feature/<zone>-<sujet>`, `fix/<sujet>`, `docs/<sujet>`.
  Exemples : `feature/sim-login`, `feature/goals-crud`, `feature/ui-challenges`.

## Commits

Format : `type(zone): message court à l'impératif`.

- Types : `feat`, `fix`, `docs`, `test`, `refactor`, `chore`.
- Zones : `sim`, `backend`, `frontend`, `docs`.
- Exemple : `feat(sim): ajouter le code 403 pour un compte DISABLED`.
- Petits commits fréquents, un sujet par commit, chacun signé de son auteur réel (l'historique prouve la contribution de chacun).

## Pull Requests et revues

- Au moins **1 relecteur** différent de l'auteur avant merge (preuve de revue de code).
- Utiliser le modèle `.github/pull_request_template.md`.
- Lier la PR à un ticket du tableau de suivi (ex : US-GOAL-02).

## Sécurité (checklist avant chaque PR)

- [ ] Aucun secret ni mot de passe réel versionné (seuls les mots de passe de démo de HAC-DATA-001)
- [ ] Aucun mot de passe renvoyé par une réponse d'API ou affiché dans un log
- [ ] Contrôle de rôle et de propriété côté backend
- [ ] Entrées validées, messages d'erreur sans trace technique

## Environnement

```bash
cp .env.example .env
npm install
npm run sim        # terminal 1
npm run backend    # terminal 2
npm run frontend   # terminal 3
```

Prérequis : Node.js 20 ou plus.

## Décisions

Toute décision importante est ajoutée à `docs/decisions.md` (date, décision, raison, auteur).
