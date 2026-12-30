-- The links on links.tekforall.org, managed in Admin > Links.
create table if not exists public.site_links (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 60),
  note text not null default '' check (char_length(note) <= 100),
  url text not null check (char_length(url) <= 500 and url ~ '^(https://|mailto:|tel:)'),
  icon text not null default 'link' check (char_length(icon) <= 20),
  is_pinned boolean not null default false,
  is_visible boolean not null default true,
  hide_after date,
  sort_order integer not null default 0,
  clicks integer not null default 0,
  updated_by text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Service role only, no policies: the page and the manager both read it on the server.
alter table public.site_links enable row level security;
revoke all on public.site_links from anon, authenticated;
grant select, insert, update, delete on public.site_links to service_role;

-- A total per link. Nothing about the visitor is kept.
create or replace function public.count_link_click(p_id uuid) returns void
language sql security invoker set search_path = '' as $$
  update public.site_links set clicks = clicks + 1 where id = p_id and is_visible;
$$;

-- Saves a whole new order in one step.
create or replace function public.order_site_links(p_ids uuid[]) returns void
language sql security invoker set search_path = '' as $$
  update public.site_links l set sort_order = o.place
  from unnest(p_ids) with ordinality as o(id, place) where l.id = o.id;
$$;

revoke execute on function public.count_link_click(uuid), public.order_site_links(uuid[]) from public, anon, authenticated;
grant execute on function public.count_link_click(uuid), public.order_site_links(uuid[]) to service_role;
