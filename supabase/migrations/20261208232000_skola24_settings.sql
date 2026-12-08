-- Skola24: läraren väljer kommun (Skola24-domän), skola och sin lärarsignatur
-- för att se sitt schema i veckovyn. Kolumnerna skyddas av profilens befintliga RLS
-- (en lärare når bara sin egen rad) och tabellrättigheterna till authenticated.
alter table public.profiles
  add column if not exists skola24_host text
    constraint profiles_skola24_host_valid check (skola24_host ~ '^[a-z0-9-]+\.skola24\.se$'),
  add column if not exists skola24_unit_guid text
    constraint profiles_skola24_unit_guid_valid check (char_length(skola24_unit_guid) <= 100),
  add column if not exists skola24_unit_name text
    constraint profiles_skola24_unit_name_valid check (char_length(skola24_unit_name) <= 200),
  add column if not exists skola24_signature text
    constraint profiles_skola24_signature_valid check (char_length(skola24_signature) between 1 and 40);
