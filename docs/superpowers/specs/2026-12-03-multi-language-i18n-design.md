# Design Doc: Multi-Language Support (`i18n`) & Gemini Auto-Translation

## 1. Intent & Why
- **Goal:** Let international Arena of Valor / RoV (Thailand) / 傳說對決 (Taiwan) / English / Japanese / Spanish players browse **AOV Wiki** (`/`, `/counter`, `/build`, `/build/[slug]`) in their preferred language via a persistent language selector positioned directly to the right of the Light/Dark theme toggle in `SiteHeader`.
- **Why hybrid architecture matters:** Competitive players rely on **official regional in-game terminology** for heroes, items, arcana, enchantments, and spells (for example, *Thương Longinus* is *Spear of Longinus* in English and *鋼鐵長槍* in Traditional Chinese / Taiwan), which generic machine translation distorts. At the same time, the site owner continues authoring dynamic build titles, build notes, counter notes, and site update announcements in Vietnamese on Supabase without running manual translation scripts after every edit.

## 2. Goals, Non-Goals & Anti-Goals
### Goals
- Support **6 initial languages**: `vi` (`Tiếng Việt`, default), `en` (`English`), `th` (`ภาษาไทย`), `zh-TW` (`繁體中文`), `ja` (`日本語`), and `es` (`Español`).
- Place a compact language button immediately to the right of the Light/Dark theme toggle in [SiteHeader.tsx](file:///E:/Projects/aov-wiki/src/components/layout/SiteHeader.tsx) (`[🔔] [🌙] [🌐 VI]`), synced across all pages (`localStorage["namlav-locale"]` + `<html lang>`).
- Translate all UI chrome, navigation, filter chips, roles, item categories, arcana colors, enchantment factions, lanes, counter priorities, and dates (`Intl.DateTimeFormat` per locale).
- Localize all ~375 Supabase catalog entries (`heroes`, `items`, `arcana`, `enchantments`, `spells`) using structured `i18n jsonb` columns seeded with official game terminology and editable in Supabase Table Editor.
- Automatically translate newly added or updated Vietnamese dynamic texts (`hero_builds.title`, `hero_builds.note`, `hero_counters.note`, `site_updates.title/content/link_label`) on demand via `POST /api/translate` (Gemini API) and cache results permanently in `public.translation_cache` by `(source_hash, target_lang)`.
- Make client-side search accent-insensitive and multilingual: typing either the localized name (e.g., `"Spear of Longinus"` or `"Hayate"`) or the Vietnamese/slug name matches cleanly.

### Non-Goals
- No URL path prefixing (`/en/counter`, `/th/build/...`) — all routes remain canonical (`/` , `/counter`, `/build`, `/build/[slug]`) so existing links stay unchanged.
- No RTL layout support, no crowdsourced translation editing UI, and no external paid translation SaaS.
- No live translation of Nam Lav's proper nouns (`NAMLAV`, `AOV WIKI`, music links, `DONATION HERE ^^`, VietQR banking details).

### Anti-Goals
- **Must NOT break Static ISR** (`export const revalidate = 300` on `/`, `revalidate = 60` on `/build` and `/counter`). Switching language happens seamlessly on the client without forcing per-request SSR on `/`.
- **Must NOT expose `/api/translate` as an arbitrary-text proxy** — prevents Gemini quota abuse and prompt injection from arbitrary client payloads.
- **Must NOT fail or blank out the UI** if `GEMINI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, or migration `008` is not yet configured; untranslated strings always fall back gracefully to their original Vietnamese text.
- **Must NOT cause horizontal overflow on mobile `390×844`** (`scrollWidth <= innerWidth`) or clip top utility bar links unnecessarily.

## 3. Constraints
- **Platform (`AGENTS.md`):** Next.js 16 App Router + React 19 + Tailwind CSS v4 + Cloudflare Workers (`@opennextjs/cloudflare`), Supabase Postgres, R2 CDN (`buildR2Url()`).
- **Security (`AGENTS.md` §4):**
  - Never hardcode `GEMINI_API_KEY` or `SUPABASE_SERVICE_ROLE_KEY`; read exclusively via `process.env`.
  - Enable RLS on `public.translation_cache` (`SELECT` public; writes only from server using `SUPABASE_SERVICE_ROLE_KEY`).
  - Public `POST /api/translate` MUST validate payload shape/length (`400` on invalid input) and enforce IP rate limiting (`cf-connecting-ip` / `x-forwarded-for`, `429`).
- **UI/UX (`DESIGN.md`):** Emerald Liquid Glass tokens, `--brand-ink` dark-mode contrast, flat `10px` cards without nested borders, inline SVGs (`GlobeIcon`, zero Unicode flags/emojis), `tabular-nums`, `<input type="text">` search inputs.
- **Modern Popover Menu (`modern-web-guidance` `menu`, `viewport-aware-dropdowns`):** Use a native `popover="auto"` menu panel anchored to the trigger button (`command="toggle-popover"` / `commandfor` progressive enhancement + React ref fallback), semantic `<button type="button">` items with `role="menuitemradio"` and `aria-checked`, keyboard navigation (`ArrowUp`/`ArrowDown`/`Esc`), and viewport edge safety.

## 4. Approaches Considered & Selected Decision
- **Approach A (Selected) — Hybrid `i18n jsonb` Catalog + On-Demand Gemini Cache:**
  - UI chrome (~150 strings) + fixed taxonomies live in typed code dictionaries (`src/lib/i18n/messages/*`) for `0ms` instant switching.
  - Game assets (`heroes`, `items`, `arcana`, `enchantments`, `spells`) store official translations in `i18n jsonb` on Supabase.
  - Dynamic Vietnamese copy (`hero_builds.title/note`, `hero_counters.note`, `site_updates.title/content/link_label`) auto-translates via `POST /api/translate` using `GEMINI_API_KEY` and caches once per SHA-256 `(source_hash, target_lang)` in `public.translation_cache`.
- **Approach B (Rejected) — Machine-translate everything (catalog + notes) on the fly:** High risk of mangling official AoV/RoV/傳說對決 item & enchantment names, plus sluggish first page renders.
- **Approach C (Rejected) — Static `i18n jsonb` everywhere + manual local translation script:** Violates user requirement for zero-touch automatic translation of future Vietnamese notes added in Supabase.

## 5. System Architecture & Contracts

### 5.1 Supported Locales & Client State (`LocaleProvider`)
- `SupportedLocale = "vi" | "en" | "th" | "zh-TW" | "ja" | "es"`
- Storage key: `namlav-locale` in `localStorage` (wrapped in `try/catch`).
- Wrapped once around `{children}` in [src/app/layout.tsx](file:///E:/Projects/aov-wiki/src/app/layout.tsx).
- Initial SSR HTML renders cleanly with `"vi"` (matching static ISR HTML with zero hydration mismatch). On mount, `LocaleProvider` reads `localStorage["namlav-locale"]` inside `window.requestAnimationFrame(...)` (to comply cleanly with React 19 `react-hooks/set-state-in-effect`), updates React state + `document.documentElement.lang = locale`, and stores changes back to `localStorage`.

### 5.2 UI Dictionary (`src/lib/i18n/`)
- Strongly typed `Messages` schema implemented by `vi`, `en`, `th`, `zh-TW`, `ja`, `es` covering:
  - Header, nav sections (`AovSectionNav` items), footer, hero masthead/search/dropdown, sidebar cards (`MusicCard`, `DonateCard`, `ContactCard` headings/labels), catalog browser & details, `/counter` modes/priorities/lanes/empty states, `/build` & `/build/[slug]` headers/sections/arcana/enchantment/spell labels, and `UpdatesDialog` category labels + `Intl.DateTimeFormat` locale tag (`vi-VN`, `en-US`, `th-TH`, `zh-TW`, `ja-JP`, `es-ES`).

### 5.3 Supabase Schema (`migrations/008_add_i18n_and_translation_cache.sql`)
1. **Catalog `i18n` columns:**
   - Add `i18n jsonb not null default '{}'::jsonb` to `public.heroes`, `public.items`, `public.arcana`, `public.enchantments`, `public.spells`.
   - JSON structure per row (stores **names** and optional prose `description`/`summary` only — never pre-rendered category/price/tier/cooldown subtitles):
     ```json
     {
       "en": { "name": "Spear of Longinus" },
       "th": { "name": "หอกลองกินุส" },
       "zh-TW": { "name": "鋼鐵長槍" },
       "ja": { "name": "ロンギヌスの槍" },
       "es": { "name": "Lanza de Longino" }
     }
     ```
     For `spells`, `enchantments`, and `arcana`, rows may also store `"description"` or `"summary"` inside each locale object.
   - **Dynamic Subtitle & Name Resolution Rules (Settled):**
     - Structured subtitles (`heroes` role, `items` category + `price`, `arcana` color/tier, `spells` cooldown prefix) are computed dynamically on the client from structured DB columns (`role`, `category`, `price`, `tier`, `cooldown`) + the 6-language UI `Messages` dictionary — preventing stale price or role mismatches when editing Supabase rows.
     - Name resolution order (`resolveLocalizedName`): `i18n[locale]?.name` → `i18n.en?.name` (covers unlaunched entries on `ja`/`es`/`th`, including Honor of Kings English equivalents where no official AoV release exists) → canonical `vi` `name`.
     - Multilingual client search indexes both the active locale name/subtitle and canonical Vietnamese/slug so searching by English/regional or Vietnamese hero/item names always matches.
   - `loadAovPortalData()` and `loadHeroCounters()` read `i18n` defensively (compatible before `008` runs) and attach compact `i18n?: Partial<Record<Exclude<SupportedLocale, "vi">, { name?: string; description?: string; summary?: string }>>` plus structured fields (`id`, `group`, `price`, `tier`, `cooldown`) so switching locale re-renders immediately on client (`0` extra DB queries).
   - Dynamic prose records carry their row IDs (`hero_builds.id`, `hero_counters.id`, `site_updates.id`, plus catalog `spells.id` / `enchantments.id` / `arcana.id` as prose fallback) so the client can pass verified record references to `POST /api/translate`.
2. **Translation Cache table `public.translation_cache`:**
   - Columns: `source_hash text not null`, `target_lang text not null check (target_lang in ('en', 'th', 'zh-TW', 'ja', 'es'))`, `source_text text not null`, `translated_text text not null`, `created_at timestamptz not null default now()`.
   - Primary key: `(source_hash, target_lang)`.
   - RLS enabled: public `SELECT` allowed for `anon, authenticated`; no public `INSERT`/`UPDATE` policy (writes go strictly through server `SUPABASE_SERVICE_ROLE_KEY`).

### 5.4 Auto-Translation Endpoint (`POST /api/translate`)
- **Authorization & Anti-Abuse:** Never accepts arbitrary free-form text from clients. Accepts only verified database record references:
  ```ts
  {
    targetLang: "en" | "th" | "zh-TW" | "ja" | "es",
    refs: Array<{
      table:
        | "hero_builds"
        | "hero_counters"
        | "site_updates"
        | "spells"
        | "enchantments"
        | "arcana";
      id: string;
    }>
  }
  ```
- **Validation & Rate Limiting:**
  - Validate `targetLang` and `refs` (`1 <= refs.length <= 25`, valid `table`, non-empty alphanumeric/UUID/integer `id`); return `400` on invalid input.
  - Rate-limit by client IP (`cf-connecting-ip` / `x-forwarded-for`, max `30` requests / `10` minutes per IP in worker memory → `429`).
- **Execution Flow:**
  1. Deduplicate `refs` by `table`, query authentic Vietnamese fields from Supabase (`hero_builds`: `title`, `note`; `hero_counters`: `note`; `site_updates`: `title`, `content`, `link_label` where `is_published = true`; plus catalog prose fallbacks `spells.description`, `enchantments.description`, `arcana.stats->>summary` when `i18n[targetLang]` lacks localized prose).
  2. Compute SHA-256 hex digest (`crypto.subtle.digest("SHA-256", ...)`) of each non-empty field string -> collect unique `(source_hash, source_text)` pairs.
  3. Batch-query `public.translation_cache` matching `.in("source_hash", hashes).eq("target_lang", targetLang)`.
  4. For cache misses only: if `process.env.GEMINI_API_KEY` is present, send **one** batched JSON request (with `AbortSignal.timeout(8000)`) to Gemini REST API (`https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`, default `gemini-2.5-flash-lite`, passing `x-goog-api-key` header) instructing Arena of Valor domain preservation; validate returned JSON keys against requested hashes cleanly.
  5. If `process.env.SUPABASE_SERVICE_ROLE_KEY` is set, upsert newly translated pairs into `public.translation_cache` (`onConflict: "source_hash,target_lang"`).
  6. Return HTTP `200` `{ translations: Record<string, Record<string, string>>, fallback?: boolean }` mapped by `${table}:${id}` → `{ field: translatedText }`. Notice `hero_counters` rows lacking an `id` column today must select `id` (`migrations/004_create_hero_counters.sql` has `id bigint` PK!).
- **Client Hook (`useDynamicTranslations`):**
  - Deduplicates and caches translated `${table}:${id}` records per session in `LocaleProvider` memory so re-visiting heroes/modals does not re-request `/api/translate`.
  - Shows original Vietnamese immediately while translation is pending or when `fallback: true`, preventing layout shift or blank flashes.

### 5.5 Language Switcher UI (`SiteHeader.tsx` + `LanguageSwitcher.tsx`)
- Positioned immediately to the **right** of the Light/Dark toggle inside `<div className="flex items-center gap-1.5 sm:gap-2 shrink-0">`: `[🔔] [🌙] [🌐 VI]`.
- Compact code badges on trigger (`VI`, `EN`, `TH`, `繁`, `JP`, `ES`) alongside inline SVG `GlobeIcon` (`14px`) to stay compact on `390px` mobile.
- Mobile `390px` fit adjustments in [SiteHeader.tsx](file:///E:/Projects/aov-wiki/src/components/layout/SiteHeader.tsx): change `gap-4` → `gap-2 sm:gap-4`, theme button padding `w-7 sm:w-auto sm:px-2.5` (icon-only below `640px`), nav item padding `px-1.5 sm:px-3`, ensuring `NAMLAV` + `Liên Quân` + `Khắc chế` + `Music` + `[🔔] [🌙] [🌐 VI]` fit cleanly without horizontal clipping at `390px`.
- Dropdown (`popover="auto"`, width `~176px`, positioned below right-aligned trigger, flat `10px` surface with `--shadow-popover` and `--border-default`) renders all 6 languages in their native scripts (`Tiếng Việt`, `English`, `ภาษาไทย`, `繁體中文`, `日本語`, `Español`), highlighting current selection with `--brand-100` / `--brand-ink` + `CheckIcon`.

### 5.6 Phased Implementation Inside This Project
- **Phase 1 (Core i18n Platform + UI + Auto-Translate Engine):**
  - `migrations/008_add_i18n_and_translation_cache.sql` (schema + RLS).
  - `LocaleProvider`, 6-language UI/taxonomy message bundles (`vi`, `en`, `th`, `zh-TW`, `ja`, `es`), `LanguageSwitcher` in `SiteHeader`, `POST /api/translate` + `useDynamicTranslations` + unit tests, localize all UI components, structured catalog subtitles, and multilingual search filters.
- **Phase 2 (Curated 6-Language Game Catalog Baseline — `migrations/009_seed_catalog_i18n.sql`):**
  - Author a curated SQL migration populating official `i18n` JSONB names (plus localized prose `description`/`summary` where available) across all ~370 active Supabase catalog rows (`heroes`, `items`, `arcana`, `enchantments`, `spells`), editable anytime in Supabase Table Editor.
  - Regional naming policy (Confirmed by user): use **full native script** (`ภาษาไทย` for RoV Thailand, `繁體中文` for Taiwan, `日本語` for Japan, `Español` for Spanish) for released items/heroes/arcana/enchantments/spells; for newer heroes/reworks not released on `ja`/`es`/`th`, fall back to the **official English AoV name** (or corresponding Honor of Kings international name when no AoV release exists).
  - Automated coverage verification confirms every active catalog slug in Supabase has `en` plus all regional or documented English/HoK fallback entries cleanly populated across all 5 non-Vietnamese locales.

## 6. Builder Notes & Deployment Secrets
- Add `GEMINI_API_KEY` (and optional `GEMINI_MODEL`, default `gemini-2.5-flash-lite`) plus `SUPABASE_SERVICE_ROLE_KEY` via `.dev.vars` locally and `wrangler secret put` in Cloudflare Workers production.
- Add script-safe Thai / Traditional Chinese / Japanese font stack fallbacks (`Noto Sans Thai`, `Noto Sans TC`, `Noto Sans JP`, system-ui) alongside `Be Vietnam Pro` in [layout.tsx](file:///E:/Projects/aov-wiki/src/app/layout.tsx) / [globals.css](file:///E:/Projects/aov-wiki/src/app/globals.css) if needed for consistent glyph rendering without bloating Vietnamese load time (loaded lazily / unicode-range by Google Fonts or OS native fallback).

## 7. Calls Settled During Builder Review
- **Structured vs. static subtitles:** `heroes` role labels, `items` category + gold price, `arcana` color/tier, and `spells` cooldown labels are computed dynamically from numeric/enum DB columns + UI `Messages` rather than duplicated inside `i18n jsonb` (avoids stale price/role text).
- **Catalog prose fallback:** `POST /api/translate` also accepts `spells`, `enchantments`, and `arcana` record refs so any ability/stat prose lacking a manual entry in `i18n jsonb` translates automatically via Gemini + `translation_cache`.
- **Locale Hydration Pattern:** Server-rendered static HTML always uses `"vi"` and hydrates `localStorage["namlav-locale"]` safely via `requestAnimationFrame` in `LocaleProvider`, preserving Static ISR (`revalidate = 300`) on `/` and `0` React 19 ESLint hook errors.
