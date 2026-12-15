-- Commercial status of a property, shown on the public site.
--   available   : à vendre / à louer
--   under_offer : sous offre (still shown, marked)
--   sold        : vendu  -> shown in "Nos réalisations", price hidden
--   rented      : loué   -> shown in "Nos réalisations", price hidden
-- Existing rows become "available". RLS and grants are unchanged: the new columns
-- follow the table's policies.

alter table public.properties
  add column sale_status text not null default 'available'
    check (sale_status in ('available', 'under_offer', 'sold', 'rented')),
  add column sold_at date,
  -- Where an imported listing came from (e.g. "prestigeliving.ma/35"), so an import
  -- can be re-run without creating duplicates.
  add column source_ref text unique;

create index properties_sale_status_idx on public.properties (sale_status);
