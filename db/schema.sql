-- PULSE V1 - schéma PostgreSQL (Supabase)
-- À exécuter dans Supabase > SQL Editor. Idempotent : peut être rejoué sans perte
-- (CREATE ... IF NOT EXISTS). Pour repartir de zéro : db/reset.sql puis ce fichier.
--
-- Les identifiants gardent le format de HAC-DATA-001 (usr-10027, goal-001...) en texte.
-- Les dates de défis sont informatives : le STATUT est stocké, jamais calculé depuis les dates.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- utilisateurs
create table if not exists users (
  id             text primary key,
  email          text not null unique,
  display_name   text not null,
  password_hash  text not null,                       -- bcrypt, jamais en clair
  role           text not null check (role in ('USER', 'FUNCTIONAL_ADMIN')),
  account_status text not null check (account_status in ('ACTIVE', 'DISABLED')),
  created_at     timestamptz not null default now()
);

-- Jeton opaque : seul son hachage (SHA-256) est stocké.
create table if not exists sessions (
  id         uuid primary key default gen_random_uuid(),
  user_id    text not null references users(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists sessions_user_idx on sessions(user_id);
create index if not exists sessions_expires_idx on sessions(expires_at);

-- ----------------------------------------------------------------- préférences
create table if not exists preferences (
  id                    text primary key default ('pref-' || substr(gen_random_uuid()::text, 1, 8)),
  user_id               text not null unique references users(id) on delete cascade,
  theme_prioritaire     text not null check (theme_prioritaire in ('ACTIVITE','SOMMEIL','HYDRATATION','STRESS','NUTRITION')),
  notifications         boolean not null,
  frequence_rappel      text not null check (frequence_rappel in ('QUOTIDIEN','HEBDOMADAIRE','AUCUN')),
  moment_prefere        text not null check (moment_prefere in ('MATIN','MIDI','SOIR')),
  participation_defis   boolean not null
);

-- -------------------------------------------------------------------- objectifs
create table if not exists goals (
  id            text primary key default ('goal-' || substr(gen_random_uuid()::text, 1, 8)),
  user_id       text not null references users(id) on delete cascade,
  category      text not null check (category in ('ACTIVITE','SOMMEIL','HYDRATATION','STRESS','NUTRITION')),
  label         text not null check (length(btrim(label)) > 0),
  target_value  numeric not null check (target_value > 0),      -- RG : cible > 0
  current_value numeric not null default 0 check (current_value >= 0), -- jamais négative
  unit          text not null check (length(btrim(unit)) > 0),
  status        text not null default 'ACTIVE' check (status in ('ACTIVE','SUSPENDED','CLOSED')),
  start_date    date,
  end_date      date
);
create index if not exists goals_user_idx on goals(user_id);

-- ----------------------------------------------------------------------- défis
create table if not exists challenges (
  id           text primary key default ('chl-' || substr(gen_random_uuid()::text, 1, 8)),
  title        text not null check (length(btrim(title)) > 0),
  category     text not null check (category in ('ACTIVITE','SOMMEIL','HYDRATATION','STRESS','NUTRITION')),
  description  text not null check (length(btrim(description)) > 0),
  start_date   date not null,
  end_date     date not null,
  target_value numeric not null check (target_value > 0),
  unit         text not null check (length(btrim(unit)) > 0),
  status       text not null check (status in ('OPEN','UPCOMING','CLOSED')),
  created_by   text not null references users(id),
  check (end_date >= start_date)
);

create table if not exists participations (
  id             text primary key default ('part-' || substr(gen_random_uuid()::text, 1, 8)),
  challenge_id   text not null references challenges(id) on delete cascade,
  user_id        text not null references users(id) on delete cascade,
  joined_at      date not null default current_date,
  progress_value numeric not null default 0 check (progress_value >= 0),
  status         text not null default 'ACTIVE' check (status in ('ACTIVE','LEFT','COMPLETED'))
);
create index if not exists participations_user_idx on participations(user_id);
create index if not exists participations_challenge_idx on participations(challenge_id);
-- RG : une seule participation ACTIVE par (utilisateur, défi), garantie en base.
create unique index if not exists participations_one_active_per_user_challenge
  on participations(user_id, challenge_id) where status = 'ACTIVE';

-- ------------------------------------------------------------------- progression
create table if not exists metrics (
  id           text primary key default ('met-' || substr(gen_random_uuid()::text, 1, 8)),
  user_id      text not null references users(id) on delete cascade,
  period_start date not null,
  period_end   date not null,
  metric_type  text not null,
  label        text not null,
  value        numeric not null,
  unit         text not null
);
create index if not exists metrics_user_idx on metrics(user_id);

-- --------------------------------------------------------------------- contenus
create table if not exists contents (
  id           text primary key default ('cnt-' || substr(gen_random_uuid()::text, 1, 8)),
  title        text not null check (length(btrim(title)) > 0),
  type         text not null check (type in ('ARTICLE','FICHE','CONSEIL')),
  category     text not null check (category in ('ACTIVITE','SOMMEIL','HYDRATATION','STRESS','NUTRITION')),
  status       text not null default 'DRAFT' check (status in ('DRAFT','PUBLISHED')),
  published_at date,
  updated_at   date,
  author_id    text not null references users(id),
  check (status = 'DRAFT' or published_at is not null)   -- un DRAFT n'est pas publié
);

-- -------------------------------------------------------------------- paramètres
-- Interrupteur du 503 (REC-04) : passer auth_service_unavailable à 'true' dans le
-- Table Editor Supabase, sans redéployer. Voir docs/deploiement.md.
create table if not exists app_settings (
  key        text primary key,
  value      text not null,
  updated_at timestamptz not null default now()
);
insert into app_settings (key, value)
values ('auth_service_unavailable', 'false')
on conflict (key) do nothing;

-- ------------------------------------------------------------------ sécurité RLS
-- RLS activé partout et AUCUNE policy : les rôles anon et authenticated n'ont aucun accès
-- via l'API REST publique de Supabase. Seule la clé service_role (serveur Next.js,
-- jamais exposée au navigateur) contourne le RLS. Les droits applicatifs
-- (rôle, propriété des données) sont contrôlés dans le code serveur.
alter table users          enable row level security;
alter table sessions       enable row level security;
alter table preferences    enable row level security;
alter table goals          enable row level security;
alter table challenges     enable row level security;
alter table participations enable row level security;
alter table metrics        enable row level security;
alter table contents       enable row level security;
alter table app_settings   enable row level security;

revoke all on all tables in schema public from anon, authenticated;

-- Droits explicites pour le serveur : les projets Supabase récents n'accordent plus
-- automatiquement de privilèges sur les nouvelles tables. service_role (clé secrète,
-- serveur uniquement) en a besoin ; anon/authenticated restent sans aucun droit.
grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
alter default privileges in schema public grant all on tables to service_role;
