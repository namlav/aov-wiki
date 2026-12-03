# Multi-Language (i18n) System Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` (recommended) or `superpowers:executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a 6-language i18n system (`vi`, `en`, `th`, `zh-TW`, `ja`, `es`) to AOV Wiki with a header language selector next to the Light/Dark theme button, localized UI/taxonomy strings, localized game catalog names stored in Postgres `i18n` JSONB, and Gemini-powered permanent auto-translation (`POST /api/translate` + `public.translation_cache`) for dynamic Vietnamese notes, while keeping `/` Static ISR (`revalidate = 300`).

**Architecture:** Client-side `LocaleProvider` (`localStorage['namlav-locale']` + inline pre-hydration script + HTML `lang` attribute) selects the active locale in `0ms` using static 6-language UI/taxonomy dictionaries and server-loaded catalog `i18n` maps (`vi` default, fallback to `en` or Honor of Kings English equivalents for unlaunched regional servers). Dynamic Vietnamese prose (`hero_builds.note`, `hero_counters.note`, `site_updates.title/content/link_label`, and catalog prose without static `i18n` entries) is batch-translated on demand via `POST /api/translate` with DB reference verification, SHA-256 hash caching in `public.translation_cache`, and Gemini 2.5 Flash REST API fallback-safe translation.

**Tech Stack:** Next.js 16 (App Router, React 19, Tailwind CSS v4, `@opennextjs/cloudflare`), Supabase Postgres (`@supabase/supabase-js`), Gemini REST API (`GEMINI_API_KEY`), Node native `node --test`, Playwright browser verification.

