-- Scoring engine, safety checks, applying again after a decline, and jobs.
-- Everything here adds to what exists, so the version of the site before it keeps working.

alter table public.trainer_applications
  add column if not exists ai_attempts integer not null default 0,
  add column if not exists cv_hash text,
  add column if not exists checks jsonb not null default '{}'::jsonb,
  add column if not exists decline_email_sent_at timestamptz;

-- One live application per email. Declined ones stay on record beside a new one.
create unique index if not exists trainer_applications_live_email_key
  on public.trainer_applications (lower(email)) where status <> 'declined';
drop index if exists public.trainer_applications_email_key;
create index if not exists trainer_applications_email_idx on public.trainer_applications (lower(email));
create index if not exists trainer_applications_phone_idx on public.trainer_applications (phone);

create table if not exists public.trainer_jobs (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by text not null,
  title text not null check (char_length(title) between 2 and 120),
  organisation text check (char_length(organisation) <= 120),
  skills text[] not null check (cardinality(skills) > 0),
  audience text not null,
  with_children boolean not null,
  delivery text not null check (delivery in ('in_person', 'online')),
  state text,
  city text,
  slots text[] not null check (cardinality(slots) > 0),
  hours_per_week integer not null check (hours_per_week between 1 and 40),
  start_date date not null,
  notes text check (char_length(notes) <= 1000),
  status text not null default 'open' check (status in ('open', 'closed')),
  check (delivery = 'online' or state is not null)
);

-- As with applications: service role only, no policies.
alter table public.trainer_jobs enable row level security;
revoke all on public.trainer_jobs from anon, authenticated;
grant select, insert, update, delete on public.trainer_jobs to service_role;
