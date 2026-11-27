-- Contrôle après db/schema.sql + `npm run db:seed` (Supabase > SQL Editor). Lecture seule.

-- 1. Volumes attendus (HAC-DATA-001) : 5, 9, 2, 2 référentiels ; 6, 5, 10, 6, 10, 8, 6 données.
select 'category' as t, count(*) from category union all
select 'unit', count(*) from unit union all
select 'role', count(*) from role union all
select 'account_status', count(*) from account_status union all
select 'users', count(*) from users union all
select 'preferences', count(*) from preferences union all
select 'goals', count(*) from goals union all
select 'challenges', count(*) from challenges union all
select 'participations', count(*) from participations union all
select 'progress_metrics', count(*) from progress_metrics union all
select 'contents', count(*) from contents;

-- 2. RLS : toutes les tables doivent afficher rls_enabled = true.
select c.relname as table_name, c.relrowsecurity as rls_enabled
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r'
order by c.relname;

-- 3. Aucune policy ni aucun droit pour anon/authenticated : les deux requêtes doivent être vides.
select tablename, policyname from pg_policies where schemaname = 'public';
select table_name, grantee, privilege_type from information_schema.role_table_grants
where table_schema = 'public' and grantee in ('anon', 'authenticated');

-- 4. Pièges des données : statuts de défis stockés (chl-004 = CLOSED), Alex a part-001 ACTIVE.
select challenge_id, status from challenges order by challenge_id;
select participation_id, challenge_id, status from participations
where user_id = 'usr-10027' order by participation_id;
