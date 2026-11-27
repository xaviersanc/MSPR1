-- PULSE V1 - schéma PostgreSQL pour Supabase
-- À exécuter dans Supabase > SQL Editor (rôle postgres). Idempotent : peut être rejoué sans perte
-- (CREATE ... IF NOT EXISTS, INSERT ... ON CONFLICT DO NOTHING).
-- Pour repartir de zéro (dev uniquement) : db/reset.sql, puis ce fichier, puis `npm run db:seed`.
-- Contrôle après exécution : db/verify.sql.
--
-- Tout vit dans le schéma `public` d'UNE SEULE base. Le schéma `auth` de Supabase (auth.users) n'est
-- PAS utilisé : l'authentification est celle de PULSE (HAC-API-001), tables `users` et `sessions`.
--
-- Organisation logique :
--   1. Référentiels        category, unit, role, account_status
--   2. Identité et accès   users, sessions                          (aucune donnée métier)
--   3. Données métier      preferences, goals, participations,
--                          progress_metrics                          (liées à user_id uniquement)
--   4. Données partagées   challenges, contents                      (créés par un admin)
--   5. Technique           app_settings                              (interrupteur du 503)
--
-- Les identifiants gardent le format HAC-DATA-001 (usr-10027, goal-001...) en texte.
-- Le STATUT d'un défi est stocké, jamais calculé depuis les dates (elles sont passées).
-- Les droits (rôle, propriété des données) sont contrôlés dans le code serveur, pas ici.

-- ================================================================ 1. référentiels
create table if not exists category (
  code  varchar(20) primary key,
  label varchar(30) not null
);

create table if not exists unit (
  code varchar(20) primary key
);

create table if not exists role (
  code varchar(20) primary key
);

create table if not exists account_status (
  code varchar(10) primary key
);

insert into category (code, label) values
  ('ACTIVITE',    'Activité'),
  ('SOMMEIL',     'Sommeil'),
  ('HYDRATATION', 'Hydratation'),
  ('STRESS',      'Stress'),
  ('NUTRITION',   'Nutrition')
on conflict (code) do nothing;

insert into unit (code) values
  ('pas/jour'), ('min/jour'), ('min/semaine'), ('h/nuit'), ('L/jour'),
  ('séances/jour'), ('séances/semaine'), ('jours/semaine'), ('portions/jour')
on conflict (code) do nothing;

insert into role (code) values ('USER'), ('FUNCTIONAL_ADMIN')
on conflict (code) do nothing;

insert into account_status (code) values ('ACTIVE'), ('DISABLED')
on conflict (code) do nothing;

-- ========================================================= 2. identité et accès
create table if not exists users (
  user_id        varchar(20)  primary key,
  email          varchar(150) not null unique,
  password_hash  varchar(255) not null,                  -- bcrypt, jamais en clair
  display_name   varchar(100) not null,
  role           varchar(20)  not null references role(code),
  account_status varchar(10)  not null references account_status(code),
  created_at     timestamptz  not null default now()
);

-- Jeton opaque : seul son hachage (SHA-256) est stocké.
create table if not exists sessions (
  session_id uuid primary key default gen_random_uuid(),
  token_hash text        not null unique,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  user_id    varchar(20) not null references users(user_id) on delete cascade
);
create index if not exists sessions_user_idx    on sessions(user_id);
create index if not exists sessions_expires_idx on sessions(expires_at);

-- ============================================================ 3. données métier
-- Un seul jeu de préférences par utilisateur (unique sur user_id).
create table if not exists preferences (
  preference_id       varchar(20) primary key default ('pref-' || substr(gen_random_uuid()::text, 1, 8)),
  frequence_rappel    varchar(15) not null check (frequence_rappel in ('QUOTIDIEN', 'HEBDOMADAIRE', 'AUCUN')),
  moment_prefere      varchar(10) not null check (moment_prefere in ('MATIN', 'MIDI', 'SOIR')),
  notifications       boolean     not null,
  participation_defis boolean     not null,
  theme_prioritaire   varchar(20) not null references category(code),
  user_id             varchar(20) not null unique references users(user_id) on delete cascade
);

create table if not exists goals (
  goal_id       varchar(20)   primary key default ('goal-' || substr(gen_random_uuid()::text, 1, 8)),
  label         varchar(200)  not null check (length(btrim(label)) > 0),
  target_value  decimal(10,2) not null check (target_value > 0),                  -- RG : cible > 0
  current_value decimal(10,2) not null default 0 check (current_value >= 0),      -- jamais négative
  status        varchar(10)   not null default 'ACTIVE' check (status in ('ACTIVE', 'SUSPENDED', 'CLOSED')),
  start_date    date,
  end_date      date,
  created_at    timestamptz   not null default now(),                             -- tri des listes
  unit          varchar(20)   not null references unit(code),
  category      varchar(20)   not null references category(code),
  user_id       varchar(20)   not null references users(user_id) on delete cascade,
  check (end_date is null or start_date is null or end_date >= start_date)
);
create index if not exists goals_user_idx on goals(user_id);

