-- Table privileges for the Data API roles.
--
-- Postgres checks these privileges BEFORE Row Level Security. Recent Supabase projects no
-- longer grant them automatically on tables created in SQL, so without this file the site
-- fails with "permission denied for table properties" (error 42501).
--
-- This does not widen access: every row is still filtered by the RLS policies of
-- 20261209120000_listings.sql (visitors see published listings only, only admins write).

-- Visitors: read listings and photos (RLS keeps drafts hidden). No access to admins.
grant select on table public.properties, public.property_photos to anon;

-- Signed-in users: RLS lets only rows of public.admins write, and each user read only
-- their own admins row.
grant select, insert, update, delete on table public.properties, public.property_photos to authenticated;
grant select on table public.admins to authenticated;

-- The read policies call is_admin() for visitors too.
grant execute on function public.is_admin() to anon, authenticated;
