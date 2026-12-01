-- ============================================================================
-- 002: Create `public.site_assets` table for brand logos & site media on R2
-- Run in Supabase Dashboard -> SQL Editor
-- ============================================================================

create table if not exists public.site_assets (
  id bigint generated always as identity primary key,
  key text not null unique,
  label text not null,
  icon_path text not null,
  alt_text text null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Enable Row Level Security (RLS) with public read-only access
alter table public.site_assets enable row level security;

drop policy if exists "Allow public read of site_assets" on public.site_assets;
create policy "Allow public read of site_assets"
  on public.site_assets
  for select
  to anon, authenticated
  using (true);

grant usage on schema public to anon, authenticated;
grant select on public.site_assets to anon, authenticated;

-- Seed existing logo already uploaded to R2 bucket `media/logo/aovwiki-logo.gif`
insert into public.site_assets (key, label, icon_path, alt_text)
values
  ('site_logo', 'AOV WIKI Logo', 'logo/aovwiki-logo.gif', 'Logo AOV WIKI')
on conflict (key) do update
set
  label = excluded.label,
  icon_path = excluded.icon_path,
  alt_text = excluded.alt_text,
  updated_at = now();

-- Optional: After uploading your VietQR image to R2 at `logo/namlav-donate-qr.jpg`,
-- uncomment and run the statement below so the site loads the QR directly from R2:
--
-- insert into public.site_assets (key, label, icon_path, alt_text)
-- values
--   ('donate_qr', 'Nam Lav VietQR Donation', 'logo/namlav-donate-qr.jpg', 'Mã VietQR ủng hộ Nam Lav - LA VAN NAM 999917860000')
-- on conflict (key) do update
-- set
--   label = excluded.label,
--   icon_path = excluded.icon_path,
--   alt_text = excluded.alt_text,
--   updated_at = now();
