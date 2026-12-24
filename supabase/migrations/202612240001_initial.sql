create extension if not exists pgcrypto;

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  description text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.sources (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  homepage_url text not null check (homepage_url ~ '^https://'),
  feed_url text unique check (feed_url is null or feed_url ~ '^https://'),
  is_enabled boolean not null default false,
  last_fetched_at timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.articles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  normalized_title text generated always as (trim(regexp_replace(lower(title), '[^[:alnum:]]+', ' ', 'g'))) stored,
  summary text,
  explanation text,
  what_happened text,
  why_it_matters text,
  highlights jsonb not null default '[]'::jsonb,
  image_url text,
  canonical_url text not null unique check (canonical_url ~ '^https://'),
  source_published_at timestamptz,
  published_at timestamptz,
  read_time_minutes integer not null default 3 check (read_time_minutes between 1 and 120),
  status text not null default 'draft' check (status in ('draft', 'pending_review', 'published', 'rejected')),
  category_id uuid references public.categories(id) on delete set null,
  source_id uuid references public.sources(id) on delete set null,
  search_vector tsvector generated always as (
    setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(summary, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(explanation, '')), 'C')
  ) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.daily_editions (
  id uuid primary key default gen_random_uuid(),
  edition_date date not null unique,
  title text not null,
  summary text not null default '',
  article_ids uuid[] not null default '{}',
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email)),
  status text not null default 'pending' check (status in ('pending', 'active', 'unsubscribed')),
  confirmation_token_hash text,
  confirmation_expires_at timestamptz,
  unsubscribe_token_hash text not null unique,
  confirmed_at timestamptz,
  unsubscribed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.automation_logs (
  id uuid primary key default gen_random_uuid(),
  run_id uuid references public.automation_logs(id) on delete cascade,
  triggered_by text,
  status text,
  level text not null default 'info' check (level in ('info', 'warning', 'error')),
  message text not null default '',
  usage_json jsonb not null default '{}'::jsonb,
  source_id uuid references public.sources(id) on delete set null,
  articles_added integer not null default 0,
  articles_review integer not null default 0,
  error_count integer not null default 0,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  created_by uuid references auth.users(id) on delete set null
);

