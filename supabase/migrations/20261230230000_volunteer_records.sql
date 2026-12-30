-- Where each volunteer has got to, kept apart from the public form's own table so that
-- nothing sent through the form can mark someone as an active volunteer.
create table if not exists public.volunteer_records (
  email text primary key check (email = lower(email) and char_length(email) <= 200),
  stage text not null default 'new' check (stage in ('new', 'contacted', 'active', 'closed')),
  note text not null default '' check (char_length(note) <= 1000),
  updated_by text not null,
  updated_at timestamptz not null default now()
);

-- As with trainers: service role only, no policies.
alter table public.volunteer_records enable row level security;
revoke all on public.volunteer_records from anon, authenticated;
grant select, insert, update, delete on public.volunteer_records to service_role;
