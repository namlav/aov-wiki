# Hero Build Recommendation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver recommended Hero Builds (`6 items`, `3+2 enchantments`, `3 arcana groups`, `1 spell`) inline on Home `/` (`tab Liên Quân`) and on a dedicated `/build/[slug]` page linked from `/counter`, backed by a single flat Supabase table `public.hero_builds` with 5 verified sample heroes.

**Architecture:** One flat Supabase table `public.hero_builds` (FKs to all 5 catalog tables) feeds a pure build-resolver module shared by Home ISR (`loadAovPortalData`, `revalidate = 300`) and the dynamic `/build/[slug]` loader (`unstable_cache`, `revalidate = 60`). Both surfaces render one reusable `HeroBuildCard` component in `inline` or `page` mode, and `/counter` links directly to `/build/[slug]` on both active enemies and suggested counters.

**Tech Stack:** Next.js 16 (App Router) · React 19 · Tailwind CSS v4 · Supabase Postgres (`@supabase/supabase-js`) · Cloudflare R2 (`buildR2Url`) · `@opennextjs/cloudflare` · Node built-in test runner (`node --test`).

**Spec:** [docs/superpowers/specs/2026-12-02-hero-build-design.md](file:///E:/Projects/aov-wiki/docs/superpowers/specs/2026-12-02-hero-build-design.md)

## Global Constraints

- Home `/` (`src/app/page.tsx`) MUST remain `export const revalidate = 300` (`○ (Static)`); read `?cat=` and `?hero=` client-side only in `NamlavPortal.tsx`.
- Dedicated `/build/[slug]` queries MUST be wrapped in `unstable_cache(..., { revalidate: 60 })`; unknown slugs call `notFound()`.
- Zero static media files in `public/` (`public/_headers` only); every hero/item/arcana/enchantment/spell/logo image uses `buildR2Url(icon_path)` (`https://cdn.namlav.me`).
- Preserve `DESIGN.md` rules: `Be Vietnam Pro`, flat `rounded-[10px]` cards with 1px hairline borders (never nested bordered cards), `--brand-ink` dark-mode accent text, `<input type="text">` + single `CloseIcon` (never `type="search"`), inline SVG icons (zero Unicode emojis), zero fabricated winrates/pickrates, and `scrollWidth <= innerWidth` at `390px` mobile & `1440px` desktop.
- RLS on `public.hero_builds` allows `SELECT` for `anon, authenticated` only; verified queries use real catalog column names (`heroes` has no `is_active`; `site_assets` uses `icon_path`).
- Windows PowerShell commands use `;` (never `&&`) and build via `node ./node_modules/next/dist/bin/next build`.

## Review Focus

1. **Missing `public.hero_builds` table before SQL is run:** When Supabase returns an error (`42P01`) for `hero_builds`, `loadAovPortalData()` and `loadHeroBuildPageData()` must still return normal catalog/hero data with empty builds (`[]`) rather than failing SSR -> pinned by `tests/build-resolver.test.ts` (`resolves empty map cleanly when build rows empty/null`) and Task 3 loader guards.
2. **Partial builds with fewer than 6 items or missing optional slots:** If a manually entered build leaves `item_4..item_6` or `sub_ench_2` null, `resolveHeroBuilds` must preserve exact non-null slot order (`slot: 1..6`) without throwing -> pinned by `tests/build-resolver.test.ts` (`resolves partial build skipping missing nullable slots`).
3. **Malformed or split-color `arcana_extra` JSONB:** Manual JSON entry on Supabase could pass invalid/negative entries or valid split-color entries (e.g., `[{"slug":"...","count":3}]`); `resolveHeroBuilds` must ignore invalid entries safely while summing total arcana level accurately (`sum(count) * tier`) -> pinned by `tests/build-resolver.test.ts` (`ignores malformed arcana_extra and sums valid split-color counts`).
4. **Unknown `/build/[slug]` route & empty build state:** Visiting `/build/non-existent` must return HTTP `404` (`notFound()`), while a valid hero with `0` builds (`erin`) renders cleanly with *"Build cho Erin đang được cập nhật"* -> pinned by Task 5 live `next start` check.
5. **Preset tab index reset when switching heroes:** Viewing preset `2` on Hero A then clicking Hero B (which only has 1 build) on Home `/` or `/build/[slug]` must reset `activeSlotIndex` to `0` (`slot_order` 1) instead of indexing undefined -> pinned by `HeroBuildCard` key/reset behavior tested in Task 4 & Task 5 browser check.

---

## File Structure

| File | Action | Responsibility |
| :--- | :--- | :--- |
| `supabase/005_create_hero_builds.sql` | Create | Idempotent unique slug indexes, `public.hero_builds` table + FKs + RLS, and 5 verified sample builds |
| `src/lib/aov-taxonomy.ts` | Modify | Add `slug: string` to `AovEntry` and export build domain types (`HeroBuild`, `BuildItemSlot`, `BuildArcanaSlot`, etc.) |
| `src/lib/build-resolver.ts` | Create | Pure TypeScript resolver converting raw Supabase build rows + catalog maps into `Record<string, HeroBuild[]>` |
| `tests/build-resolver.test.ts` | Create | Node built-in unit tests covering full builds, partial/null slots, invalid FKs, `arcana_extra`, and ordering |
| `src/lib/aov-data.ts` | Modify | Include `slug` on all `AovEntry` items, query `hero_builds`, return `buildsByHero` in `PortalData` |
| `src/lib/build-data.ts` | Create | Cached (`unstable_cache`, 60s) loader `loadHeroBuildPageData(slug)` for `/build/[slug]` |
| `src/components/build/HeroBuildCard.tsx` | Create | Reusable 4-section Build UI (`inline` for `/`, `page` for `/build/[slug]`) + preset tabs + empty/updating state |
| `src/components/home/CatalogBrowser.tsx` | Modify | Render `<HeroBuildCard variant="inline" />` when `selectedEntry.category === "heroes"` |
| `src/components/NamlavPortal.tsx` | Modify | Pass `buildsByHero`, support client-side `?hero=<slug>` activation preserving Static ISR `/` |
| `src/components/layout/SiteHeader.tsx` | Modify | Support `activeSection?: "wiki" | "counter" | "build"` so non-home pages route back to `/` cleanly |
| `src/components/build/BuildPageView.tsx` | Create | `/build/[slug]` client shell: `LiquidEmeraldStage` + `BrandLogo`, accent-insensitive hero switcher, `HeroBuildCard`, counter cross-link |
| `src/app/build/[slug]/page.tsx` | Create | Dynamic server route calling `loadHeroBuildPageData(slug)`, `notFound()`, and `generateMetadata` |
| `src/components/counter/CounterExplorer.tsx` | Modify | Add `<Link href="/build/${slug}">Xem Build</Link>` on active hero header (`vs`/`my`) and `#1..#3` counter cards |

---

### Task 1: Supabase Migration & 5 Verified Sample Builds

**Files:**
- Create: `E:\Projects\aov-wiki\supabase\005_create_hero_builds.sql`

**Interfaces:**
- Produces: SQL table `public.hero_builds` (`hero_slug`, `slot_order`, `title`, `lane`, `item_1..6`, `main_ench_1..3`, `sub_ench_1..2`, `arcana_{red,purple,green}_{slug,count}`, `arcana_extra`, `spell_slug`, `note`, `created_at`, `updated_at`) with RLS `SELECT` policy for `anon, authenticated`.

- [ ] **Step 1: Verify all seed slugs against live Supabase REST API**

Run a one-line Python verification script against Supabase REST API confirming all 5 sample heroes (`hayate`, `florentino`, `ngo-khong`, `murad`, `zata`) and every referenced item, enchantment, arcana, and spell slug from Spec §5.3 exist (`0` missing).

- [ ] **Step 2: Write idempotent migration & seed SQL in `supabase/005_create_hero_builds.sql`**

Create `E:\Projects\aov-wiki\supabase\005_create_hero_builds.sql`:
- Add `create unique index if not exists` on `slug` for `heroes`, `items`, `enchantments`, `arcana`, `spells`.
- Create `public.hero_builds` matching Spec §5.2 columns, FK constraints, check constraints (`slot_order between 1 and 5`, `lane`, `arcana_*_count between 0 and 10`), `constraint hero_builds_unique_slot unique (hero_slug, slot_order)`, index `idx_hero_builds_hero_slot (hero_slug, slot_order asc)`.
- Enable RLS (`alter table public.hero_builds enable row level security;`) and create `SELECT` policy `"Allow public read hero_builds"` for `anon, authenticated` (`using (true)`).
- Insert the 5 sample builds (`hayate`, `florentino`, `ngo-khong`, `murad`, `zata`) using `ON CONFLICT (hero_slug, slot_order) DO UPDATE` so re-running is safe.

- [ ] **Step 3: Validate SQL structure statically**

Run: `python -c "from pathlib import Path; sql=Path('supabase/005_create_hero_builds.sql').read_text(encoding='utf-8'); assert 'enable row level security' in sql and 'hero_builds_unique_slot' in sql and sql.count('),') >= 4; print('SQL OK')"`
Expected: `SQL OK` with exit code `0`.

- [ ] **Step 4: Commit**

```powershell
git add supabase/005_create_hero_builds.sql ; git commit -m "feat(db): add hero_builds schema, RLS, and 5 verified sample builds"
```

---

### Task 2: Build Domain Types, Pure Resolver & Unit Tests

**Files:**
- Modify: `E:\Projects\aov-wiki\src\lib\aov-taxonomy.ts:1-20` (and append build interfaces at end of file)
- Create: `E:\Projects\aov-wiki\src\lib\build-resolver.ts`
- Create: `E:\Projects\aov-wiki\tests\build-resolver.test.ts`

**Interfaces:**
- Consumes: `AovLane`, `buildR2Url` from `src/lib/aov-taxonomy.ts`
- Produces:
  - `AovEntry` (with required `slug: string`)
  - `BuildCatalogItem`, `BuildItemSlot`, `BuildEnchantmentSlot`, `BuildArcanaSlot`, `BuildSpellInfo`, `HeroBuild` in `src/lib/aov-taxonomy.ts`
  - `RawHeroBuildRow`, `BuildLookupMaps`, `resolveHeroBuilds(rows: RawHeroBuildRow[], maps: BuildLookupMaps): Record<string, HeroBuild[]>` in `src/lib/build-resolver.ts` *(use relative import `./aov-taxonomy` so `node --test` resolves cleanly without custom loaders)*

- [ ] **Step 1: Add `slug: string` to `AovEntry` and export build types in `src/lib/aov-taxonomy.ts`**

Add `slug: string;` to `AovEntry` (`lines 8-18`) and append typed interfaces: `BuildCatalogItem`, `BuildItemSlot` (`slot: 1 | 2 | 3 | 4 | 5 | 6; item: BuildCatalogItem`), `BuildEnchantmentSlot` (`slug`, `name`, `faction`, `factionLabel`, `iconUrl`), `BuildArcanaSlot` (`color: "red" | "purple" | "green" | "extra"`, `slug`, `name`, `tier`, `count`, `iconUrl`), `BuildSpellInfo` (`slug`, `name`, `cooldown`, `description`, `iconUrl`), and `HeroBuild` (`id`, `heroSlug`, `slotOrder`, `title`, `lane: AovLane | null`, `items: BuildItemSlot[]`, `mainEnchantments: BuildEnchantmentSlot[]`, `subEnchantments: BuildEnchantmentSlot[]`, `arcana: BuildArcanaSlot[]`, `arcanaTotalLevel: number`, `spell: BuildSpellInfo | null`, `note: string | null`).

- [ ] **Step 2: Write failing unit tests in `tests/build-resolver.test.ts`**

```ts
import test from "node:test";
import assert from "node:assert/strict";
import { resolveHeroBuilds } from "../src/lib/build-resolver.ts";

// Cover:
// 1. Empty/null rows -> returns {}
// 2. Full 6-item, 3+2 enchantments, 3x10 tier-3 arcana, 1 spell -> arcanaTotalLevel === 90, ordered slot 1..6
// 3. Partial build with null item_4..item_6 & unknown FK slug -> skips nulls/unknowns cleanly
// 4. Malformed + valid split-color arcana_extra JSON -> ignores invalid entries, sums valid counts into arcanaTotalLevel
// 5. Multiple builds per hero -> sorted ascending by slotOrder
```

- [ ] **Step 3: Run tests to verify failure**

Run: `node --test tests/build-resolver.test.ts`
Expected: FAIL (`Cannot find module '../src/lib/build-resolver.ts'`).

- [ ] **Step 4: Implement `resolveHeroBuilds` in `src/lib/build-resolver.ts`**

Implement `RawHeroBuildRow`, `BuildLookupMaps`, and `resolveHeroBuilds(rows: RawHeroBuildRow[], maps: BuildLookupMaps): Record<string, HeroBuild[]>`:
- Preserve `slot` number (`1..6`) for each resolved `item_1..item_6`.
- Resolve `main_ench_1..3` and `sub_ench_1..2` from `maps.enchantments`.
- Resolve red/purple/green arcana + validate array elements in `arcana_extra` (`typeof slug === "string"`, finite integer `1 <= count <= 10`).
- Compute `arcanaTotalLevel = arcana.reduce((sum, a) => sum + a.count * (a.tier || 3), 0)`.
- Sort each hero's array by `slotOrder - other.slotOrder`.

- [ ] **Step 5: Run unit tests to verify pass**

Run: `node --test tests/build-resolver.test.ts`
Expected: PASS (5/5 tests green).

- [ ] **Step 6: Commit**

```powershell
git add src/lib/aov-taxonomy.ts src/lib/build-resolver.ts tests/build-resolver.test.ts ; git commit -m "feat(build): add HeroBuild types and tested pure build resolver"
```

---

### Task 3: Server Data Loaders & Caching (`aov-data.ts` & `build-data.ts`)

**Files:**
- Modify: `E:\Projects\aov-wiki\src\lib\aov-data.ts:15-233`
- Create: `E:\Projects\aov-wiki\src\lib\build-data.ts`

**Interfaces:**
- Consumes: `getSupabaseClient`, `buildR2Url`, `ROLE_LABELS`, `ITEM_CATEGORY_LABELS`, `FACTION_LABELS`, `HeroBuild`, `AovLane` (`aov-taxonomy.ts`), `resolveHeroBuilds` (`build-resolver.ts`)
- Produces:
  - Updated `PortalData` (`catalog`, `brandMedia`, `buildsByHero: Record<string, HeroBuild[]>`) from `loadAovPortalData()` in `src/lib/aov-data.ts`
  - `HeroBuildSummary` (`slug`, `name`, `role`, `roleLabel`, `iconUrl`), `HeroBuildPageData` (`hero`, `builds`, `allHeroes`, `countersByLane`, `siteLogoUrl`), and `loadHeroBuildPageData(slug: string): Promise<HeroBuildPageData | null>` in `src/lib/build-data.ts`

- [ ] **Step 1: Update `src/lib/aov-data.ts` to expose `slug` on `AovEntry` and fetch `hero_builds`**

- Add `slug: row.slug` to every mapped `AovEntry` (`heroes`, `items`, `arcana`, `enchantment`, `spells`) and `buildsByHero: {}` in empty fallback return.
- Append `supabase.from("hero_builds").select(...).order("slot_order", { ascending: true }).limit(1000)` inside the existing `Promise.all` (alongside `heroes`, `items`, `arcana`, `enchantments`, `spells`, `site_assets`).
- Build lookup maps from the already-fetched catalog rows and pass `buildsRes.data` (empty array if `buildsRes.error` when table isn't migrated yet) to `resolveHeroBuilds(...)`.

- [ ] **Step 2: Create cached loader `src/lib/build-data.ts`**

Implement `fetchBuildCatalogRaw()` wrapped in `unstable_cache(..., ["hero-build-catalog-v1"], { revalidate: 60 })`:
- Fetch `heroes`, `items`, `arcana`, `enchantments`, `spells`, `hero_builds` (gracefully returning `{}` if missing), `hero_counters` (optional summary of lanes where `target_hero_slug === slug`), and `site_assets` (`key = 'site_logo'`, selecting `key, icon_path`).
- Export `loadHeroBuildPageData(slug: string): Promise<HeroBuildPageData | null>` reading from the cached catalog and returning `null` if `slug` is not found in `heroes`.

- [ ] **Step 3: Verify TypeScript compilation**

Run: `node ./node_modules/typescript/bin/tsc --noEmit`
Expected: Exit code `0` (update any TypeScript call sites if needed before Task 4, or check if only `NamlavPortal` needs `buildsByHero` optional temporarily). *(Wait: keep `buildsByHero` defaulting cleanly in `NamlavPortal` in Task 4 — check `tsc --noEmit` succeeds cleanly right after updating `src/app/page.tsx` prop pass in Task 4, OR temporarily check only `aov-data.ts` / `build-data.ts` syntax cleanly.)*

- [ ] **Step 4: Commit**

```powershell
git add src/lib/aov-data.ts src/lib/build-data.ts ; git commit -m "feat(data): load hero_builds in portal loader and cached build-data loader"
```

---

### Task 4: Reusable `HeroBuildCard` & Home `/` Inline Integration

**Files:**
- Create: `E:\Projects\aov-wiki\src\components\build\HeroBuildCard.tsx`
- Modify: `E:\Projects\aov-wiki\src\components\home\CatalogBrowser.tsx:15-65,159-192`
- Modify: `E:\Projects\aov-wiki\src\components\NamlavPortal.tsx:23-60,185-225`
- Modify: `E:\Projects\aov-wiki\src\app\page.tsx:1-9`

**Interfaces:**
- Consumes: `HeroBuild`, `LANE_LABELS`, `ShareIcon`, `CheckIcon`, `CloseIcon`, `ExternalLinkIcon` (`Icons.tsx`)
- Produces: `<HeroBuildCard hero={{ slug, name, roleLabel, iconUrl }} builds={HeroBuild[]} variant="inline" | "page" onClose?: () => void />`

- [ ] **Step 1: Build `src/components/build/HeroBuildCard.tsx`**

Implement `<HeroBuildCard />` following `DESIGN.md`:
- Manage `activeIndex` state resetting cleanly whenever `hero.slug` changes (or pass `key={hero.slug}` / reset via effect) + `copied` share state (`navigator.clipboard.writeText`).
- Render header: R2 hero portrait, hero name (`font-extrabold`), role/lane pill (`bg-[var(--brand-soft)] text-[var(--brand-ink)]`), build preset tabs (`1`, `2`, ...) only when `builds.length > 1`, plus `Mở trang Build` (`<Link href={"/build/" + hero.slug}>`) + `onClose` when `variant === "inline"`, or `Chia sẻ Build` when `variant === "page"`.
- Render the 4 clean sections inside `--surface-subtle` blocks (zero nested card borders):
  1. **Trang bị:** `grid-cols-3 sm:grid-cols-6 gap-2.5` showing ordered slots `1..6` (`tabular-nums`), R2 icon (`rounded-lg`), item name (`line-clamp-2`).
  2. **Phù hiệu:** Main branch (`I — II — III` connected by hairline horizontal connectors) separated from Sub branch (`I`, `II`).
  3. **Bảng ngọc:** Badge displaying total `arcanaTotalLevel` (e.g. `90`) alongside Red / Purple / Green (+ extra) R2 icons, `×count` (`tabular-nums`), and names.
  4. **Phụ trợ & Ghi chú:** Spell R2 icon, name, cooldown label (`${cooldown}s`), plus optional 1-line `note`.
- When `builds.length === 0`, render a clean notice: `"Build cho ${hero.name} đang được cập nhật trên Supabase."`

- [ ] **Step 2: Wire `<HeroBuildCard variant="inline" />` into `CatalogBrowser.tsx`, `NamlavPortal.tsx`, and `src/app/page.tsx`**

- Pass `buildsByHero` from `loadAovPortalData()` in `src/app/page.tsx` -> `NamlavPortal` -> `CatalogBrowser`.
- In `NamlavPortal.tsx`: extend mount-only `useEffect` to read `new URLSearchParams(window.location.search).get("hero")`, locate the matching hero by `slug` in `catalog.heroes`, switch `activeTab`/`activeNav` to `"heroes"`, and set `selectedEntry` cleanly while keeping `src/app/page.tsx` Static ISR.
- In `CatalogBrowser.tsx`: when `selectedEntry?.category === "heroes"`, render `<HeroBuildCard hero={{ slug: selectedEntry.slug, name: selectedEntry.name, roleLabel: selectedEntry.sub || "Tướng", iconUrl: selectedEntry.image }} builds={buildsByHero[selectedEntry.slug] ?? []} variant="inline" onClose={() => onSelectEntry(null)} />` in place of the short hero box. Non-hero categories keep the existing compact inspector.

- [ ] **Step 3: Run `impeccable detect --json` and `next build`**

Run:
- `& "C:\Users\lavan\.gemini\skills\impeccable\scripts\impeccable.cmd" detect --json src/components/build/HeroBuildCard.tsx src/components/home/CatalogBrowser.tsx src/components/NamlavPortal.tsx`
- `node ./node_modules/next/dist/bin/next build`
Expected: `impeccable` returns `[]` on `HeroBuildCard.tsx` (`0` new warnings on modified files) and `next build` exits `0` with `○ / (Static) 5m`.

- [ ] **Step 4: Commit**

```powershell
git add src/components/build/HeroBuildCard.tsx src/components/home/CatalogBrowser.tsx src/components/NamlavPortal.tsx src/app/page.tsx ; git commit -m "feat(home): display inline HeroBuildCard when selecting a hero"
```

---

### Task 5: Dedicated `/build/[slug]` Page, `SiteHeader` Update & `/counter` Links

**Files:**
- Modify: `E:\Projects\aov-wiki\src\components\layout\SiteHeader.tsx:7-85`
- Create: `E:\Projects\aov-wiki\src\components\build\BuildPageView.tsx`
- Create: `E:\Projects\aov-wiki\src\app\build\[slug]\page.tsx`
- Modify: `E:\Projects\aov-wiki\src\components\counter\CounterExplorer.tsx:520-685`

**Interfaces:**
- Consumes: `loadHeroBuildPageData`, `HeroBuildPageData` (`src/lib/build-data.ts`), `<HeroBuildCard variant="page" />`, `<LiquidEmeraldStage />`, `<BrandLogo />`, `normalizeVietnamese`
- Produces: Dynamic route `/build/[slug]` + `"Xem Build"` navigation links from `/counter`

- [ ] **Step 1: Update `SiteHeader.tsx` to support `activeSection?: "wiki" | "counter" | "build"`**

Keep `Liên Quân` highlighted when `activeSection === "wiki" || activeSection === "build"`, and route `NAMLAV`, `Liên Quân`, and `Music` back to `/`, `/`, `/#nhac` whenever `activeSection !== "wiki"` (fixing navigation on both `/counter` and `/build/[slug]`).

- [ ] **Step 2: Create `src/components/build/BuildPageView.tsx` and `src/app/build/[slug]/page.tsx`**

- `BuildPageView.tsx`:
  - Renders `<LiquidEmeraldStage as="section">` with top glass nav pill bar (`Tất cả`, `CATEGORY_META`, `Khắc chế`), `<BrandLogo src={data.siteLogoUrl} />`, breadcrumb `Trang chủ / Build tướng / ${data.hero.name}`, and `<input type="text">` quick hero-switcher (`normalizeVietnamese()` + single `CloseIcon` clear button + compact suggestion list linking `<Link href={"/build/" + h.slug}>`).
  - Main container renders `<HeroBuildCard hero={data.hero} builds={data.builds} variant="page" />` plus a clean cross-link strip to `/counter?lane=${lane}&enemy=${data.hero.slug}` if `data.countersByLane.length > 0` (so players can jump between Counter and Build seamlessly).
- `src/app/build/[slug]/page.tsx`:
  - Awaits `params: Promise<{ slug: string }>`, calls `loadHeroBuildPageData(slug)` + `notFound()` if `null`, exports `generateMetadata` (`Build ${data.hero.name} | AOV Wiki`), wraps `<SiteHeader activeSection="build" />`, `<BuildPageView data={data} />`, `<SiteFooter />`.

- [ ] **Step 3: Add `"Xem Build"` links on `/counter` (`CounterExplorer.tsx`)**

- In `mode === "vs"`: add `<Link href={"/build/" + activeTargetGroup.target.slug}>Xem Build</Link>` in the selected target header, and `<Link href={"/build/" + pick.hero.slug}>Xem Build</Link>` on each `#1..#3` counter card row (beside `"Xem kèo ..."`).
- In `mode === "my"`: add `<Link href={"/build/" + activeReverse.hero.slug}>Xem Build</Link>` in the selected hero header.

- [ ] **Step 4: Full Verification (`tsc`, unit tests, `impeccable`, `next build`, and live Chrome Desktop + Mobile)**

Run in sequence:
1. `node --test tests/build-resolver.test.ts` -> all unit tests pass.
2. `node ./node_modules/next/dist/bin/next build` -> exit code `0`, `/` stays `○ (Static) 5m`, `/build/[slug]` and `/counter` appear as `ƒ (Dynamic)`.
3. `& "C:\Users\lavan\.gemini\skills\impeccable\scripts\impeccable.cmd" detect --json src/components/build/HeroBuildCard.tsx src/components/build/BuildPageView.tsx src/app/build/[slug]/page.tsx src/components/layout/SiteHeader.tsx src/components/counter/CounterExplorer.tsx` -> `0` findings on new/modified components.
4. Launch `next start` briefly and verify via Python/Headless Chrome:
   - `/` (`1440×900` & `390×844`): click `Hayate` -> inline `HeroBuildCard` renders cleanly, `broken=0`, `scrollWidth <= innerWidth`; `/?hero=florentino#lookup` auto-opens Florentino build.
   - `/counter?lane=top&enemy=florentino`: `"Xem Build"` links exist for both Florentino and recommended counters, navigating to `/build/florentino` / `/build/murad`.
   - `/build/hayate` & `/build/erin` (`1440×900` light/dark & `390×844` mobile): `Hayate` renders full 6 items + 5 enchantments + 30 arcana (`90`) + `Thanh Tẩy`; `Erin` shows clean *"đang được cập nhật"* notice; `/build/not-a-hero` returns HTTP `404`.
   - Visually inspect screenshots with `read_file` before final report.

- [ ] **Step 5: Commit**

```powershell
git add src/components/layout/SiteHeader.tsx src/components/build/BuildPageView.tsx "src/app/build/[slug]/page.tsx" src/components/counter/CounterExplorer.tsx ; git commit -m "feat(build): add /build/[slug] route and Xem Build links on /counter"
```