create table if not exists public.ai_tools (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text not null,
  website_url text not null unique check (website_url ~ '^https://'),
  category text,
  is_featured boolean not null default false,
  is_verified boolean not null default false,
  is_public boolean not null default false,
  search_vector tsvector generated always as (
    setweight(to_tsvector('english', coalesce(name, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(description, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(category, '')), 'C')
  ) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists articles_public_date_idx on public.articles (published_at desc) where status = 'published';
create index if not exists articles_category_date_idx on public.articles (category_id, published_at desc) where status = 'published';
create index if not exists articles_source_id_idx on public.articles (source_id);
create index if not exists articles_search_idx on public.articles using gin(search_vector);
create unique index if not exists articles_active_headline_idx on public.articles (normalized_title)
  where status in ('draft', 'pending_review', 'published');
create index if not exists tools_search_idx on public.ai_tools using gin(search_vector);
create index if not exists logs_started_at_idx on public.automation_logs (started_at desc);
create index if not exists logs_run_id_idx on public.automation_logs (run_id);
create index if not exists newsletter_status_idx on public.newsletter_subscribers (status);
create unique index if not exists automation_single_active_run_idx on public.automation_logs (status) where status = 'running';

create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = pg_catalog, public as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare table_name text;
begin
  foreach table_name in array array['sources', 'articles', 'daily_editions', 'newsletter_subscribers', 'ai_tools'] loop
    execute format('drop trigger if exists %I_touch_updated_at on public.%I', table_name, table_name);
    execute format('create trigger %I_touch_updated_at before update on public.%I for each row execute function public.touch_updated_at()', table_name, table_name);
  end loop;
end;
$$;

create or replace function public.start_collection_run(p_triggered_by text)
returns uuid language plpgsql security definer set search_path = pg_catalog, public as $$
declare new_run_id uuid;
begin
  update public.automation_logs
    set status = 'failed', finished_at = now(), error_count = greatest(error_count, 1),
        message = 'Marked failed after exceeding the 15 minute run lease.'
    where status = 'running' and started_at < now() - interval '15 minutes';
  insert into public.automation_logs (triggered_by, status, message)
    values (left(coalesce(p_triggered_by, 'scheduler'), 40), 'running', 'Collection run started.')
    returning id into new_run_id;
  return new_run_id;
exception when unique_violation then
  return null;
end;
$$;

create or replace function public.finish_collection_run(
  p_run_id uuid, p_status text, p_articles_added integer, p_articles_review integer, p_errors integer
)
returns void language plpgsql security definer set search_path = pg_catalog, public as $$
begin
  if p_status not in ('completed', 'completed_with_errors', 'failed') then
    raise exception 'Invalid collection run status';
  end if;
  update public.automation_logs
    set status = p_status, articles_added = greatest(p_articles_added, 0),
        articles_review = greatest(p_articles_review, 0), error_count = greatest(p_errors, 0),
        finished_at = now(), message = 'Collection run ' || p_status || '.'
    where id = p_run_id and status = 'running';
  if not found then raise exception 'Collection run not found or already finished'; end if;
end;
$$;

alter table public.categories enable row level security;
alter table public.sources enable row level security;
alter table public.articles enable row level security;
alter table public.daily_editions enable row level security;
alter table public.newsletter_subscribers enable row level security;
alter table public.automation_logs enable row level security;
alter table public.admin_users enable row level security;
alter table public.ai_tools enable row level security;

drop policy if exists "Public can read categories" on public.categories;
create policy "Public can read categories" on public.categories for select to anon, authenticated using (true);
drop policy if exists "Public can read published articles" on public.articles;
create policy "Public can read published articles" on public.articles for select to anon, authenticated using (status = 'published');
drop policy if exists "Public can read public tools" on public.ai_tools;
create policy "Public can read public tools" on public.ai_tools for select to anon, authenticated using (is_public = true);
drop policy if exists "Public can read published editions" on public.daily_editions;
create policy "Public can read published editions" on public.daily_editions for select to anon, authenticated using (is_published = true);
drop policy if exists "Public can read source attribution" on public.sources;
create policy "Public can read source attribution" on public.sources for select to anon, authenticated using (exists (
  select 1 from public.articles a where a.source_id = sources.id and a.status = 'published'
));

grant select on public.categories, public.articles, public.daily_editions, public.ai_tools to anon, authenticated;
revoke all on public.newsletter_subscribers from anon, authenticated;
revoke all on public.automation_logs from anon, authenticated;
revoke all on public.admin_users from anon, authenticated;
revoke all on public.sources from anon, authenticated;
grant select (id, name, homepage_url) on public.sources to anon, authenticated;

revoke all on function public.start_collection_run(text) from public, anon, authenticated;
revoke all on function public.finish_collection_run(uuid, text, integer, integer, integer) from public, anon, authenticated;
grant execute on function public.start_collection_run(text) to service_role;
grant execute on function public.finish_collection_run(uuid, text, integer, integer, integer) to service_role;

insert into public.categories (slug, name, description) values
  ('models', 'AI Models', 'The latest foundation models, releases, and benchmarks.'),
  ('tools', 'AI Tools', 'Useful AI products and workflows worth knowing about.'),
  ('research', 'Research', 'New papers, ideas, and breakthroughs in AI.'),
  ('robotics', 'Robotics', 'Intelligent machines moving into the real world.'),
  ('image-video', 'Image & Video', 'The creative frontier of generative media.'),
  ('industry', 'Industry', 'Business, policy, and the people shaping AI.'),
  ('agents', 'AI Agents', 'Systems that can plan, use tools, and get work done.'),
  ('startups', 'Startups', 'The next generation of AI companies.')
on conflict (slug) do update set name = excluded.name, description = excluded.description;

-- No feed URLs are prefilled: each publisher feed must be confirmed before an administrator enables it.
