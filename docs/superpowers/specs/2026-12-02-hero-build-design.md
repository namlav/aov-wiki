# Thiết kế tính năng: Đề xuất Build khuyên dùng cho tướng (`Hero Build`)

**Ngày:** 2026-12-02  
**Phạm vi:** Trang chủ (`/`, tab Liên Quân), trang chuyên biệt `/build/[slug]`, liên kết từ `/counter`, và schema + dữ liệu mẫu trên Supabase (`public.hero_builds`).

---

## 1. Mục tiêu & Lý do (Intent & Why)

Người chơi Liên Quân Mobile thường cần xem nhanh bộ **Trang bị · Phù hiệu · Bảng ngọc · Phụ trợ** chuẩn trước khi khóa tướng hoặc mở sẵn trong lúc đang vào trận. Thay vì phải tìm và tua từng video hướng dẫn dài dòng, người dùng chỉ cần lên `namlav.me`, bấm vào tướng cần chơi (từ Trang chủ hoặc ngay từ kèo khắc chế ở `/counter`) để nhìn trọn bộ Build khuyên dùng ngay lập tức theo đúng bố cục trực quan của màn hình **Chuẩn bị** trong game.

---

## 2. Phạm vi mục tiêu, Giới hạn & Anti-goals

### Mục tiêu (Goals)
- **1 bảng dữ liệu phẳng `public.hero_builds` trên Supabase:** Mỗi dòng là 1 bộ Build hoàn chỉnh (`6 trang bị`, `3 phù hiệu chính + 2 phù hiệu phụ`, `3 nhóm ngọc Đỏ/Tím/Xanh` kèm số viên mặc định `10`, `1 phụ trợ`) với khóa ngoại (FK) nối trực tiếp sang các bảng `heroes`, `items`, `enchantments`, `arcana`, `spells` sẵn có — giúp nhập tay nhanh trên **Supabase Table Editor** bằng dropdown gợi ý, không sợ gõ sai slug.
- **Hiển thị tức thì trên Trang chủ `/` (tab `Liên Quân → Tướng`):** Bấm vào một tướng bất kỳ sẽ mở bảng Đề xuất Build ngay tại chỗ với `0` request mạng phát sinh (dữ liệu đã load cùng trang).
- **Trang độc lập `/build/[slug]`:** Giao diện tập trung toàn màn hình cho từng tướng (`namlav.me/build/hayate`), không vướng cột sidebar nhạc/donate, dùng làm đích điều hướng từ `/counter` và làm link chia sẻ.
- **Hỗ trợ nhiều phương án Build (`1..5`):** Mặc định mở ngay phương án #1 khuyên dùng nhất; nếu tướng có nhiều lối chơi (ví dụ đi rừng vs đi đường), tự động hiện tab chuyển `1 · 2 · 3` như trong game.
- **Trạng thái chờ gọn gàng & 5 tướng mẫu ban đầu:** Tạo bảng kèm 5 bộ Build mẫu chuẩn (`hayate`, `florentino`, `ngo-khong`, `murad`, `zata`) sử dụng slug thật trên Supabase; các tướng còn lại hiển thị trạng thái *"Build cho `<Tên tướng>` đang được cập nhật"* để chủ web nhập dần lên Supabase.

### Ngoài phạm vi (Non-Goals)
- Không xây trang Admin CMS nhập liệu riêng trên web (dùng trực tiếp Supabase Table Editor).
- Không cho phép người dùng tự tạo/đăng build cá nhân hay bình chọn.
- Không làm bộ tính chỉ số lý thuyết (theorycraft stat calculator).
- Không bịa đặt số liệu `% tỉ lệ thắng`, `% tỉ lệ chọn` hoặc rank tier giả.

### Anti-Goals (Những điều tuyệt đối tránh)
- Không làm mất `○ (Static)` ISR (`revalidate = 300`) của Trang chủ `/` (không đọc `searchParams` ở `src/app/page.tsx`).
- Không tách bảng Build thành nhiều bảng con (`build_items`, `build_arcana`...) gây khó nhập tay trên Supabase.
- Không lồng thẻ có viền vào trong thẻ có viền, không mở modal che nội dung, không làm giảm độ tương phản Dark Mode (`--brand-ink`).

