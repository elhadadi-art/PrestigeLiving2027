-- Prestige Living — property listings managed from /admin.
--
-- Security model:
--   * Visitors (anon) can read published properties and their photos, nothing else.
--   * Only users listed in public.admins can create, edit, publish or delete.
--   * Rules are enforced here by Row Level Security, not only in the interface.

-- ---------------------------------------------------------------------------
-- Admins
-- ---------------------------------------------------------------------------
create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.admins enable row level security;

-- A signed-in user may check whether they are an admin. Rows are only added from
-- the Supabase SQL editor (see docs/SUPABASE.md), never from the site.
create policy "admins_read_own_row" on public.admins
  for select to authenticated
  using (user_id = (select auth.uid()));

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()));
$$;

-- ---------------------------------------------------------------------------
-- Properties
-- ---------------------------------------------------------------------------
create table public.properties (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null check (char_length(title) between 3 and 140),
  type text not null check (type in ('Villa', 'Appartement', 'Riad', 'Terrain')),
  transaction text not null check (transaction in ('vente', 'location')),
  zone text not null check (zone in (
    'Avenue Mohammed VI', 'Guéliz', 'Route d''Amizmiz', 'Route de Casablanca',
    'Route de l''Ourika', 'Route de Ouarzazate', 'Targa'
  )),
  location text not null default '' check (char_length(location) <= 160),
  price_mad numeric(14, 2) not null check (price_mad >= 0),
  price_eur numeric(14, 2) check (price_eur is null or price_eur >= 0),
  area integer not null default 0 check (area >= 0),
  bedrooms smallint not null default 0 check (bedrooms >= 0),
  bathrooms smallint not null default 0 check (bathrooms >= 0),
  description text not null default '' check (char_length(description) <= 5000),
  features text[] not null default '{}',
  video_url text check (video_url is null or video_url ~ '^https://'),
  is_featured boolean not null default false,
  status text not null default 'draft' check (status in ('draft', 'published')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index properties_status_idx on public.properties (status, published_at desc);

create or replace function public.properties_touch()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  if new.status = 'published' and (tg_op = 'INSERT' or old.status is distinct from 'published') then
    new.published_at := now();
  end if;
  return new;
end;
$$;

create trigger properties_touch
  before insert or update on public.properties
  for each row execute function public.properties_touch();

alter table public.properties enable row level security;

create policy "properties_read" on public.properties
  for select to anon, authenticated
  using (status = 'published' or (select public.is_admin()));

create policy "properties_admin_insert" on public.properties
  for insert to authenticated
  with check ((select public.is_admin()));

create policy "properties_admin_update" on public.properties
  for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "properties_admin_delete" on public.properties
  for delete to authenticated
  using ((select public.is_admin()));

-- ---------------------------------------------------------------------------
-- Photos (files live in the "property-photos" storage bucket)
-- ---------------------------------------------------------------------------
create table public.property_photos (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties (id) on delete cascade,
  path text not null unique,
  thumb_path text not null unique,
  width integer,
  height integer,
  position integer not null default 0,
  created_at timestamptz not null default now()
);

create index property_photos_order_idx on public.property_photos (property_id, position);

alter table public.property_photos enable row level security;

create policy "photos_read" on public.property_photos
  for select to anon, authenticated
  using (
    exists (
      select 1 from public.properties p
      where p.id = property_id
        and (p.status = 'published' or (select public.is_admin()))
    )
  );

create policy "photos_admin_insert" on public.property_photos
  for insert to authenticated
  with check ((select public.is_admin()));

create policy "photos_admin_update" on public.property_photos
  for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "photos_admin_delete" on public.property_photos
  for delete to authenticated
  using ((select public.is_admin()));

-- ---------------------------------------------------------------------------
-- Storage bucket. Public read so photos load fast from the CDN; file names are
-- random UUIDs. Only admins can add or remove files.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'property-photos',
  'property-photos',
  true,
  52428800, -- 50 MB per file; photos are compressed to ~1 MB in the browser first
  array['image/webp', 'image/jpeg', 'image/png']
)
on conflict (id) do nothing;

create policy "property_photos_admin_select" on storage.objects
  for select to authenticated
  using (bucket_id = 'property-photos' and (select public.is_admin()));

create policy "property_photos_admin_insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'property-photos' and (select public.is_admin()));

create policy "property_photos_admin_update" on storage.objects
  for update to authenticated
  using (bucket_id = 'property-photos' and (select public.is_admin()));

create policy "property_photos_admin_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'property-photos' and (select public.is_admin()));
