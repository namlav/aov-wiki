# AGENTS.md — Quy chuẩn kỹ thuật AOV Wiki

Tài liệu này là quy chuẩn mặc định cho mọi thay đổi trong repository `aov-wiki`.

## 1. Stack & Môi trường
- **Framework:** Next.js 16 (App Router) + React 19 + Tailwind CSS v4 + `@opennextjs/cloudflare`.
- **Dữ liệu & Media:** Supabase Postgres (`src/lib/supabase.ts`) + Cloudflare R2 (`https://cdn.namlav.me` qua `buildR2Url()`).
- **Quản lý asset:** Tuyệt đối không lưu ảnh tĩnh vào `public/assets` hay `public/images`; mọi ảnh tướng, trang bị, ngọc, logo phải đi qua R2 URL từ Supabase. Thư mục `public/` chỉ dùng cho file hạ tầng như `public/_headers`.
- **Lệnh trên Windows PowerShell:** Không dùng `&&` (dùng `;` nếu nối lệnh). Build Next.js trực tiếp bằng `node ./node_modules/next/dist/bin/next build` để tránh chính sách chặn `.ps1`.

## 2. Clean Code, Bảo trì & Tái sử dụng
- **Tối giản (YAGNI):** Ưu tiên giải pháp đơn giản, ít dòng, dùng hàm chuẩn JS/Web API hoặc utility sẵn có; không thêm dependency mới nếu platform đã có.
- **Tách module gọn gàng:** Giữ component UI dưới ~350–400 dòng. Khi một màn hình có nhiều chế độ hiển thị, tách phần dùng chung ra `*Shared.tsx` và các view riêng ra file con.
- **Tái sử dụng thành phần lõi:**
  - Khung sân khấu hero: `src/components/layout/LiquidEmeraldStage.tsx` (dùng kèm `pt-3 pb-7 md:pb-8`)
  - Thanh điều hướng danh mục chuẩn toàn hệ thống: `src/components/layout/AovSectionNav.tsx` — bắt buộc dùng `<AovSectionNav activeItem="..." />` cho mọi trang AOV Wiki (kể cả trang tạo mới sau này), giữ nguyên bố cục floating glass pill bar (`liquid-glass-nav`) của `/counter` và đúng thứ tự mục chuẩn: `Tất cả`, `Khắc chế`, `Builds`, `Tướng`, `Trang bị`, `Bảng ngọc`, `Phù hiệu`, `Phụ trợ` (tuyệt đối không tự tạo thanh điều hướng mới theo từng trang).
  - Logo thương hiệu: `src/components/layout/BrandLogo.tsx`
  - Header / Footer / Icon SVG: `SiteHeader.tsx`, `SiteFooter.tsx`, `src/components/Icons.tsx`
  - Chuẩn hóa tiếng Việt & CDN: `normalizeVietnamese()`, `buildR2Url()` (`src/lib/aov-taxonomy.ts`), `getSupabaseClient()` (`src/lib/supabase.ts`)

## 3. Dữ liệu, Cache & Khả năng mở rộng
- **Giữ Static ISR cho Trang chủ:** `/` (`src/app/page.tsx`) luôn giữ `export const revalidate = 300`; đọc query param phía client nếu cần (không đọc `searchParams` ở Server Component của `/`).
- **Cache truy vấn động:** Mọi Server Component đọc `searchParams` (như `/counter`) phải bọc hàm fetch Supabase trong `unstable_cache(..., { revalidate: 60 })` (hoặc `300`) để tránh bắn query lặp lại mỗi request.
- **Khớp schema thực tế:** Trước khi viết query `.from(...)`, đối chiếu cột thực tế của bảng trên Supabase; không suy đoán cột (ví dụ bảng `heroes` không có `is_active`, bảng `site_assets` dùng `icon_path`).
- **Single Source of Truth:** Không giữ bản seed/fallback cứng song song với dữ liệu live trên production; giữ các migration SQL idempotent (`CREATE ... IF NOT EXISTS`, `ON CONFLICT`) trong `supabase/`.

## 4. Bảo mật bắt buộc
- **Không hardcode secret:** Không ghi khóa R2, `service_role`, hay token bí mật vào mã nguồn hoặc script `.mjs`/`.py` — luôn đọc qua `process.env`.
- **RLS trên Supabase:** Mọi bảng mới đều phải bật `ENABLE ROW LEVEL SECURITY` và cấp quyền tối thiểu (`SELECT` công khai cho bảng catalog; `INSERT` giới hạn cột và khóa `SELECT` cho bảng ghi như `contacts`).
- **Bảo vệ API công khai (`src/app/api/*`):** Bắt buộc kiểm tra độ dài và định dạng input trước khi ghi DB (trả `400` khi không hợp lệ), có trường honeypot chống bot và rate limit theo IP (`cf-connecting-ip` / `x-forwarded-for`, trả `429`).
- **Security Headers:** Duy trì đầy đủ `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY` và `Permissions-Policy` trong cả `next.config.ts` và `public/_headers`.

## 5. Quy chuẩn UI/UX
- **`DESIGN.md` là nguồn chuẩn UI duy nhất** (màu Emerald Liquid Glass, `Be Vietnam Pro`, tương phản Dark Mode qua `--brand-ink`, flat 10px cards không lồng viền, `BrandLogo`, `LiquidEmeraldStage`, tab `Tất cả` ngoài cùng bên trái, `.no-scrollbar`).
- Ô tìm kiếm phải dùng `<input type="text">` kèm 1 nút xóa `CloseIcon` tùy chỉnh (không dùng `type="search"`). Mọi biểu tượng dùng inline SVG, không dùng Unicode emoji và không bịa đặt số liệu game (winrate/tier giả).

## 6. Checklist kiểm chứng trước khi báo hoàn thành
1. Chạy `node ./node_modules/next/dist/bin/next build` — đạt `0` lỗi TypeScript/build và `/` giữ trạng thái `○ (Static)`.
2. Nếu có chỉnh sửa giao diện: chạy `impeccable detect --json` trên các file vừa sửa (`0` cảnh báo mới).
3. Kiểm tra trực tiếp trên `next start`: API/headers phản hồi đúng (`400`/`429` khi test input/rate-limit), desktop (`1440×900`) và mobile (`390×844`) đạt `broken=0` ảnh và `scrollWidth <= innerWidth`.
4. Không tự động commit code lên nhánh khi làm xong yêu cầu.