---

## 3. Ràng buộc kỹ thuật (`AGENTS.md` & `DESIGN.md`)

- **Stack:** Next.js 16 (App Router) + React 19 + Tailwind CSS v4 + `@opennextjs/cloudflare`.
- **Media & CDN:** 100% ảnh icon phải đi qua `buildR2Url(icon_path)` tới Cloudflare R2 (`https://cdn.namlav.me`), không dùng ảnh tĩnh local trong `public/`.
- **Cache động:** Route `/build/[slug]` bắt buộc bọc hàm truy vấn Supabase trong `unstable_cache(..., { revalidate: 60 })` để không bắn query lặp lại mỗi request.
- **UI/UX:** Theo đúng `DESIGN.md` — `Be Vietnam Pro`, thẻ phẳng `rounded-[10px]` viền 1px, tái sử dụng `LiquidEmeraldStage`, `BrandLogo`, `SiteHeader`, `SiteFooter`, inline SVG icons (tuyệt đối không dùng Unicode emoji), ô tìm kiếm dùng `<input type="text">` kèm 1 nút xóa `CloseIcon` tùy chỉnh, và `0` tràn ngang ở mobile `390px`.
- **Bảo mật:** Bật RLS trên `public.hero_builds`, chỉ cấp quyền `SELECT` công khai cho `anon, authenticated`.

---

## 4. Các phương án kiến trúc đã cân nhắc

| Phương án | Mô tả | Đánh đổi | Quyết định |
| :--- | :--- | :--- | :--- |
| **Hướng A** — Chỉ hiển thị inline trên `/` (`/?hero=hayate#lookup`) | Bấm tướng ở `/` hay đi từ `/counter` đều mở khung Build ngay phía trên lưới Trang chủ. | Code gọn nhất, chỉ 1 nơi bảo trì; nhưng URL chia sẻ dài và chung màn hình với sidebar nhạc/donate. | Không chọn |
| **Hướng B** — Inline trên `/` + Trang độc lập `/build/[slug]` | Bấm tướng ở `/` mở ngay bảng Build inline; có thêm nút *"Mở trang Build"* và mọi link từ `/counter` đều dẫn thẳng sang `/build/[slug]`. | Tốt nhất cho cả hai ngữ cảnh (xem nhanh ở Trang chủ & xem tập trung từ `/counter` / link chia sẻ). Phát sinh thêm 1 route nhưng giữ gọn nhờ dùng chung 1 component `HeroBuildCard`. | **Đã chọn** |
| **Hướng C** — Chuyển trang toàn bộ sang `/build/[slug]` | Bấm vào tướng ở Trang chủ cũng chuyển hướng sang `/build/[slug]`. | Trang chủ tối giản nhưng thêm bước tải trang, không đúng ý định *"ở tab Liên Quân bấm vào là hiện Build ngay"*. | Không chọn |

---

## 5. Thiết kế Cơ sở dữ liệu (`supabase/005_create_hero_builds.sql`)

### 5.1. Điều kiện tiên quyết về Index (Idempotent)
Đảm bảo cả 5 bảng catalog đều có unique index trên cột `slug` trước khi tạo FK:
- `heroes_slug_uidx` (đã có từ `004`), `items_slug_uidx`, `enchantments_slug_uidx`, `arcana_slug_uidx`, `spells_slug_uidx`.

### 5.2. Cấu trúc bảng `public.hero_builds`

