-- Trainer pool: applications, private CV storage, and shared rate limiting.
-- Every table here is reachable only with the service role. RLS is on with no
-- policies, so the anon and authenticated keys can neither read nor write.

create table if not exists public.trainer_applications (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  full_name text not null check (char_length(full_name) between 2 and 100),
  email text not null check (char_length(email) <= 200),
  phone text not null,
  city text not null,
  state text not null,
  delivery text not null check (delivery in ('in_person', 'online', 'both')),
  can_travel boolean not null,

  skills text[] not null default '{}',
  other_skills text,
  years_experience integer not null check (years_experience between 0 and 70),
  audiences text[] not null default '{}',
  teaching_example text not null,
  linkedin_url text,
  portfolio_url text,
  cv_path text not null,
  cv_name text not null,
  cv_kind text not null check (cv_kind in ('pdf', 'docx')),

  -- "mon-morning", "sat-evening" and so on
  slots text[] not null default '{}',
  hours_per_week integer not null check (hours_per_week between 1 and 40),
  employed boolean not null,
  time_off text check (time_off in ('yes', 'no', 'sometimes')),
  notice text not null check (notice in ('2_days', '1_week', '2_weeks', '1_month')),
  start_date date not null,

  ai_consent boolean not null,
  consented_at timestamptz not null default now(),

  status text not null default 'received'
    check (status in ('received', 'reviewing', 'needs_review', 'accepted', 'declined')),
  decided_by text,
  decided_at timestamptz,

  ai_score integer check (ai_score between 0 and 100),
  ai_confidence integer check (ai_confidence between 0 and 100),
  ai_recommendation text check (ai_recommendation in ('accept', 'human_review')),
  ai_summary text,
  ai_review jsonb,
  ai_reviewed_at timestamptz,
  ai_error text,

  email_sent_at timestamptz,
  email_error text
);

create unique index if not exists trainer_applications_email_key
  on public.trainer_applications (lower(email));
create index if not exists trainer_applications_rank_idx
  on public.trainer_applications (status, ai_score desc nulls last);

alter table public.trainer_applications enable row level security;
revoke all on public.trainer_applications from anon, authenticated;
grant select, insert, update, delete on public.trainer_applications to service_role;

create table if not exists public.rate_limits (
  key text primary key,
  window_start timestamptz not null default now(),
  hits integer not null default 0
);
alter table public.rate_limits enable row level security;
revoke all on public.rate_limits from anon, authenticated;
grant select, insert, update, delete on public.rate_limits to service_role;

-- Fixed window counter. One statement, so concurrent requests cannot slip past.
create or replace function public.take_rate_limit(p_key text, p_limit integer, p_window_seconds integer)
returns boolean
language sql
security definer
set search_path = ''
as $$
  delete from public.rate_limits where window_start < now() - interval '2 days';
  insert into public.rate_limits as r (key, window_start, hits)
  values (p_key, now(), 1)
  on conflict (key) do update set
    hits = case when r.window_start < now() - make_interval(secs => p_window_seconds) then 1 else r.hits + 1 end,
    window_start = case when r.window_start < now() - make_interval(secs => p_window_seconds) then now() else r.window_start end
  returning r.hits <= p_limit;
$$;
revoke all on function public.take_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.take_rate_limit(text, integer, integer) to service_role;

-- Private bucket. No storage policies, so CVs open only through signed links
-- created on the server for a signed-in super admin.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'trainer-cvs', 'trainer-cvs', false, 4000000,
  array['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;
