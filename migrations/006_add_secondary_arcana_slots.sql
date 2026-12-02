-- ============================================================
-- AOV Wiki - Add Secondary Arcana Slots per Color Branch
-- Supports mixing 2+ arcana types within Red / Purple / Green
-- (e.g. Purple: 6 Life Steal + 4 Attack Speed / Movement Speed)
-- ============================================================

alter table public.hero_builds
  add column if not exists arcana_red_2_slug text references public.arcana(slug),
  add column if not exists arcana_red_2_count smallint not null default 0 check (arcana_red_2_count between 0 and 10),
  add column if not exists arcana_purple_2_slug text references public.arcana(slug),
  add column if not exists arcana_purple_2_count smallint not null default 0 check (arcana_purple_2_count between 0 and 10),
  add column if not exists arcana_green_2_slug text references public.arcana(slug),
  add column if not exists arcana_green_2_count smallint not null default 0 check (arcana_green_2_count between 0 and 10);

alter table public.hero_builds drop constraint if exists hero_builds_red_total_max_10;
alter table public.hero_builds
  add constraint hero_builds_red_total_max_10 check (arcana_red_count + arcana_red_2_count <= 10);

alter table public.hero_builds drop constraint if exists hero_builds_purple_total_max_10;
alter table public.hero_builds
  add constraint hero_builds_purple_total_max_10 check (arcana_purple_count + arcana_purple_2_count <= 10);

alter table public.hero_builds drop constraint if exists hero_builds_green_total_max_10;
alter table public.hero_builds
  add constraint hero_builds_green_total_max_10 check (arcana_green_count + arcana_green_2_count <= 10);