| Cột | Kiểu & Ràng buộc | Ghi chú |
| :--- | :--- | :--- |
| `id` | `uuid primary key default gen_random_uuid()` | Khóa chính |
| `hero_slug` | `text not null references public.heroes(slug) on delete cascade` | Tướng sở hữu build |
| `slot_order` | `smallint not null default 1 check (slot_order between 1 and 5)` | Thứ tự phương án (1 = khuyên dùng nhất) |
| `title` | `text not null default 'Khuyên dùng'` | Tên ngắn của lối lên đồ (vd: *Chí mạng chuẩn*, *Đi rừng*) |
| `lane` | `text check (lane is null or lane in ('top', 'jungle', 'mid', 'adc', 'support'))` | Vị trí khuyến nghị (tùy chọn) |
| `item_1` | `text not null references public.items(slug)` | Slot trang bị 1 (thường là Giày / đồ rừng) |
| `item_2` .. `item_6` | `text references public.items(slug)` *(nullable)* | Slot 2→6 theo đúng thứ tự lên đồ |
| `main_ench_1` .. `main_ench_3` | `text references public.enchantments(slug)` *(nullable)* | 3 phù hiệu nhánh chính (Cấp I → II → III) |
| `sub_ench_1`, `sub_ench_2` | `text references public.enchantments(slug)` *(nullable)* | 2 phù hiệu nhánh phụ (Cấp I, II) |
| `arcana_red_slug` | `text references public.arcana(slug)` | Ngọc Đỏ chính |
| `arcana_red_count` | `smallint not null default 10 check (arcana_red_count between 0 and 10)` | Số viên Đỏ (mặc định 10) |
| `arcana_purple_slug` | `text references public.arcana(slug)` | Ngọc Tím chính |
| `arcana_purple_count` | `smallint not null default 10 check (arcana_purple_count between 0 and 10)` | Số viên Tím (mặc định 10) |
| `arcana_green_slug` | `text references public.arcana(slug)` | Ngọc Xanh chính |
| `arcana_green_count` | `smallint not null default 10 check (arcana_green_count between 0 and 10)` | Số viên Xanh (mặc định 10) |
| `arcana_extra` | `jsonb` *(nullable, mặc định `null`)* | Dự phòng cho ngọc lẻ nhiều loại cùng màu (vd `[{"slug":"...","count":3}]`); giao diện tính tổng ngọc gồm cả phần này |
| `spell_slug` | `text references public.spells(slug)` | Phép bổ trợ khuyên dùng |
| `note` | `text` *(nullable)* | Ghi chú ngắn 1 dòng (vd ưu tiên kích nội tại) |
| `created_at`, `updated_at` | `timestamptz not null default now()` | Mốc thời gian |

- **Khóa duy nhất & Index:** `CONSTRAINT hero_builds_unique_slot UNIQUE (hero_slug, slot_order)` và index `(hero_slug, slot_order ASC)`.
- **RLS:** `ALTER TABLE public.hero_builds ENABLE ROW LEVEL SECURITY;` + policy `SELECT` công khai cho `anon, authenticated`.

### 5.3. Dữ liệu mẫu ban đầu (5 tướng, dùng slug thật từ Supabase)
1. **`hayate`** (Slot 1 — *Tốc đánh chí mạng*, Xạ thủ): `giay-du-muc`, `kiem-fafnir`, `chuy-bang-suong`, `dao-truy-hon`, `liem-doat-menh`, `nanh-fenrir` · Phù hiệu: `tuong-phan → xuyen-tam → than-quang` + phụ `sieu-hoi-mau, tho-san` · Ngọc: `do-iii-toc-danh-ti-le-chi-mang` (×10), `tim-iii-toc-danh-toc-chay` (×10), `xanh-iii-cong-vat-ly-xuyen-giap` (×10) · Phụ trợ: `thanh-tay`.
2. **`florentino`** (Slot 1 — *Đấu sĩ cấu rỉa*, Đường Tà Thần): `giay-kien-cuong`, `thuong-longinus`, `phuc-hop-kiem`, `giap-gaia`, `ao-choang-bang-gia`, `giap-ho-menh` · Phù hiệu: `nhay-ben → bom-mau → sinh-ton` + phụ `du-hiep, moc-giap` · Ngọc: `do-iii-cong-vat-ly-xuyen-giap` (×10), `tim-iii-cong-vat-ly-toc-chay` (×10), `xanh-iii-cong-vat-ly-xuyen-giap` (×10) · Phụ trợ: `toc-bien`.
3. **`ngo-khong`** (Slot 1 — *Sát thủ chí mạng*, Rừng): `dao-truy-kich`, `giay-kien-cuong`, `thanh-kiem`, `song-dao-bao-tap`, `phuc-hop-kiem`, `nanh-fenrir` · Phù hiệu: `hap-huyet → cuong-cong → ma-chu` + phụ `qua-cau-bang-suong, tho-san` · Ngọc: `do-iii-ti-le-chi-mang-sat-thuong-chi-mang` (×10), `tim-iii-cong-vat-ly-toc-chay` (×10), `xanh-iii-cong-vat-ly-xuyen-giap` (×10) · Phụ trợ: `trung-tri`.
4. **`murad`** (Slot 1 — *Sát thủ dồn sát thương*, Rừng): `kiem-truy-hon`, `giay-kien-cuong`, `thuong-longinus`, `phuc-hop-kiem`, `nanh-fenrir`, `giap-ho-menh` · Phù hiệu: `hap-huyet → cuong-cong → ma-chu` + phụ `qua-cau-bang-suong, tho-san` · Ngọc: `do-iii-cong-vat-ly-xuyen-giap` (×10), `tim-iii-cong-vat-ly-toc-chay` (×10), `xanh-iii-cong-vat-ly-xuyen-giap` (×10) · Phụ trợ: `trung-tri`.
5. **`zata`** (Slot 1 — *Pháp sư dồn sát thương*, Đường Giữa): `giay-phu-thuy`, `truong-bung-no`, `vuong-mien-hecate`, `truong-hon-mang`, `quyen-truong-rhea`, `qua-cau-bang-suong` · Phù hiệu: `ma-hoa → du-anh → ma-tinh` + phụ `tuong-phan, xuyen-tam` · Ngọc: `do-iii-cong-phep-xuyen-thu-phep` (×10), `tim-iii-cong-phep-hut-mau-phep` (×10), `xanh-iii-cong-phep-giam-hoi-chieu` (×10) · Phụ trợ: `toc-bien`.

