# Règles de travail de l'équipe

## Branches

- `main` : toujours démontrable. Pas de commit direct, merge par Pull Request uniquement.
- `develop` : intégration (à créer au premier commit de code).
- Branches de travail : `feature/<zone>-<sujet>`, `fix/<sujet>`, `docs/<sujet>`.
  Exemples : `feature/auth-login`, `feature/goals-crud`, `feature/ui-challenges`.

## Commits

Format : `type(zone): message court à l'impératif`.

- Types : `feat`, `fix`, `docs`, `test`, `refactor`, `chore`.
- Zones : `auth`, `backend`, `frontend`, `db`, `docs`.
- Exemple : `feat(auth): ajouter le code 403 pour un compte DISABLED`.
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
cp .env.example .env.local   # renseigner Supabase (docs/deploiement.md)
npm install
npm run db:seed              # une fois, après avoir appliqué db/schema.sql
npm run dev                  # http://localhost:3000, santé : /api/health
```
 Déploiement : Vercel (`main`), base : Supabase.

Prérequis : Node.js 22.13 ou plus (ou 24.3 ou plus) (minimum d'Expo SDK 58).

## Décisions

Toute décision importante est ajoutée à `docs/decisions.md` (date, décision, raison, auteur).