create table if not exists progress_metrics (
  metric_id    varchar(20)   primary key default ('met-' || substr(gen_random_uuid()::text, 1, 8)),
  period_start date          not null,
  period_end   date          not null,
  metric_type  varchar(25)   not null check (metric_type in (
    'WEEKLY_ACTIVE_DAYS', 'STREAK_DAYS', 'WELLBEING_CHECKINS',
    'CHALLENGES_ACTIVE', 'GOALS_CLOSED', 'HYDRATION_DAYS')),
  label        varchar(150)  not null,
  value        decimal(10,2) not null,
  unit         varchar(20)   not null,       -- texte libre : jours, check-ins, défis... (hors table unit)
  user_id      varchar(20)   not null references users(user_id) on delete cascade,
  check (period_end >= period_start)
);
create index if not exists progress_metrics_user_idx on progress_metrics(user_id);

-- ========================================================== 4. données partagées
create table if not exists challenges (
  challenge_id varchar(20)   primary key default ('chl-' || substr(gen_random_uuid()::text, 1, 8)),
  title        varchar(150)  not null check (length(btrim(title)) > 0),
  description  text          not null check (length(btrim(description)) > 0),
  start_date   date          not null,
  end_date     date          not null,
  target_value decimal(10,2) not null check (target_value > 0),
  status       varchar(10)   not null check (status in ('OPEN', 'UPCOMING', 'CLOSED')),
  created_at   timestamptz   not null default now(),
  created_by   varchar(20)   not null references users(user_id),
  unit         varchar(20)   not null references unit(code),
  category     varchar(20)   not null references category(code),
  check (end_date >= start_date)
);

-- Une nouvelle inscription après LEFT crée une NOUVELLE ligne (historique conservé).
create table if not exists participations (
  participation_id varchar(20)   primary key default ('part-' || substr(gen_random_uuid()::text, 1, 8)),
  joined_at        date          not null default current_date,
  progress_value   decimal(10,2) not null default 0 check (progress_value >= 0),
  status           varchar(10)   not null default 'ACTIVE' check (status in ('ACTIVE', 'LEFT', 'COMPLETED')),
  created_at       timestamptz   not null default now(),         -- départage deux inscriptions du même jour
  user_id          varchar(20)   not null references users(user_id) on delete cascade,
  challenge_id     varchar(20)   not null references challenges(challenge_id) on delete cascade
);
create index if not exists participations_user_idx      on participations(user_id);
create index if not exists participations_challenge_idx on participations(challenge_id);
-- RG : une seule participation ACTIVE par (utilisateur, défi), garantie en base.
create unique index if not exists participations_one_active_per_user_challenge
  on participations(user_id, challenge_id) where status = 'ACTIVE';

-- Contenus (SHOULD). `body` est facultatif : HAC-DATA-001 n'a pas de corps d'article.
create table if not exists contents (
  content_id   varchar(20)  primary key default ('cnt-' || substr(gen_random_uuid()::text, 1, 8)),
  title        varchar(200) not null check (length(btrim(title)) > 0),
  type         varchar(10)  not null check (type in ('ARTICLE', 'FICHE', 'CONSEIL')),
  status       varchar(10)  not null default 'DRAFT' check (status in ('DRAFT', 'PUBLISHED')),
  body         text,
  published_at date,
  updated_at   date,
  author_id    varchar(20)  not null references users(user_id),
  category     varchar(20)  not null references category(code),
  check (status = 'DRAFT' or published_at is not null)           -- un DRAFT n'est pas publié
);

-- ================================================================== 5. technique
-- Interrupteur du 503 (REC-04) : `npm run auth:503 -- on|off`, ou modifier la valeur dans le
-- Table Editor Supabase, sans redéployer. Voir docs/deploiement.md.
create table if not exists app_settings (
  key        text primary key,
  value      text        not null,
  updated_at timestamptz not null default now()
);
insert into app_settings (key, value)
values ('auth_service_unavailable', 'false')
on conflict (key) do nothing;

-- ========================================================== sécurité Supabase (RLS)
-- Supabase expose le schéma `public` via l'API REST (PostgREST) avec les rôles anon et
-- authenticated. RLS activé partout et AUCUNE policy : ces rôles n'ont aucun accès.
-- Seule la clé secrète (rôle service_role, serveur Next.js uniquement, jamais exposée au
-- navigateur) contourne le RLS.
alter table category         enable row level security;
alter table unit             enable row level security;
alter table role             enable row level security;
alter table account_status   enable row level security;
alter table users            enable row level security;
alter table sessions         enable row level security;
alter table preferences      enable row level security;
alter table goals            enable row level security;
alter table progress_metrics enable row level security;
alter table challenges       enable row level security;
alter table participations   enable row level security;
alter table contents         enable row level security;
alter table app_settings     enable row level security;

revoke all on all tables in schema public from anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;

-- Les projets Supabase récents n'accordent plus automatiquement de privilèges sur les
-- nouvelles tables : service_role en a besoin, anon/authenticated restent sans aucun droit.
grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
alter default privileges in schema public grant all on tables to service_role;
