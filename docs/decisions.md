# Journal des décisions

| Date | Décision | Raison | Auteur |
|---|---|---|---|
| 2026-11-23 | Monorepo Node.js : `simulator/`, `pulse/backend/`, `pulse/frontend/` | Séparer clairement PULSE et le simulateur (ACC-QUAL-01) ; stack simple à reproduire | Équipe |
| 2026-11-25 | Vrai site : Vercel (hébergement) + Supabase (PostgreSQL) ; le service d'auth suit HAC-API-001 mais est un vrai service isolé, plus un simulateur local | Plus simple à déployer et à démontrer ; remplace le stockage JSON/SQLite | Xavier |
| | Ré-inscription après LEFT : nouvelle participation ou réactivation | Choix imposé par RG-CHAL, à documenter | |
| | Méthode de déclenchement du 503 | Interrupteur en base (`app_settings`) proposé, sans redéploiement | |
| | Réactivation d'un objectif SUSPENDED | Optionnelle (RG-GOAL-06) | |
