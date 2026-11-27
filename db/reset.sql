-- DESTRUCTIF : supprime toutes les tables PULSE (y compris celles de l'ancien schéma :
-- `metrics`). Environnement de dev/recette uniquement.
-- Puis rejouer db/schema.sql et `npm run db:seed`.
-- Ne touche pas aux schémas gérés par Supabase (auth, storage...).
drop table if exists
  app_settings, contents, participations, challenges, progress_metrics, metrics,
  goals, preferences, sessions, users,
  account_status, role, unit, category
cascade;
