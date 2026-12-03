# Thiết kế: Nút Thông báo & Hộp thoại Cập nhật (`Site Updates`)

## 1. Mục tiêu & Lý do
- Giúp người chơi trên mọi trang (`namlav.me`, `/counter`, `/build`, `/build/[slug]`) xem nhanh các cập nhật mới nhất và lịch sử cập nhật trước đó (build tướng mới, trang bị, kèo khắc chế, tính năng, sửa lỗi) chỉ với 1 lần bấm.
- Cho phép quản trị viên đăng/chỉnh sửa thông báo trực tiếp trong Supabase Table Editor (`public.site_updates`) mà không cần sửa mã nguồn hay deploy lại.

## 2. Phạm vi
### Làm
- Nút hình chuông (`BellIcon` inline SVG) đặt ngay bên trái nút đổi giao diện `Sáng/Tối` trong `SiteHeader.tsx` (hiển thị đồng nhất trên mọi trang hiện tại và tương lai).
- Chấm báo chưa đọc theo `localStorage` (`namlav-last-seen-update`), tự ẩn sau khi mở hộp thoại.
- Hộp thoại native `<dialog>` mở dạng modal (`showModal()`), đóng qua nút `×`, phím `Esc`, hoặc chạm/click nền ngoài (`closedby="any"` + fallback cho Safari); liệt kê tối đa `30` bản tin mới nhất trước kèm nhãn danh mục, ngày (`DD/MM/YYYY`), nội dung hỗ trợ xuống dòng và liên kết nhảy thẳng tới trang liên quan (nếu có).
- Bảng `public.site_updates` trên Supabase kèm RLS công khai (`SELECT` với `is_published = true`) và `3` bản tin mẫu phản ánh đúng các tính năng thật đang có.

### Không làm
- Không tạo hệ thống tài khoản, không đẩy Web Push Notification, không làm trang admin CRUD riêng trên web.

### Ràng buộc & Chống thoái hóa
- Tuân thủ `AGENTS.md` và `DESIGN.md`: Trang chủ `/` giữ `export const revalidate = 300` (Static ISR); không lỗi khi bảng `site_updates` chưa được chạy trên Supabase (fallback `{ updates: [] }`); không tràn ngang trên mobile `390×844`; flat card `10px`, `tabular-nums`, `--brand-ink` đảm bảo tương phản Dark Mode, không emoji.
- Tuân thủ `modern-web-guidance` (`dialog`, `light-dismiss-a-dialog`, `prevent-page-scroll-under-modal-dialog`): không đặt `role="dialog"` / `aria-modal` / khóa cuộn lên `html`/`body`; phạm vi `display` chỉ gắn ở `dialog[open]`; dùng `dialog:modal` + `dialog::backdrop` với `overscroll-behavior: contain` (`overflow: hidden` trên `::backdrop`).

## 3. Các hướng tiếp cận
- **Hướng A (Đã chọn):** Tạo endpoint `GET /api/updates` bọc `unstable_cache(..., { revalidate: 60 })` kèm header `Cache-Control`, tự nạp dữ liệu trong `SiteHeader` (chỉ ~1–2KB JSON). Mọi trang hiện tại và trang tạo mới sau này chỉ cần dùng `<SiteHeader />` là tự có thông báo đồng bộ, `/` giữ Static ISR.
- **Hướng B (Loại):** Query ở từng Server Component và truyền prop `updates` qua từng trang/component → trùng lặp code fetch ở nhiều route, dễ bỏ sót khi thêm trang mới và lệch thời gian làm mới cache giữa `/` (5 phút) với `/counter`, `/build` (1 phút).

## 4. Thiết kế dữ liệu (`migrations/007_create_site_updates.sql`)
- `id`: `bigserial primary key`
- `title`: `text not null`
- `content`: `text not null`
- `category`: `text not null default 'other' check (category in ('build', 'item', 'counter', 'feature', 'fix', 'other'))`
- `link_url`: `text` (tùy chọn; chỉ chấp nhận path nội bộ `/` hoặc `https://` / `http://`)
- `link_label`: `text` (tùy chọn, mặc định `"Xem ngay"`)
- `published_at`: `timestamptz not null default now()`
- `is_published`: `boolean not null default true`
- Index `(is_published, published_at desc, id desc)` phục vụ truy vấn 30 tin mới nhất.

## 5. Giao diện & Bảo vệ đầu vào (Builder Notes)
- Sử dụng `src/lib/site-updates-format.ts` tách thuần logic chuẩn hóa + format ngày (`DD/MM/YYYY` theo múi giờ `Asia/Ho_Chi_Minh`) + sanitize `link_url` (loại bỏ `javascript:` / `data:` hoặc chuỗi rỗng) để test độc lập qua `node --test`.
- Khi bấm mở `<dialog>`, lưu `seenBeforeOpen` làm mốc so sánh để các bản tin mới hơn vẫn hiện nhãn `Mới` suốt phiên xem hộp thoại đó, đồng thời cập nhật `localStorage` để tắt chấm đỏ trên nút chuông.
