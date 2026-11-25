-- DESTRUCTIF : supprime toutes les tables PULSE. Environnement de dev/recette uniquement.
-- Puis rejouer db/schema.sql et `npm run db:seed`.
drop table if exists app_settings, contents, metrics, participations, challenges,
  goals, preferences, sessions, users cascade;
