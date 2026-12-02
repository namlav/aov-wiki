---
name: NAMLAV — AoV Wiki
description: Crisp Vietnamese esports portal and creator hub built in structural grammar with Nam Lav emerald green.
colors:
  forest-slate: "#0e2318"
  forest-hover: "#143222"
  emerald-deep: "#0f6b35"
  emerald-primary: "#148040"
  emerald-interactive: "#16944b"
  emerald-tint: "#e6f6ec"
  emerald-hairline: "#c2e8d1"
  emerald-ink-dark: "#6ee7b7"
  sage-ground: "#eef2f0"
  pure-card: "#ffffff"
  subtle-surface: "#f5f8f6"
  hover-surface: "#ebf2ee"
  border-hairline: "#d7e0db"
  border-strong: "#bfcbc4"
  ink-primary: "#182620"
  ink-secondary: "#4d6056"
  ink-muted: "#5d7066"
  ink-on-brand: "#ffffff"
  ink-on-brand-muted: "#eefcf3"
  dark-ground: "#131816"
  dark-card: "#1b221f"
  dark-border: "#2d3933"
  error-light: "#b91c1c"
  error-dark: "#fca5a5"
typography:
  display:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "2.75rem"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 700
    lineHeight: 1.35
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 700
    lineHeight: 1.4
  body:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.35
rounded:
  sm: "6px"
  md: "8px"
  card: "10px"
  tile: "12px"
  pill: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "20px"
  xl: "24px"
components:
  button-primary:
    backgroundColor: "{colors.emerald-primary}"
    textColor: "{colors.ink-on-brand}"
    rounded: "{rounded.md}"
    padding: "0 20px"
    height: "40px"
  button-primary-hover:
    backgroundColor: "{colors.emerald-deep}"
  button-pill-search:
    backgroundColor: "{colors.emerald-primary}"
    textColor: "{colors.ink-on-brand}"
    rounded: "{rounded.pill}"
    padding: "0 20px"
    height: "40px"
  card-module:
    backgroundColor: "{colors.pure-card}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.card}"
    padding: "16px"
  shortcut-pill:
    backgroundColor: "{colors.pure-card}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.pill}"
    padding: "0 14px"
    height: "32px"
  input-field:
    backgroundColor: "{colors.subtle-surface}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.md}"
    padding: "0 12px"
    height: "36px"
---

# Design System: NAMLAV — AoV Wiki

## Overview

**Creative North Star: "The Emerald Arena Ledger"**

NAMLAV translates the high-velocity Vietnamese esports lookup clarity into a bright, unmistakable Emerald Green identity owned by Nam Lav (`namlav.me`). A commanding emerald hero band anchors brand recognition, instant search across 370 real Liên Quân Mobile assets, and all official creator channels on the first screen, opening immediately onto a disciplined two-column modular card deck over cool sage-tinted light gray.

The system explicitly rejects dark neon-glow link trees, glassmorphic chrome, nested card stacks, and fabricated game statistics. Every surface, border, and numeric count exists to accelerate recognition and action across both light (default) and dark themes.

**Key Characteristics:**
- High-contrast Emerald Green command header paired with flat, razor-sharp 1px bordered modular cards.
- Native Vietnamese geometric sans-serif (`Be Vietnam Pro`) across display, UI, and tabular asset counts.
- Real full-color WebP game artwork and verified Linkbio assets framed by calm, neutral containers.
- Dual light/dark theme tokens preserving >=4.5:1 text contrast on every surface, tab, and badge.

## Colors

The palette pairs a single committed esports Emerald Green accent with cool sage-tinted neutrals so colorful Liên Quân Mobile hero portraits and item icons remain legible without visual noise.

### Primary
- **Arena Emerald** (`emerald-primary`): Sweeping hero canvas, primary navigation bar, active filter chips, and primary submit/search buttons; passes WCAG AA (5.05:1) with pure white text.
- **Deep Forest Emerald** (`emerald-deep`): Hover and pressed states on emerald buttons, and high-contrast light-mode active tab ink.
- **Forest Slate** (`forest-slate`): Top 40px utility bar grounding the NAMLAV shield crest and section switcher.
- **Interactive Emerald** (`emerald-interactive`): Keyboard focus rings, active tab underlines, and hover borders on asset tiles.
- **Mint Signal Ink** (`emerald-ink-dark`): Active tab labels, badges, and status confirmation ink on dark-mode surfaces (`#1b221f` / `#152e20`).

### Neutral
- **Sage Alabaster** (`sage-ground`): Main light-mode page canvas providing subtle separation under pure white modular cards.
- **Pure Card White** (`pure-card`): Primary light-mode modular container and search pill surface.
- **Hairline Sage** (`border-hairline`): 1px structural dividers separating cards, tabs, and rows.
- **Forest Charcoal** (`ink-primary`) and **Muted Pine** (`ink-secondary` / `ink-muted`): Primary and secondary reading hierarchy on light surfaces.
- **Obsidian Pine** (`dark-ground` / `dark-card` / `dark-border`): Dark-mode canvas and modular surfaces avoiding cold blue-black defaults.

