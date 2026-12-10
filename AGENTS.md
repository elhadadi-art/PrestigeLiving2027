# Notes for coding agents

Prestige Living — luxury real estate showcase site (Marrakech) with an admin area for listings.
The project is no longer managed by Lovable: the database and its migrations live in this repo.

- Listings live in Supabase (`properties`, `property_photos`, `admins`). Schema and Row Level
  Security are in `supabase/migrations/`. Add a new migration file for any schema change; never
  edit an applied one.
- Security relies on RLS: visitors read published rows only, admins (rows in `public.admins`)
  write. Never ship the Supabase `service_role` / secret key in browser code.
- Public pages read data through `src/lib/listings.ts`. Without `VITE_SUPABASE_URL` they fall back
  to the demo listings in `src/lib/properties.ts`.
- `/admin` routes are client-only (`ssr: false`). Photo uploads: `src/lib/admin/` (browser
  compression, queue, resumable TUS uploads). Keep them tested (`src/test/upload-queue.test.ts`).
- Property types and neighbourhoods are defined in `src/lib/properties.ts` and mirrored in a CHECK
  constraint in the database: change both together.
- Contact/lead forms open WhatsApp with a prefilled message — no server storage.
- Setup guide for the agency: `docs/SUPABASE.md`.
