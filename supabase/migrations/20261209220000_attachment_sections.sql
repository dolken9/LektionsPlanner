-- Filer kan höra till en viss ruta i en lektion (mål, genomförande, material, läxa eller anteckningar).
-- Filer utan ruta (alla äldre filer, och filer i block och områdesplaneringar) visas som förut.
alter table public.attachments
  add column if not exists section text
  check (section is null or section in ('goals', 'content', 'materials', 'homework', 'notes'));