### Named Rules
**The Tinted-On-Brand Rule.** Secondary copy sitting on the emerald hero canvas uses green-tinted near-white (`#eefcf3`), never neutral gray.

**The Dual-Mode Accent Ink Rule.** Never reuse light-mode dark emerald (`#0f6b35`) as text on dark cards; route all active accent text through `--brand-ink` so dark mode flips to bright mint `#6ee7b7` (>=9:1 contrast).

## Typography

**Display Font:** Be Vietnam Pro (fallback: system-ui, sans-serif)
**Body Font:** Be Vietnam Pro (fallback: system-ui, sans-serif)

**Character:** A clean-terminal, Vietnamese-native geometric sans-serif whose diacritics align cleanly at dense 11px–14px UI sizes while holding bold architectural authority at 800 weight in the hero masthead.

### Hierarchy
- **Display** (800, 44px / 2.75rem, line-height 1.0, tracking -0.02em): Hero `NAMLAV` masthead beside the winged shield crest.
- **Headline** (700, 17px / 1.0625rem, line-height 1.35): Primary module headers (`Tra Cứu Nhanh Liên Quân Mobile`).
- **Title** (700, 14px / 0.875rem, line-height 1.4): Sidebar card titles (`Nghe Nhạc Nam Lav`, `DONATION HERE ^^`, `Contact Me`).
- **Body** (400–500, 14px / 0.875rem, line-height 1.5, measure 65ch max): Hero subtitle, inline asset descriptions, form inputs, and feedback copy.
- **Label** (600–700, 11px–13px, `tabular-nums`): Tab counts (`130`, `112`, `88`, `31`, `9`), asset grid names, role tags, and shortcut pills.

### Named Rules
**The Tabular Count Rule.** Every numeric count, gold price, and account number uses `font-variant-numeric: tabular-nums` so counts align cleanly across tabs and filters.

**The No-Kicker Rule.** Headings carry their own weight without uppercase eyebrow or kicker labels above them.

## Layout

Centered single-container esports portal (`max-width: 1140px`, `16px` horizontal padding). The vertical cadence stacks a 40px dark forest-slate utility bar (`SiteHeader`), the unified floating liquid-glass category pill bar (`AovSectionNav`, nested inside `LiquidEmeraldStage` with `pt-3`), a compact centered emerald hero (`BrandLogo` + heading), a responsive modular deck (2-column `1fr` + `328px` sidebar on `/`, focused single container on `/counter`, `/build`, `/build/[slug]`), and a single-row compact footer.

On narrow mobile viewports (`390px`), the two-column deck collapses cleanly into a single stack (`scrollWidth <= 390`, `overflow-x: clip`), top utility links remain single-line (`whitespace-nowrap`), and the 6-column asset grid adapts smoothly through 4 columns (`>=640px`) down to 3 columns (`<640px`).

## Elevation & Depth

Surfaces are flat by default and separated primarily by tonal contrast (`#eef2f0` ground vs `#ffffff` cards) and crisp 1px borders (`#d7e0db`). Shadows are reserved strictly for the elevated white pill search bar (`0 8px 24px rgba(10, 40, 22, 0.18)`), the live search dropdown popover (`0 12px 32px rgba(14, 35, 24, 0.16)`), and a hairline ambient lift on modular cards (`0 1px 2px rgba(14, 35, 24, 0.04)`).

### Named Rules
**The Flat-By-Default Rule.** Cards sit flat with 1px structural borders; depth never uses colored neon glows or hard offset shadows.

## Shapes

- **Modular cards:** Crisp 10px corners (`rounded-[10px]`) with 1px hairline borders.
- **Asset tiles:** Square `1:1` portraits with 12px corners (`rounded-xl`) framing real WebP icons cleanly.
- **Primary controls & inputs:** 8px corners (`rounded-lg`) for buttons, filter chips, and inputs.
- **Hero search & Linkbio shortcuts:** Full pill geometry (`9999px`) distinguishing primary navigation/action affordances inside the emerald hero band.
- **Brand Logo (`BrandLogo`):** Unified across every page as a full-bleed `56×56px` mobile / `64×64px` desktop (`w-14 h-14 sm:w-16 sm:h-16`) rounded square (`rounded-[16px]`) glass frame (`liquid-glass-crest` with `ring-1 ring-inset ring-white/40`) filled 100% edge-to-edge by the logo artwork (`object-cover`, zero inner padding, zero circular crop, zero background gap). Fallback to centered `BrandCrestIcon` inside the same frame if no image URL is set.

## Components

