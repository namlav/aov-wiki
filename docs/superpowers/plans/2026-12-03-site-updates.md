# Site Updates Notification Dialog Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a reusable bell notification button beside the theme toggle in `SiteHeader` across all AOV Wiki pages that opens a native accessible `<dialog>` displaying Supabase-managed site updates and changelog history.

**Architecture:** `migrations/007_create_site_updates.sql` creates `public.site_updates` with RLS public `SELECT` on `is_published = true` and 3 initial entries. A pure formatter module (`src/lib/site-updates-format.ts`) normalizes rows, formats dates (`DD/MM/YYYY`), and sanitizes links, backing a 60s cached loader (`src/lib/site-updates.ts`) served by `GET /api/updates` and consumed inside `SiteHeader` via a native `<dialog>` component (`src/components/layout/UpdatesDialog.tsx`).

**Tech Stack:** Next.js 16 (App Router) · React 19 · Tailwind CSS v4 · Supabase Postgres · Native `<dialog>` (`closedby="any"` + Safari fallback) · Node built-in test runner (`node --test`).

**Spec:** [docs/superpowers/specs/2026-12-03-site-updates-design.md](file:///E:/Projects/aov-wiki/docs/superpowers/specs/2026-12-03-site-updates-design.md)

## Global Constraints
- `AGENTS.md`: Preserve Static ISR (`revalidate = 300`) on `/`; no `&&` on Windows PowerShell (`;` instead); build with `node ./node_modules/next/dist/bin/next build`; `impeccable detect --json` `0` new warnings; desktop (`1440×900`) and mobile (`390×844`) `broken=0` and `scrollWidth <= innerWidth`.
- `DESIGN.md`: Emerald Liquid Glass tokens, `--brand-ink` dark-mode ink contrast, flat `10px` cards without nested borders, `tabular-nums`, inline SVG icons only (no Unicode emojis), `<input type="text">` rule if inputs exist.
- `modern-web-guidance` (`dialog`, `light-dismiss-a-dialog`, `prevent-page-scroll-under-modal-dialog`): open modal with `showModal()`; no `role="dialog"`, no `aria-modal`, no custom `Esc` handler, no root `overflow: hidden` / `position: fixed`; scope display with `open:` (`dialog[open]`); set `closedby="any"` + `pointerdown`/`pointerup` bounding-rect fallback when `!("closedBy" in HTMLDialogElement.prototype)`; set `overscroll-behavior: contain` on `dialog:modal` and `overflow: hidden; overscroll-behavior: contain;` on `dialog::backdrop`.

## Review Focus
1. Missing `public.site_updates` table before SQL migration is executed → `loadSiteUpdates()` and `GET /api/updates` MUST return `[]` / `{ updates: [] }` cleanly with HTTP `200` (no 500 error or broken `SiteHeader`).
2. Unsafe `link_url` values entered in Supabase (e.g., `javascript:alert(1)`, `data:text/html`, whitespace) → `normalizeSiteUpdates()` MUST drop unsafe protocols and only keep internal `/...` paths or `https://` / `http://` URLs.
3. Blank `title`/`content` or unexpected `category` strings → rows with empty `title` or `content` are skipped; unknown categories fall back cleanly to `"other"` (`Cập nhật`).
4. Restricted `localStorage` (private browsing / storage blocked / non-numeric garbage) → `UpdatesDialog` and `SiteHeader` MUST fail safely inside `try/catch` without throwing or showing NaN unread badges.
5. Safari light-dismiss (`closedby` unsupported) when dragging text selection from inside the dialog onto the backdrop → fallback listener MUST track both `pointerdown` and `pointerup` outside `dialog.getBoundingClientRect()` so text selection drags do not accidentally dismiss.

---

### Task 1: Supabase Migration & Seed (`migrations/007_create_site_updates.sql`)

**Files:**
- Create: `migrations/007_create_site_updates.sql`

**Interfaces:**
- Produces Supabase table `public.site_updates(id, title, content, category, link_url, link_label, published_at, is_published)` with public `SELECT` policy (`is_published = true`).

- [ ] **Step 1: Write `migrations/007_create_site_updates.sql`**
  - Create table `if not exists public.site_updates` with `category check (category in ('build', 'item', 'counter', 'feature', 'fix', 'other'))`, `is_published boolean not null default true`, `published_at timestamptz not null default now()`.
  - Add descending index `idx_site_updates_published` on `(is_published, published_at desc, id desc)`.
  - Enable RLS and recreate idempotent `"Allow public read site_updates"` policy (`for select to anon, authenticated using (is_published = true)`).
  - Seed `3` real changelog entries (`Build khuyên dùng`, `Khắc chế tướng 5 đường`, `Thanh điều hướng & trang /build`) guarded with `where not exists (select 1 from public.site_updates where title = v.title)` so re-running the migration never creates duplicate rows.

- [ ] **Step 2: Verify SQL structure statically**
  - Run `Select-String -Path migrations\007_create_site_updates.sql -Pattern "row level security|if not exists|not exists"` and inspect output.
  - Expected: matches RLS enablement, idempotent DDL, and idempotent insert guard.

- [ ] **Step 3: Commit**
  - `git add migrations/007_create_site_updates.sql ; git commit -m "feat(db): add site_updates table migration and initial changelog"`

---

### Task 2: Pure Formatter, Cached Loader, and `GET /api/updates` (TDD)

**Files:**
- Test: `tests/site-updates.test.mjs`
- Create: `src/lib/site-updates-format.ts`
- Create: `src/lib/site-updates.ts`
- Create: `src/app/api/updates/route.ts`

**Interfaces:**
- `SiteUpdateCategory = "build" | "item" | "counter" | "feature" | "fix" | "other"`
- `SiteUpdateItem`: `{ id: number; title: string; content: string; category: SiteUpdateCategory; categoryLabel: string; linkUrl: string | null; linkLabel: string; publishedAt: string; dateLabel: string }`
- `UPDATE_CATEGORY_LABELS: Record<SiteUpdateCategory, string>`
- `normalizeSiteUpdates(rows: RawSiteUpdateRow[] | null | undefined, limit?: number): SiteUpdateItem[]`
- `loadSiteUpdates(): Promise<SiteUpdateItem[]>` (`unstable_cache`, 60s)
- `GET /api/updates` → `200` JSON `{ updates: SiteUpdateItem[] }` with `Cache-Control: public, s-maxage=60, stale-while-revalidate=300`

- [ ] **Step 1: Write failing unit tests in `tests/site-updates.test.mjs`**
  - Keep pure test target `../src/lib/site-updates-format.ts` free of external extensionless imports so `node --test` runs natively without extra loaders.
  - Test cases (covering Review Focus #1–#3):
    1. `null`, `undefined`, or `[]` returns `[]`.
    2. Filters out `is_published: false`, blank `title`, or blank `content`; caps to `limit` (default `30`).
    3. Sanitizes `link_url`: preserves `/build/hayate` and `https://namlav.me/...`, rejects `javascript:alert(1)` / `data:text/html` / empty strings (`linkUrl: null`), defaults blank `link_label` to `"Xem ngay"`.
    4. Maps known categories (`build`, `item`, `counter`, `feature`, `fix`) and falls back unknown categories to `"other"` (`Cập nhật`); formats `published_at` ISO timestamp into `DD/MM/YYYY` in `Asia/Ho_Chi_Minh`.

- [ ] **Step 2: Run test to verify RED**
  - Run: `node --test tests/site-updates.test.mjs`
  - Expected: FAIL (`ERR_MODULE_NOT_FOUND` for `site-updates-format.ts`).

- [ ] **Step 3: Implement `src/lib/site-updates-format.ts`, `src/lib/site-updates.ts`, and `src/app/api/updates/route.ts`**
  - `site-updates-format.ts`: export types, `UPDATE_CATEGORY_LABELS`, safe `sanitizeUpdateLink`, `formatVietnamDate`, and `normalizeSiteUpdates`.
  - `site-updates.ts`: query `public.site_updates` (`select("id, title, content, category, link_url, link_label, published_at, is_published").eq("is_published", true).order("published_at", { ascending: false }).order("id", { ascending: false }).limit(30)`), catch/return `[]` if Supabase unavailable or table missing (`error`), wrap in `unstable_cache(..., ["site-updates-v1"], { revalidate: 60 })`.
  - `src/app/api/updates/route.ts`: export `async function GET()` returning `NextResponse.json({ updates }, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } })`.

- [ ] **Step 4: Run tests & TypeScript check to verify GREEN**
  - Run: `node --test tests/site-updates.test.mjs ; node ./node_modules/typescript/bin/tsc --noEmit --incremental false`
  - Expected: 4/4 tests PASS and 0 TypeScript errors.

- [ ] **Step 5: Commit**
  - `git add tests/site-updates.test.mjs src/lib/site-updates-format.ts src/lib/site-updates.ts src/app/api/updates/route.ts ; git commit -m "feat(updates): add site updates normalizer, cached loader, and GET /api/updates"`

---

### Task 3: `BellIcon`, Dialog CSS, `UpdatesDialog`, and `SiteHeader` Integration

**Files:**
- Modify: `src/components/Icons.tsx` (add `BellIcon`)
- Modify: `src/app/globals.css` (add `dialog:modal` and `dialog::backdrop` scroll containment & backdrop rules)
- Create: `src/components/layout/UpdatesDialog.tsx`
- Modify: `src/components/layout/SiteHeader.tsx`

**Interfaces:**
- `BellIcon({ className = "w-4 h-4" }: IconProps)` in `src/components/Icons.tsx`
- `UpdatesDialog({ updates, loading, error, lastSeenBeforeOpen }: UpdatesDialogProps)` rendered inside `SiteHeader` (or controlled via `dialogRef` passed cleanly from `SiteHeader`)

- [ ] **Step 1: Add `BellIcon` to `src/components/Icons.tsx` and dialog CSS to `src/app/globals.css`**
  - Add clean inline SVG `BellIcon` matching `SunIcon`/`MoonIcon` stroke width (`1.7`).
  - Add in `src/app/globals.css`:
    ```css
    dialog:modal {
    	overscroll-behavior: contain;
    }

    dialog::backdrop {
    	background: rgba(10, 20, 15, 0.56);
    	backdrop-filter: blur(3px);
    	overflow: hidden;
    	overscroll-behavior: contain;
    }
    ```

- [ ] **Step 2: Create `src/components/layout/UpdatesDialog.tsx`**
  - Renders `<dialog ref={dialogRef} aria-labelledby="updates-dialog-title" {...({ closedby: "any" } as Record<string, string>)} className="m-auto w-[calc(100%-24px)] max-w-[540px] max-h-[82vh] p-0 rounded-[10px] border border-[var(--border-default)] bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-[var(--shadow-popover)] open:flex open:flex-col">` (remember: never `display: flex` without `open:`, never `role="dialog"`, never `aria-modal`, never custom `Esc`).
  - Header bar: `<h2 id="updates-dialog-title">` (wait: per `modern-web-guidance` `dialog` guide rule "use one consistent heading level for dialog titles; use a level-1 heading for the main heading in modal dialogs, as it's the first heading in scope" — use `<h1 id="updates-dialog-title" className="text-base font-extrabold ...">Cập nhật mới nhất</h1>`) + visible close `<button type="button" autoFocus onClick={onClose} aria-label="Đóng hộp thoại cập nhật"><CloseIcon /></button>`.
  - Register Safari fallback in `useEffect` when `!("closedBy" in HTMLDialogElement.prototype)`: `pointerdown` + `pointerup` outside `dialog.getBoundingClientRect()` closes the dialog safely without dismissing text drags.
  - Scrollable body (`overflow-y-auto divide-y divide-[var(--border-default)]`): renders loading state, empty fallback (*"Chưa có thông báo cập nhật nào."*), or list of updates showing category pill, `dateLabel` (`tabular-nums`), `"Mới"` pill (`id > lastSeenBeforeOpen`), title, multi-line content (`whitespace-pre-line`), and internal `<Link>` or safe external `<a target="_blank" rel="noopener noreferrer">` closing dialog on internal click.

- [ ] **Step 3: Wire `SiteHeader.tsx` with `BellIcon`, unread dot, `localStorage`, `fetch("/api/updates")`, and `UpdatesDialog`**
  - On mount: safely read `namlav-last-seen-update` from `localStorage` (`try/catch`, validate non-negative finite integer); fetch `/api/updates`, cache list in state; compute `hasUnread = updates.length > 0 && updates[0].id > lastSeenId`.
  - Add bell button right before the theme toggle button inside `<div className="flex items-center gap-2 shrink-0">` (`h-7 px-2.5` or `w-7 h-7` pill matching theme toggle height, `aria-label="Xem thông báo cập nhật"`), with a small `bg-rose-500` unread dot (`aria-hidden="true"`) when `hasUnread`.
  - Clicking the bell button captures `lastSeenBeforeOpen = lastSeenId`, calls `dialogRef.current?.showModal()`, updates `lastSeenId` + writes `String(updates[0].id)` to `localStorage` (inside `try/catch`). If `updates.length === 0`, triggers a fresh `/api/updates` check on open.

- [ ] **Step 4: Run full verification suite**
  - `node --test tests/site-updates.test.mjs tests/build-resolver.test.mjs` → all pass.
  - `C:\Users\lavan\.gemini\skills\impeccable\scripts\impeccable.cmd detect --json src/components/layout/SiteHeader.tsx src/components/layout/UpdatesDialog.tsx src/components/Icons.tsx` → `0` new warnings.
  - `node ./node_modules/next/dist/bin/next build` → `0` errors (`○ /` Static `5m`, `/api/updates` present).
  - Live browser verification on `next start` (desktop `1440×900` Light/Dark + mobile `390×844`):
    - `GET /api/updates` returns HTTP `200` JSON.
    - Clicking the bell button opens `dialog[open]` across `/` and `/counter`, renders updates cleanly in light/dark mode and mobile `390px` (`scrollWidth <= 390`, `broken=0`), and clicking backdrop / close button dismisses cleanly.

- [ ] **Step 5: Commit on `dev`**
  - `git add src/components/Icons.tsx src/app/globals.css src/components/layout/UpdatesDialog.tsx src/components/layout/SiteHeader.tsx ; git commit -m "feat(ui): add header notification bell and updates dialog"`