---

## 6. Kiến trúc dữ liệu & Cache

### 6.1. Trên Trang chủ `/` (`src/lib/aov-data.ts`)
- Bổ sung query bảng `hero_builds` vào cùng `Promise.all(...)` hiện tại trong `loadAovPortalData()`.
- Tái sử dụng map từ `items`, `enchantments`, `arcana`, `spells` vừa fetch xong để resolve thành `buildsByHero: Record<string, HeroBuild[]>` ngay trên server. Nếu bảng `hero_builds` chưa tồn tại hoặc rỗng, trả về `{}` an toàn mà không làm lỗi Trang chủ.
- Giữ nguyên `export const revalidate = 300` trên `src/app/page.tsx`. Hỗ trợ mở sẵn tướng qua `/?hero=<slug>#lookup` bằng `useEffect` phía client trong `NamlavPortal.tsx` (tương tự `?cat=`).

### 6.2. Trên Route `/build/[slug]` (`src/lib/build-data.ts`)
- Xây dựng hàm `loadHeroBuildPageData(slug: string)` gọi tới nguồn catalog đã được bọc `unstable_cache(..., ["hero-build-catalog-v1"], { revalidate: 60 })`:
  - Trả về thông tin tướng hiện tại (`HeroSummary`), danh sách `builds: HeroBuild[]` (mảng rỗng nếu chưa nhập), danh sách tướng rút gọn để tìm nhanh trên trang Build (`allHeroes`), kèo khắc chế tóm tắt từ `hero_counters` nếu có, và `siteLogoUrl`.
  - Nếu `slug` không khớp tướng nào trong `public.heroes`, gọi `notFound()` của Next.js (trả HTTP 404 chuẩn).

---

## 7. Thiết kế Giao diện & Luồng người dùng

### 7.1. Component dùng chung `HeroBuildCard` (`src/components/build/HeroBuildCard.tsx`)
Thiết kế 1 component nhận prop `variant: "inline" | "page"`:
- **Header:** Ảnh chân dung tướng + Tên + Vai trò/Đường; nếu tướng có từ `2` bộ Build trở lên mới hiển thị tab chọn phương án (`1 · 2 · 3` kèm tên lối chơi); nút hành động bên phải:
  - Khi `variant="inline"`: nút **`Mở trang Build`** (`<Link href="/build/[slug]">`) + nút đóng `[×]`.
  - Khi `variant="page"`: nút **`Chia sẻ kèo/Build`** (sao chép URL hiện tại kèm trạng thái `"Đã chép"`).
