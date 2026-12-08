-- Mörkt läge: varje lärare väljer ljust, mörkt eller att följa systemet.
alter table public.profiles
  add column if not exists theme text not null default 'system'
  constraint profiles_theme_valid check (theme in ('light', 'dark', 'system'));
