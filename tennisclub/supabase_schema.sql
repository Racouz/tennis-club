-- ============================================================
-- TENNIS CLUB — Script SQL Supabase
-- Copiez-collez ce script dans :
-- Supabase → SQL Editor → New Query → Run
-- ============================================================

-- 1. TABLE JOUEURS
create table if not exists players (
  id    uuid primary key default gen_random_uuid(),
  name  text not null,
  phone text not null,
  level text not null default 'Intermédiaire',
  code  text not null,
  created_at timestamptz default now()
);

-- 2. TABLE SONDAGES
create table if not exists polls (
  id         uuid primary key default gen_random_uuid(),
  title      text not null,
  date       timestamptz not null,
  notes      text,
  creator_id uuid references players(id) on delete set null,
  status     text not null default 'open',
  created_at timestamptz default now()
);

-- 3. TABLE RÉPONSES AUX SONDAGES
create table if not exists poll_responses (
  id        uuid primary key default gen_random_uuid(),
  poll_id   uuid references polls(id) on delete cascade,
  player_id uuid references players(id) on delete cascade,
  status    text not null default 'pending', -- pending | yes | no | waitlist
  updated_at timestamptz default now(),
  unique(poll_id, player_id)
);

-- 4. TABLE HISTORIQUE DES MATCHS
create table if not exists history (
  id         uuid primary key default gen_random_uuid(),
  title      text not null,
  date       timestamptz not null,
  creator_id uuid references players(id) on delete set null,
  closed_at  timestamptz default now()
);

-- 5. TABLE JOUEURS PAR MATCH (historique)
create table if not exists history_players (
  history_id uuid references history(id) on delete cascade,
  player_id  uuid references players(id) on delete cascade,
  primary key (history_id, player_id)
);

-- ============================================================
-- SÉCURITÉ : activer l'accès public (Row Level Security)
-- ============================================================
alter table players         enable row level security;
alter table polls           enable row level security;
alter table poll_responses  enable row level security;
alter table history         enable row level security;
alter table history_players enable row level security;

-- Permettre lecture/écriture à tous (l'auth est gérée dans l'app)
create policy "public read players"         on players         for select using (true);
create policy "public insert players"       on players         for insert with check (true);
create policy "public update players"       on players         for update using (true);
create policy "public delete players"       on players         for delete using (true);

create policy "public read polls"           on polls           for select using (true);
create policy "public insert polls"         on polls           for insert with check (true);
create policy "public update polls"         on polls           for update using (true);
create policy "public delete polls"         on polls           for delete using (true);

create policy "public read responses"       on poll_responses  for select using (true);
create policy "public insert responses"     on poll_responses  for insert with check (true);
create policy "public update responses"     on poll_responses  for update using (true);
create policy "public delete responses"     on poll_responses  for delete using (true);

create policy "public read history"         on history         for select using (true);
create policy "public insert history"       on history         for insert with check (true);

create policy "public read history_players" on history_players for select using (true);
create policy "public insert history_players" on history_players for insert with check (true);

-- ============================================================
-- DONNÉES DE DÉMO (optionnel — supprimez si vous voulez partir de zéro)
-- ============================================================
insert into players (name, phone, level, code) values
  ('Sophie Martin',  '06 12 34 56 78', 'Intermédiaire', 'SM5678'),
  ('Lucas Bernard',  '06 23 45 67 89', 'Avancé',        'LB6789'),
  ('Emma Dubois',    '07 34 56 78 90', 'Débutant',      'ED7890'),
  ('Thomas Petit',   '06 45 67 89 01', 'Avancé',        'TP8901'),
  ('Chloé Moreau',   '07 56 78 90 12', 'Intermédiaire', 'CM9012'),
  ('Antoine Leroy',  '06 67 89 01 23', 'Débutant',      'AL0123');