- **4 khối nội dung rõ ràng theo bố cục [champ-build.jpg](file:///E:/Projects/aov-wiki/assets/champ-build.jpg)** (phẳng trên nền `--surface-subtle`, không lồng border kép):
  1. **Trang bị:** Hàng 6 ô theo thứ tự `1 → 6` (3×2 trên mobile 390px, 6×1 trên desktop), mỗi ô hiển thị icon R2 vuông bo góc + tên món đồ bên dưới + số thứ tự nhỏ `tabular-nums`.
  2. **Phù hiệu:** 2 cụm ngăn cách bởi vạch dọc mảnh: cụm trái **Nhánh chính** gồm 3 ô nối đường dẫn `I — II — III` (icon + tên); cụm phải **Nhánh phụ** gồm 2 ô `I`, `II`.
  3. **Bảng ngọc:** Vòng/nhãn tổng cấp ngọc tính từ tổng số viên `× 3` (thường là **`90`** với 30 viên cấp III) + 3 cột Đỏ / Tím / Xanh hiển thị icon R2 + `×10` + tên ngọc rút gọn (cùng các viên trong `arcana_extra` nếu có).
  4. **Phụ trợ:** Icon R2 + tên phép bổ trợ + hồi chiêu (nếu có).
- **Trạng thái chưa có Build:** Hiển thị hộp thông báo nhẹ *"Build cho `<Tên tướng>` đang được cập nhật trên Supabase"* kèm link sang `/counter` (nếu có dữ liệu khắc chế) hoặc quay lại danh sách tướng.

### 7.2. Tích hợp tại 3 màn hình
1. **Trang chủ `/` (`NamlavPortal.tsx` + `CatalogBrowser.tsx`):**
   - Ở tab `Tướng`, khi `selectedEntry?.category === "heroes"`, thay khung mô tả ngắn cũ bằng `<HeroBuildCard variant="inline" ... />`.
   - Khi đang mở trang bị/ngọc/phù hiệu/phụ trợ, giữ nguyên khung mô tả ngắn gọn hiện tại.
2. **Trang `/build/[slug]` (`src/app/build/[slug]/page.tsx` + `BuildPageView.tsx`):**
   - Bố cục chuẩn `AGENTS.md`: `<SiteHeader activeSection="wiki" />` → `<LiquidEmeraldStage>` với `<BrandLogo />`, breadcrumb `Trang chủ / Build tướng / <Tên tướng>`, và thanh chuyển tướng nhanh (`<input type="text">` lọc không dấu bằng `normalizeVietnamese()`) → nội dung chính `<HeroBuildCard variant="page" />` + khối liên kết chéo sang `/counter` nếu tướng có kèo khắc chế → `<SiteFooter />`.
3. **Trang `/counter` (`CounterExplorer.tsx`):**
   - Đặt nút **`Xem Build`** (`<Link href="/build/${slug}">`) tại:
     - Phần tiêu đề tướng đang xem ở cả chế độ **`vs Đối thủ`** và **`Tướng bạn`**.
     - Từng dòng tướng gợi ý khắc chế (`#1, #2, #3`) trong chế độ **`vs Đối thủ`** để người chơi thấy gợi ý counter xong bấm sang xem ngay Build của tướng counter đó.

---

## 8. Phần để lại cho người triển khai (What's Left to the Builder)

- **Quyết định kỹ thuật nhỏ đã chốt cho builder:**
  - Bổ sung `slug: string` vào `AovEntry` (`src/lib/aov-taxonomy.ts` & `src/lib/aov-data.ts`) để tra cứu `buildsByHero[entry.slug]` và tạo đường dẫn `/build/${entry.slug}` chuẩn xác.
  - Mở rộng `SiteHeader` (`activeSection?: "wiki" | "counter" | "build"`) để khi đứng ở `/build/[slug]`, các liên kết header trỏ đúng về `/`, `/#nhac`, `/counter` thay vì `#top`/`#nhac`.
- Chi tiết CSS responsive (spacing, grid breakpoint giữa `390px`, `768px`, `1440px`) và xử lý Dark Mode qua `--brand-ink` miễn tuân thủ `DESIGN.md`.
- Chi tiết copy SEO `generateMetadata` cho `/build/[slug]` và tên cụ thể của từng SQL index.
- Kịch bản kiểm thử tự động trên `next start` & Headless Chrome để xác nhận `broken=0` ảnh và không tràn ngang.