### Interactive Hero Stage (`LiquidEmeraldStage`)
- Every hero banner using `.liquid-emerald-stage` MUST use the shared `LiquidEmeraldStage` wrapper so mouse pointer movement updates `--mx` and `--my` radial caustic highlights identically alongside drifting ambient orbs (`liquid-emerald-orb-a`, `liquid-emerald-orb-b`, `liquid-emerald-caustic`).
- Keep `overflow: visible` on `.liquid-emerald-stage` so floating autocomplete dropdowns never clip.

### Filter & Tab Bars
- **Canonical Floating Glass Nav (`AovSectionNav`):** Every page inside the AoV Wiki system (`/`, `/counter`, `/build`, `/build/[slug]`, and all future subpages) MUST reuse `src/components/layout/AovSectionNav.tsx` inside `LiquidEmeraldStage` (`pt-3 pb-7 md:pb-8`) rather than constructing custom nav markup.
- **Canonical Item Order & Leftmost "Tất cả" Convention:** `AovSectionNav` always renders items in the exact order: **`Tất cả` → `Khắc chế` → `Builds` → `Tướng` → `Trang bị` → `Bảng ngọc` → `Phù hiệu` → `Phụ trợ`**. Whenever a secondary pill bar includes an aggregate view (`/counter` lane switcher, role filters), **`Tất cả`** also sits first on the far left.
- **Zero Mobile Scrollbar Chrome:** Horizontal pill bars include `.no-scrollbar` and `overflow-x-auto` so 390px viewports stay clean.

### Buttons
- **Shape:** Full pill (`9999px`) inside the hero search bar; crisp rounded (`8px`) inside forms and cards.
- **Primary:** Arena Emerald (`#148040`) fill, white bold text, 40px height, transitioning smoothly to Deep Forest Emerald (`#0f6b35`) on hover.
- **Secondary:** Subtle surface (`#f5f8f6`), 1px hairline border (`#d7e0db`), shifting to emerald tint (`#e6f6ec`) and interactive border (`#16944b`) on hover.

### Chips & Shortcut Pills
- **Style:** Pure white full-pill buttons (`32px` height) on the emerald hero for Nam Lav's 9 official Linkbio channels, each paired with a consistent 14px inline SVG platform mark.
- **State:** Role filter chips inside the lookup card switch cleanly between subtle surface (`#f5f8f6`) and solid Arena Emerald (`#148040`) with white ink when active.

### Cards / Containers
- **Corner Style:** 10px radius (`10px`).
- **Background:** Pure white (`#ffffff`) in light mode; Obsidian Pine (`#1b221f`) in dark mode.
- **Border:** 1px solid hairline (`#d7e0db` light / `#2d3933` dark); never nested inside another card.
- **Internal Padding:** 14px–20px with internal horizontal 1px dividers separating headers, tabs, and actions.

### Inputs / Fields
- **Style:** 36px height, 8px radius, `#f5f8f6` fill, 1px `#d7e0db` stroke.
- **Focus:** Border shifts to `#16944b` with white surface lift and 2px keyboard `:focus-visible` outline.
- **Search Clear Rule:** Always use `<input type="text">` paired with a single custom `CloseIcon` reset button (never `type="search"`, to prevent browsers from rendering a second native `×` button).

### Navigation
- **Two-tier esports chrome:** 40px dark forest-slate utility bar (`SiteHeader`: `NAMLAV`, `Liên Quân`, `Khắc chế`, `Music`, theme toggle) over the shared floating liquid-glass pill bar (`AovSectionNav`: `Tất cả`, `Khắc chế`, `Builds`, `Tướng`, `Trang bị`, `Bảng ngọc`, `Phù hiệu`, `Phụ trợ`) with crisp `.liquid-glass-tab-active` highlighting on the active section/category.

### Signature Component: Pill Search Bar
Full-pill (`54px` tall, `max-width: 740px`) white command bar combining a scope selector (`Tất cả`, `Tướng`, `Trang bị`, `Bảng ngọc`, `Phù hiệu`, `Phụ trợ`), accent-insensitive Vietnamese instant search input, bold emerald `.GGWP` mark, emerald `TÌM` action button, and an animated instant-suggestion listbox displaying real WebP thumbnails.

## Do's and Don'ts

### Do:
- **Do** keep `Tra Cứu Nhanh` and Nam Lav's official Linkbio channels grounded in real verified assets and URLs.
- **Do** preserve `whitespace-nowrap` on top utility bar links and `overflow-x: clip` so 390px mobile screens never wrap or scroll horizontally.
- **Do** theme browser defaults (`::selection`, `caret-color`, custom scrollbars, `:focus-visible`) from the emerald-slate token ramp.
- **Do** reveal asset details inline inside the lookup card rather than interrupting browsing with blocking modals.

### Don't:
- **Don't** place kickers or uppercase eyebrow labels above headings.
- **Don't** nest bordered cards inside other bordered cards; use 1px horizontal dividers inside a card instead.
- **Don't** fabricate winrate percentages, meta tier ranks, or unverified server persistence responses.
- **Don't** use Unicode emojis as UI icons; author consistent inline SVG glyphs.
