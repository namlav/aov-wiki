-- ============================================================
-- AOV Wiki - Multi-Language Catalog i18n & Translation Cache
-- ============================================================

BEGIN;

ALTER TABLE public.heroes
  ADD COLUMN IF NOT EXISTS i18n jsonb NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE public.items
  ADD COLUMN IF NOT EXISTS i18n jsonb NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE public.arcana
  ADD COLUMN IF NOT EXISTS i18n jsonb NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE public.enchantments
  ADD COLUMN IF NOT EXISTS i18n jsonb NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE public.spells
  ADD COLUMN IF NOT EXISTS i18n jsonb NOT NULL DEFAULT '{}'::jsonb;

CREATE TABLE IF NOT EXISTS public.translation_cache (
  source_hash text NOT NULL,
  target_lang text NOT NULL CHECK (target_lang IN ('en', 'th', 'zh-TW', 'ja', 'es')),
  source_text text NOT NULL,
  translated_text text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (source_hash, target_lang)
);

ALTER TABLE public.translation_cache ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read translation_cache" ON public.translation_cache;
CREATE POLICY "Allow public read translation_cache"
  ON public.translation_cache
  FOR SELECT
  TO anon, authenticated
  USING (true);

COMMIT;
