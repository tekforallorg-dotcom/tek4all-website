-- Approving a volunteer: the welcome or decline email, their signed agreement, and the
-- two safeguarding checks. The token is the private link each person signs with.
alter table public.volunteer_records
  add column if not exists sign_token uuid not null default gen_random_uuid() unique,
  add column if not exists welcomed_at timestamptz,
  add column if not exists declined_at timestamptz,
  add column if not exists email_error text,
  add column if not exists signed_name text check (char_length(signed_name) between 2 and 100),
  add column if not exists signed_at timestamptz,
  add column if not exists signed_version text,
  add column if not exists checks jsonb not null default '{}'::jsonb;