**Spec:** [2026-12-03-multi-language-i18n-design.md](file:///E:/Projects/aov-wiki/docs/superpowers/specs/2026-12-03-multi-language-i18n-design.md)

## Global Constraints

- Do not break Static ISR (`export const revalidate = 300`) on `src/app/page.tsx` — never read `searchParams`, `cookies()`, or `headers()` in Home Server Components.
- Never hardcode secrets (`GEMINI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`) in code or scripts; read exclusively via `process.env`.
- Database query resilience: loaders selecting new `i18n` columns must tolerate Postgres `42703` (column does not yet exist before `008` is run in Supabase) via a fallback select without `i18n` so deploys never fail mid-migration.
- Single-role popover menu (`modern-web-guidance`): `LanguageSwitcher` uses native `popover="auto"` + `commandfor`/`command="toggle-popover"` (with React click fallback) and `role="menu"` / `role="menuitemradio"` / `aria-checked`, without conflicting explicit roles on `focusgroup` containers.
- Maintain UI quality rules in `DESIGN.md` & `AGENTS.md`: no `type="search"`, use `CloseIcon` clear button, inline SVGs only, no fake game stats, `impeccable detect --json` `0` warnings on UI changes, desktop (`1440×900`) and mobile (`390×844`) `broken=0` and `scrollWidth <= innerWidth`.
- On Windows PowerShell, chain commands with `;` (never `&&`) and build using `node ./node_modules/next/dist/bin/next build`.

## Review Focus

After completing Task 7 and before declaring done:
1. Verify `/` remains `○ (Static)` in `node ./node_modules/next/dist/bin/next build` output and TypeScript has `0` errors.
2. Verify all unit tests (`node --test tests/*.mjs`) pass cleanly.
3. Verify `POST /api/translate` rejects malformed payloads (`400`), non-existent `ref` entries (`400`), enforces IP rate limits (`429`), and returns valid JSON (`ok`, `translations`, `cached`, `translated`, `fallback`) even when `GEMINI_API_KEY` is unset (graceful Vietnamese fallback).
4. Verify header switcher UI, RTL/CJK/Thai/Japanese/Spanish text wrapping, multilingual search, build/counter notes translation, `impeccable detect --json`, and responsive desktop/mobile layout with zero broken images and zero horizontal overflow.

---

### Task 1: Schema Migration (`008_add_i18n_and_translation_cache.sql`) & Env Plumbing

**Files:**
- Create: `migrations/008_add_i18n_and_translation_cache.sql`
- Verify: `docs/superpowers/specs/2026-12-03-multi-language-i18n-design.md`, `.env.example` (if present — check first, do not create unnecessary files)

**Interfaces:**
- Tables altered: `public.heroes`, `public.items`, `public.arcana`, `public.enchantments`, `public.spells` — each gains `i18n jsonb not null default '{}'::jsonb`.
- Table created: `public.translation_cache (hash text not null, target_lang text not null, source_text text not null, translated_text text not null, ref_table text, ref_id text, created_at timestamptz not null default now(), primary key (hash, target_lang))` with RLS enabled and `SELECT` policy for `anon, authenticated`.

- [ ] **Step 1: Write idempotent migration `migrations/008_add_i18n_and_translation_cache.sql`**

Include:
1. `ALTER TABLE ... ADD COLUMN IF NOT EXISTS i18n jsonb NOT NULL DEFAULT '{}'::jsonb;` for `public.heroes`, `public.items`, `public.arcana`, `public.enchantments`, `public.spells`.
2. `CREATE TABLE IF NOT EXISTS public.translation_cache (...)` with `PRIMARY KEY (hash, target_lang)`, `CHECK (target_lang IN ('en', 'th', 'zh-TW', 'ja', 'es'))`, index on `(ref_table, ref_id)`, `ENABLE ROW LEVEL SECURITY`, and idempotent `DROP POLICY IF EXISTS` + `CREATE POLICY "Allow public read translation_cache" ON public.translation_cache FOR SELECT TO anon, authenticated USING (true);` (no public `INSERT`/`UPDATE`/`DELETE` policy — writes happen exclusively via `service_role`).

- [ ] **Step 2: Commit docs and migration `008`**

Run:
```powershell
git add docs/superpowers/specs/2026-12-03-multi-language-i18n-design.md docs/superpowers/plans/2026-12-03-multi-language-i18n.md migrations/008_add_i18n_and_translation_cache.sql; git commit -m "docs & db: add multi-language i18n spec, plan, and migration 008"
```
Expected: clean commit on `dev` containing only the spec, plan, and `migrations/008_add_i18n_and_translation_cache.sql`.

---

### Task 2: Pure i18n Core Helpers, 6 Locale Bundles & Unit Tests

**Files:**
- Create: `src/lib/i18n/core.ts` (zero runtime extensionless local imports so `node --test` runs directly in Node ESM/strip-types)
- Create: `src/lib/i18n/messages/vi.ts`
- Create: `src/lib/i18n/messages/en.ts`
- Create: `src/lib/i18n/messages/th.ts`
- Create: `src/lib/i18n/messages/zh-tw.ts`
- Create: `src/lib/i18n/messages/ja.ts`
- Create: `src/lib/i18n/messages/es.ts`
- Create: `src/lib/i18n/index.ts`
- Create: `tests/i18n-core.test.mjs`

**Interfaces (`src/lib/i18n/core.ts`):**
- `export const SUPPORTED_LOCALES = ["vi", "en", "th", "zh-TW", "ja", "es"] as const;`
- `export type Locale = (typeof SUPPORTED_LOCALES)[number];`
- `export type I18nNameMap = Partial<Record<Locale, string>>;`
- `export interface LocaleOption { code: Locale; label: string; nativeLabel: string; htmlLang: string; intlLocale: string; flagText?: string; }`
- `export function isLocale(value: unknown): value is Locale`
- `export function normalizeLocale(value: string | null | undefined): Locale`
- `export function resolveLocalizedName(viName: string, i18n: I18nNameMap | null | undefined, locale: Locale): string` — resolution order: `i18n[locale]` -> (if `locale !== 'vi' && locale !== 'zh-TW'` then `i18n.en`) -> `viName`. Also verify non-empty `.trim()`.
- `export function getSearchableNames(viName: string, i18n: I18nNameMap | null | undefined, normalizeFn: (v: string) => string): string` — joins distinct `viName` + all `i18n` values for multilingual search matching.
- `export function formatMessage(template: string, vars?: Record<string, string | number>): string`
- `export function formatLocalizedDate(isoDate: string, locale: Locale): string`
- `export function computeTranslationHash(text: string): Promise<string>` or sync/async helper (keep Web Crypto `crypto.subtle.digest` or pure helper in `translate-utils.ts`).

**Message dictionary structure (`Messages` type exported from `core.ts` or `types.ts`):**
Cover all visible UI strings across:
- Header (`navWiki`, `navCounter`, `navMusic`, `updatesBtn`, `themeDark`, `themeLight`, `langButtonAria`, `langMenuLabel`)
- `AovSectionNav` (`all`, `counter`, `builds`, `heroes`, `items`, `arcana`, `enchantment`, `spells`)
- `Hero` / `LiquidHero` (role tagline/titles, hero search placeholder, quick action labels, counter pills)
- `CatalogBrowser` (category titles/descriptions, search scopes, filter pills `all`, roles, item categories, arcana colors & tiers, enchantment factions, expand/collapse counts, empty state, detail modal labels + fallback badges, builds inside hero modal)
- `MusicCard`, `DonateCard`, `ContactCard`, `SiteFooter`, `UpdatesDialog` (including category badges & date formatting, contact validation & submit states)
- `Builds` (`BuildDirectoryView`, `BuildPageView`, `HeroBuildCard` — slot labels, enchantment main/sub, arcana red/purple/green, spell cooldown, lane labels, counter cross-link, copy/link feedback)
- `Counter` (`CounterExplorer`, `CounterSheetView`, `CounterShared` — mode tabs `vs` / `my` / `sheet`, lane filters, priority tiers 1/2/3, sort options, empty states, auto-translate status pill)

- [ ] **Step 1: Write failing tests in `tests/i18n-core.test.mjs`**

Test:
1. `isLocale` and `normalizeLocale` (`"en"`, `"zh-tw"` / `"zh-TW"` / `"zh-Hant"` mapping or exact matching, invalid fallback to `"vi"`).
2. `resolveLocalizedName`: exact locale hit (`th`, `zh-TW`, `ja`, `es`, `en`), fallback from unlaunched `ja`/`es`/`th` to `en`, fallback from `zh-TW` or missing `en` to `viName`, ignoring blank whitespace strings.
3. `getSearchableNames`: concatenates `viName` + all localized variants without duplicates so typing either native or English or Vietnamese finds the entry.
4. `formatMessage` interpolation (`"{count} tướng"`, `"{name} — {role}"`) and `formatLocalizedDate` formatting across all 6 locales.
5. Completeness check in test: import all 6 message bundles (`vi`, `en`, `th`, `zh-tw`, `ja`, `es`) or test via a key-parity test ensuring no locale is missing any key present in `vi.ts`! (Note: keep `vi.ts`..`es.ts` free of extensionless local value imports — use `import type` only so `node --test` loads them directly.)

- [ ] **Step 2: Run test to verify failure**

Run: `node --test tests/i18n-core.test.mjs`
Expected: FAIL (`Cannot find module '../src/lib/i18n/core.ts'`).

- [ ] **Step 3: Implement `src/lib/i18n/core.ts`, all 6 locale bundles (`vi.ts`, `en.ts`, `th.ts`, `zh-tw.ts`, `ja.ts`, `es.ts`), and `src/lib/i18n/index.ts`**

Make sure:
- All locale bundles satisfy `export const messages: Messages = { ... }` typed against `core.ts` via `import type`.
- Localized role/category/lane/priority/faction/arcana-color labels match official terminology (`Liên Quân Mobile` / `Arena of Valor` / `RoV` / `傳說對決` / `伝説対決` / `Arena of Valor`).
- Keep UI labels concise so buttons, pills, and floating glass nav tabs never wrap awkwardly on mobile or desktop.

- [ ] **Step 4: Run `tests/i18n-core.test.mjs` + TypeScript check**

Run: `node --test tests/i18n-core.test.mjs; npx tsc --noEmit`
Expected: PASS (`0` failures), key-parity check passes across all 6 languages, `tsc` passes (or check if `tsc --noEmit` is configured via `tsconfig.json`).

- [ ] **Step 5: Commit Task 2**

Run:
```powershell
git add src/lib/i18n tests/i18n-core.test.mjs; git commit -m "feat(i18n): add core locale helpers, 6 message bundles, and unit tests"
```

---

### Task 3: Server-Side Auto-Translation Cache, Ref Validation & `POST /api/translate`

**Files:**
- Modify: `src/lib/supabase.ts`
- Create: `src/lib/translate-utils.ts`
- Create: `src/app/api/translate/route.ts`
- Create: `tests/translate-utils.test.mjs`

**Interfaces:**
- `src/lib/supabase.ts`: keep `getSupabaseClient()`, add `getSupabaseServiceClient(): SupabaseClient | null` reading `NEXT_PUBLIC_SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`.
- `src/lib/translate-utils.ts` (zero extensionless local runtime imports):
  - `export type AllowedRefTable = "hero_builds" | "hero_counters" | "site_updates" | "spells" | "enchantments" | "arcana";`
  - `export interface TranslateItemInput { hash: string; text: string; refTable: AllowedRefTable; refId: string; }`
  - `export async function sha256Hex(text: string): Promise<string>` (uses `globalThis.crypto.subtle.digest("SHA-256", ...)`, compatible with both Node 25 & Cloudflare Workers).
  - `export function validateTranslateRequest(body: unknown): { ok: true; targetLang: Exclude<Locale, "vi">; items: TranslateItemInput[] } | { ok: false; error: string }` (max 30 items, text 1..1500 chars, valid `targetLang` in `en|th|zh-TW|ja|es`, non-empty `refId`, valid `refTable`, optional verify `hash` matches SHA-256 or recompute).
  - `export function buildGeminiTranslationPrompt(targetLang: Exclude<Locale, "vi">, items: Array<{ index: number; text: string }>): string` — instructs Gemini with official AoV/HoK terminology glossary guardrails and strict JSON array response matching exact `index` + `translated`.
  - `export function parseGeminiTranslationJson(rawText: string, expectedIndices: number[]): Map<number, string>` — strips markdown code fences if present, validates JSON array/object safely without crashing on partial/extra output.
  - `export function verifyDbSourceMatch(refTable: AllowedRefTable, row: Record<string, unknown> | null, text: string): boolean` — confirms `text.trim()` matches `note`, `title`/`content`/`link_label`, `description`, or `stats.summary` on the DB row so arbitrary non-catalog prose cannot be translated through the endpoint.

- [ ] **Step 1: Write failing tests in `tests/translate-utils.test.mjs`**

Test:
1. `sha256Hex` returns consistent lowercase 64-char hex digest.
2. `validateTranslateRequest`: rejects invalid `targetLang` (`"vi"`, `"fr"`), empty `items`, `> 30` items, text `> 1500` chars, invalid `refTable`, hash mismatch; accepts valid batch.
3. `verifyDbSourceMatch`: matches exact `hero_builds.note`, `hero_counters.note`, `site_updates` (`title`, `content`, `link_label`), `spells.description`, `enchantments.description`, `arcana.stats.summary`, and rejects unrelated arbitrary text (`"Write me a poem"`).
4. `parseGeminiTranslationJson`: parses clean JSON and markdown-fenced JSON, ignores unknown indices, rejects malformed JSON cleanly.

- [ ] **Step 2: Run test to verify failure**

Run: `node --test tests/translate-utils.test.mjs`
Expected: FAIL (`Cannot find module '../src/lib/translate-utils.ts'`).

- [ ] **Step 3: Implement `getSupabaseServiceClient` in `src/lib/supabase.ts` and helpers in `src/lib/translate-utils.ts`**

- [ ] **Step 4: Re-run `tests/translate-utils.test.mjs`**

Run: `node --test tests/translate-utils.test.mjs`
Expected: PASS.

- [ ] **Step 5: Implement `src/app/api/translate/route.ts`**

Requirements:
- IP rate limiter reusing pattern from `src/app/api/contact/route.ts` (`cf-connecting-ip` / `x-forwarded-for`, e.g., 30 req / minute per IP -> HTTP `429`).
- Parse & validate body via `validateTranslateRequest` -> HTTP `400` on invalid input.
- Recompute/verify `sha256Hex(item.text)`.
- Verify DB refs against Supabase (`getSupabaseClient()`) grouped by `refTable` in `IN (...)` batch queries (only 1 query per referenced table, not N+1!). Exclude items whose `refId` does not exist or `verifyDbSourceMatch(...)` fails — if ALL items fail verification or hash mismatch, return HTTP `400`.
- Query `public.translation_cache` for `(hash, target_lang)` hits.
- If cache misses remain and `process.env.GEMINI_API_KEY` is set:
  - Call `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}` with `AbortSignal.timeout(10000)` and `responseMimeType: "application/json"`.
  - Parse via `parseGeminiTranslationJson`.
  - Upsert valid newly translated rows into `public.translation_cache` using `getSupabaseServiceClient()` (if configured; non-fatal if service key omitted locally).
- Return `{ ok: true, translations: Record<string, string>, cached: number, translated: number, fallback: boolean }`. When `GEMINI_API_KEY` is absent or upstream errors/times out, return cache hits + original Vietnamese for misses with `fallback: true` (HTTP `200`, never crash client UI).

- [ ] **Step 6: Verify build + tests**

Run: `node --test tests/*.mjs; npx tsc --noEmit`
Expected: All tests PASS, `tsc` `0` errors.

- [ ] **Step 7: Commit Task 3**

Run:
```powershell
git add src/lib/supabase.ts src/lib/translate-utils.ts src/app/api/translate/route.ts tests/translate-utils.test.mjs; git commit -m "feat(i18n): add /api/translate with DB ref validation, cache, and Gemini fallback"
```

---

### Task 4: Data Loaders (`i18n` + Missing-Column Guard), `LocaleProvider` & Header `LanguageSwitcher`

**Files:**
- Modify: `src/lib/aov-taxonomy.ts`
- Modify: `src/lib/aov-data.ts`
- Modify: `src/lib/build-data.ts`
- Modify: `src/lib/counter-data.ts`
- Create: `src/components/i18n/LocaleProvider.tsx`
- Create: `src/components/layout/LanguageSwitcher.tsx`
- Modify: `src/components/Icons.tsx` (add clean inline SVG `GlobeIcon` + `CheckIcon` if missing)
- Modify: `src/app/layout.tsx` (wrap `{children}` in `<LocaleProvider>`, add pre-hydration `namlav-locale` script sets `document.documentElement.lang` & `dataset.locale`)
- Modify: `src/components/layout/SiteHeader.tsx` (place `<LanguageSwitcher />` directly to the right of the Light/Dark theme toggle button, localize header nav labels & updates button & aria-labels)
- Modify: `src/components/layout/AovSectionNav.tsx` (localize `Tất cả`, `Khắc chế`, `Builds`, and category tab labels using `useLocale()`)
- Modify: `src/components/layout/SiteFooter.tsx` (localize footer tagline/links using `useLocale()`)
- Modify: `src/components/layout/UpdatesDialog.tsx` (localize dialog header/empty/categories/dates + trigger client auto-translation of update `title`, `content`, `link_label` with `refTable: "site_updates"`, `refId: String(item.id)`)
- Modify: `src/app/globals.css` (add `@starting-style` / popover transitions and `[data-locale]` / popover focus/styling tokens if needed per `DESIGN.md`)

**Interfaces:**
- `src/lib/aov-taxonomy.ts`:
  - `AovEntry`: add optional fields `i18n?: I18nNameMap`, `description?: string | null`, `rawGroupKey?: string | null` (role / item category / arcana color / faction), `price?: number | null`, `cooldown?: number | null`. Keep `sub` & `name` intact as Vietnamese defaults for Static ISR SSR.
  - `HeroSummary`: add optional `i18n?: I18nNameMap`.
  - `CounterPick`: add optional `id?: string` (`hero_counters.id` UUID for `/api/translate` ref).
  - `BuildCatalogItem`, `BuildEnchantmentSlot`, `BuildArcanaSlot`, `BuildSpellInfo`: add optional `i18n?: I18nNameMap`, plus `cooldown?: number | null`, `description?: string | null`.
- `src/components/i18n/LocaleProvider.tsx`:
  - `LocaleProvider`: stores `locale: Locale` (default `"vi"`, syncs `localStorage.getItem("namlav-locale")`, `document.documentElement.lang`, `document.documentElement.dataset.locale`), exports `useLocale()` returning `{ locale, setLocale, t, messages }`, and `useTranslatedTexts(requests: Array<{ text: string | null | undefined; refTable: AllowedRefTable; refId: string }>)` hook that:
    - Immediately returns `{ translatedMap, pending }` where `vi` returns original strings with zero network calls.
    - Keeps an in-memory session cache `Map<string, string>` (`${locale}:${hash}`) across component mounts so switching pages or toggling tabs doesn't re-hit `/api/translate`.
    - Batches up to 30 uncached items per request to `POST /api/translate` and updates state cleanly when done (falls back cleanly to Vietnamese on error/offline).

- [ ] **Step 1: Extend `aov-taxonomy.ts` types and update `aov-data.ts`, `build-data.ts`, `counter-data.ts`**

Critical details:
1. In `aov-data.ts` and `counter-data.ts`, query `i18n` column on `heroes`, `items`, `arcana`, `enchantments`, `spells`, and `id` on `hero_counters`!
2. Wrap queries that select `i18n` in a tiny helper `selectWithI18nFallback(...)`: if Supabase returns `error?.code === "42703"` (undefined column `i18n` before SQL migration `008` is executed on remote DB), automatically retry the `.select(...)` without `i18n` so the site never throws a 500 error during rollout.
3. Bump `unstable_cache` key versions in `build-data.ts` (`["hero-build-catalog-v2"]`) and `counter-data.ts` (`["hero-counters-v2"]` or matching key) cleanly so updated `i18n`/`id` shapes aren't poisoned by older cached entries.

- [ ] **Step 2: Create `LocaleProvider.tsx`, `GlobeIcon` in `Icons.tsx`, and `LanguageSwitcher.tsx`**

Follow `modern-web-guidance` `menu` rules and `DESIGN.md`:
- Trigger `<button type="button">` sits directly to the right of the theme toggle inside the same right control group in `SiteHeader.tsx`, matching `h-7` compact glass pill sizing (`w-7 h-7 sm:w-auto sm:px-2.5` showing `<GlobeIcon />` + compact locale badge like `VI`/`EN`/`ไทย`/`繁中`/`JA`/`ES` on `sm:` and `aria-label` + `aria-expanded` / `popovertarget` / `commandfor`).
- Popover `<div id="lang-menu" popover="auto" role="menu" aria-label={...}>` renders immediately after trigger inside a relative wrapper, anchored below-right with `viewport`-safe positioning (`fixed` or CSS anchor / `right-0 mt-2`, fitting comfortably inside 390px mobile viewports).
- Displays all 6 languages cleanly with native script labels (`Tiếng Việt`, `English`, `ภาษาไทย`, `繁體中文`, `日本語`, `Español`), short code badge, active emerald checkmark, Esc/backdrop dismiss, keyboard ArrowUp/ArrowDown navigation, and zero horizontal overflow on 390px mobile.

- [ ] **Step 3: Wire `LocaleProvider` into `src/app/layout.tsx` and localize Header, Nav, Footer, UpdatesDialog**

Update:
- `src/app/layout.tsx`: wrap children in `<LocaleProvider>`, add pre-hydration locale script to set `document.documentElement.dataset.locale` and `lang` before paint, without touching hydration mismatch safety (`suppressHydrationWarning` stays on `<html>`).
- `src/components/layout/SiteHeader.tsx`: add `<LanguageSwitcher />` immediately to the right of the theme toggle button; localize nav links (`Liên Quân`, `Khắc chế`, `Music`), updates bell label, theme label (`Tối` / `Sáng`), and `aria-label`s. Preserve responsive spacing at `390px` so the right cluster never clips or wraps awkwardly (`gap-1 sm:gap-1.5`).
- `src/components/layout/AovSectionNav.tsx`, `SiteFooter.tsx`, `UpdatesDialog.tsx`: localize static labels + `UpdatesDialog` dynamic titles/contents/link labels via `useTranslatedTexts`.

- [ ] **Step 4: Run `npm`/Node checks + `next build`**

Run: `node --test tests/*.mjs; node ./node_modules/next/dist/bin/next build`
Expected: PASS; `/` remains `○ (Static)`.

- [ ] **Step 5: Commit Task 4**

Run:
```powershell
git add src/lib/aov-taxonomy.ts src/lib/aov-data.ts src/lib/build-data.ts src/lib/counter-data.ts src/components/Icons.tsx src/components/i18n/LocaleProvider.tsx src/components/layout src/app/layout.tsx src/app/globals.css; git commit -m "feat(i18n): add LocaleProvider, header LanguageSwitcher, i18n loaders, and localized shell"
```

---

### Task 5: Localize Home Portal (`/`), CatalogBrowser, Dynamic Subtitles & Multilingual Search

**Files:**
- Modify: `src/components/NamlavPortal.tsx`
- Modify: `src/components/home/LiquidHero.tsx`
- Modify: `src/components/home/CatalogBrowser.tsx`
- Modify: `src/components/home/MusicCard.tsx`
- Modify: `src/components/home/DonateCard.tsx`
- Modify: `src/components/home/ContactCard.tsx`

**Details:**
- `NamlavPortal.tsx`:
  - Search filtering uses `getSearchableNames(entry.name, entry.i18n, normalizeVietnamese)` PLUS lowercase non-Latin substring match (`toLocaleLowerCase()`) so searching `"Valhein"`, `"Van Helsing"`, `"ヴァルハイン"`, `"凡恩"`, `"แวน"`, or `"Van Heo"` finds the matching entry regardless of active UI language!
  - Localize `entry` display name (`resolveLocalizedName`) and compute structured subtitle dynamically per `locale` (`role`, `itemCategory + gold`, `arcanaColor + tier`, `faction`, `cooldown + "s"`) without hardcoding Vietnamese `"Miễn phí"` / `"vàng"` / `"Bậc III"` / `"Hồi chiêu 90s"` when another language is active.
- `CatalogBrowser.tsx`:
  - Localize section heading, subtitle, search input placeholder (still `<input type="text">` with `CloseIcon`), scope chips (`Tất cả`, categories), sub-filter chips (roles, item categories, arcana colors & tiers, factions), expand/collapse text, empty state, and entry detail modal (labels + localized builds list inside hero modal + auto-translate `spell`/`enchantment`/`arcana` Vietnamese descriptions & build notes via `useTranslatedTexts` when locale !== `vi`).
- `LiquidHero.tsx`, `MusicCard.tsx`, `DonateCard.tsx`, `ContactCard.tsx`:
  - Localize hero intro, hero CTA labels, quick counter badge, music card text, donate prompt, contact form labels/placeholders/client validation/success/error states. Keep API `/api/contact` server validation intact; map response/status gracefully in UI.

- [ ] **Step 1: Update `NamlavPortal.tsx` & `CatalogBrowser.tsx` for localized names, dynamic subtitles, multilingual search, and detail-modal note/prose translation**
- [ ] **Step 2: Localize `LiquidHero.tsx`, `MusicCard.tsx`, `DonateCard.tsx`, `ContactCard.tsx`**
- [ ] **Step 3: Build & run `impeccable detect --json` on modified UI files**

Run: `node --test tests/*.mjs; node ./node_modules/next/dist/bin/next build`
Plus run `impeccable detect --json` on `src/components/layout/SiteHeader.tsx`, `src/components/layout/LanguageSwitcher.tsx`, `src/components/home/*.tsx`, `src/components/NamlavPortal.tsx`.
Expected: `next build` passes (`/` stays `○ (Static)`), `0` new `impeccable` warnings.

- [ ] **Step 4: Commit Task 5**

Run:
```powershell
git add src/components/NamlavPortal.tsx src/components/home; git commit -m "feat(i18n): localize home portal, catalog search, subtitles, and interactive cards"
```

---

### Task 6: Localize Builds (`/build`, `/build/[slug]`) & Counter (`/counter`) + Full Browser Verification

**Files:**
- Modify: `src/components/build/BuildDirectoryView.tsx`
- Modify: `src/components/build/BuildPageView.tsx`
- Modify: `src/components/build/HeroBuildCard.tsx`
- Modify: `src/components/counter/CounterShared.tsx`
- Modify: `src/components/counter/CounterExplorer.tsx`
- Modify: `src/components/counter/CounterSheetView.tsx`

**Details:**
- `HeroBuildCard.tsx`:
  - Display localized hero/item/enchantment/arcana/spell names via `resolveLocalizedName(..., locale)`.
  - Display localized lane badges, build slot title fallback, section headers (Trang bị, Phù hiệu, Bảng ngọc, Phụ trợ, Ghi chú), enchantment main/sub labels, spell cooldown formatted per locale.
  - Note: Keep `build.title` if custom Vietnamese prose or localize default `"Build #1"` titles dynamically; call `useTranslatedTexts` on `hero_builds.note` (with `refTable: "hero_builds"`, `refId: build.id`) so new Vietnamese build notes auto-translate on first view and cache permanently!
- `BuildDirectoryView.tsx` & `BuildPageView.tsx`:
  - Localize directory headings, search placeholder, hero filter, empty build states, build count labels, and counter-lane cross-links. Batch `useTranslatedTexts` at the build list level when viewing `/build/[slug]` so N build notes become 1 `/api/translate` batch call.
- `CounterExplorer.tsx`, `CounterSheetView.tsx`, `CounterShared.tsx`:
  - Localize hero picker search across all 6 languages (`getSearchableNames`), lane names (`LANE_META`), counter modes (`Kèo đối đầu`, `Tướng bạn cầm`, `Bảng tổng hợp`), priority labels (`Ưu tiên 1/2/3`), empty states, tooltips, and note text (`refTable: "hero_counters"`, `refId: pick.id`).
  - Batch visible counter notes through `useTranslatedTexts` so `/counter` makes at most 1 batched call per uncached view.
  - Show a subtle, clean `Auto-translated` hint only when translated notes exist on non-Vietnamese locales, without cluttering cards.

- [ ] **Step 1: Localize `BuildDirectoryView.tsx`, `BuildPageView.tsx`, `HeroBuildCard.tsx`**
- [ ] **Step 2: Localize `CounterShared.tsx`, `CounterExplorer.tsx`, `CounterSheetView.tsx`**
- [ ] **Step 3: Run tests, TypeScript & production build, and `impeccable detect --json`**

Run:
```powershell
node --test tests/*.mjs; node ./node_modules/next/dist/bin/next build
```
Run `impeccable detect --json` on modified build/counter components.
Expected: `0` TypeScript/build errors, `/` is `○ (Static)`, `0` new `impeccable` warnings.

- [ ] **Step 4: Live Playwright + API verification against `next start`**

Start production server (`npx next start -p 3100` or check free port), then verify with a short verification check (do not write permanent test artifacts in repo):
1. `POST /api/translate` validation tests: invalid payload (`400`), bogus `refId` (`400`), rate limit exhaustion (`429`), valid payload fallback response (`200`).
2. Desktop (`1440×900`) & Mobile (`390×844`) across `/`, `/build`, `/build/valhein` (or live hero), `/counter`:
   - Click theme toggle neighbor `LanguageSwitcher` button -> verify all 6 options appear inside viewport with no clipping (`broken=0`, `scrollWidth <= innerWidth`).
   - Switch through `EN`, `TH`, `ZH-TW`, `JA`, `ES`, reload page -> verify `localStorage` persistence & `<html lang="...">` updates cleanly.
   - Verify search works with localized/English query on mobile and desktop.

- [ ] **Step 5: Commit Task 6**

Run:
```powershell
git add src/components/build src/components/counter; git commit -m "feat(i18n): localize builds and counter explorer with auto-translated matchup notes"
```

---

### Task 7: Author Official Multi-Language Seed (`migrations/009_seed_catalog_i18n.sql`) & Coverage Verification

**Files:**
- Create: `migrations/009_seed_catalog_i18n.sql`
- Create (optional temporary query or verification script in `scratch/`, NEVER leaving secrets in repo): verify 100% slug coverage against live catalog on Supabase before committing `009`.

**Details:**
- Export/list the exact current slugs and Vietnamese names from `heroes` (~120+ rows), `items` (~90+ rows), `arcana` (~30 rows), `enchantments` (~16 rows), and `spells` (~10 rows) from Supabase (public read-only anon key, or SQL export — zero hardcoded secrets in committed files).
- Curate official regional names for every slug across `en`, `th` (`ภาษาไทย`), `zh-TW` (`繁體中文`), `ja` (`日本語`), and `es` (`Español`):
  - For servers (`ja`, `es`, `th`) where a newer hero/item hasn't launched in that client, fallback cleanly to the official English AoV name (or Honor of Kings English name where AoV EN doesn't exist yet), matching user preference cleanly!
  - Generate idempotent `UPDATE public.<table> SET i18n = COALESCE(i18n, '{}'::jsonb) || '...'::jsonb WHERE slug = '...';` statements inside a transaction (`BEGIN; ... COMMIT;`).
- Validate SQL syntax, balanced quotes/JSON, and 100% slug coverage + key validation (`vi` omitted cleanly or optional since `name` column is `vi`; all 5 target keys `en`, `th`, `zh-TW`, `ja`, `es` populated with fallback).

- [ ] **Step 1: Fetch authoritative slug & Vietnamese name inventory from Supabase catalog tables**
- [ ] **Step 2: Author `migrations/009_seed_catalog_i18n.sql` covering 100% of `heroes`, `items`, `arcana`, `enchantments`, `spells`**
- [ ] **Step 3: Validate SQL & JSON structure + 100% slug coverage against Supabase inventory**

Run a one-shot verification script (in conversation scratch directory) checking every catalog slug exists in `009_seed_catalog_i18n.sql` with valid JSON for `en`, `th`, `zh-TW`, `ja`, `es` and zero syntax errors.
- [ ] **Step 4: Commit Task 7 and report SQL migrations + Cloudflare secrets instructions for deployment**

Run:
```powershell
git add migrations/009_seed_catalog_i18n.sql; git commit -m "db: seed official 6-language i18n catalog names in migration 009"
```

---

## Execution Handoff

Before starting implementation, note the runtime prerequisites needed for full live database + Gemini behavior (the app gracefully falls back before these are applied):
- Execute `migrations/008_add_i18n_and_translation_cache.sql` and `migrations/009_seed_catalog_i18n.sql` in Supabase SQL Editor.
- Set `GEMINI_API_KEY` and `SUPABASE_SERVICE_ROLE_KEY` in `.dev.vars` (local Worker dev) / `.env.local` (Next dev) and via `npx wrangler secret put` (Cloudflare Workers production).

Plan complete and saved to `docs/superpowers/plans/2026-12-03-multi-language-i18n.md`. Two execution options:

1. **Subagent-Driven (recommended)** — dispatch a fresh implementer subagent per task, review between tasks, fast & isolated context per task.
2. **Inline / Native** — execute tasks sequentially in the current session.

Which approach would you like to use?
