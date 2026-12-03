-- ============================================================
-- AOV Wiki - Site Updates / Changelog Notifications Table
-- ============================================================

create table if not exists public.site_updates (
  id bigserial primary key,
  title text not null,
  content text not null,
  category text not null default 'other' check (category in ('build', 'item', 'counter', 'feature', 'fix', 'other')),
  link_url text,
  link_label text,
  published_at timestamptz not null default now(),
  is_published boolean not null default true
);

create index if not exists idx_site_updates_published
  on public.site_updates (is_published, published_at desc, id desc);

alter table public.site_updates enable row level security;

drop policy if exists "Allow public read site_updates" on public.site_updates;
create policy "Allow public read site_updates"
  on public.site_updates
  for select
  to anon, authenticated
  using (is_published = true);

insert into public.site_updates (
  title,
  content,
  category,
  link_url,
  link_label,
  published_at,
  is_published
)
select v.title, v.content, v.category, v.link_url, v.link_label, v.published_at, true
from (
  values
    (
      'Ra mắt tính năng Build khuyên dùng theo tướng',
      'Đã bổ sung Build mẫu (6 trang bị, 3+2 phù hiệu, bảng ngọc 10x3 hoặc ngọc trộn theo nhánh và phụ trợ) cho Hayate, Florentino, Ngộ Không, Murad và Zata. Chọn tướng bất kỳ ở Trang chủ hoặc mở mục Builds để xem ngay.',
      'build',
      '/build',
      'Xem Builds',
      '2026-12-03T10:00:00+07:00'::timestamptz
    ),
    (
      'Đồng bộ thanh điều hướng & trang danh sách Builds',
      'Thống nhất thanh điều hướng chung cho toàn bộ AOV Wiki theo thứ tự: Tất cả, Khắc chế, Builds, Tướng, Trang bị, Bảng ngọc, Phù hiệu, Phụ trợ — giúp chuyển đổi giữa các công cụ nhanh và mượt hơn.',
      'feature',
      '/build',
      'Mở danh sách Builds',
      '2026-12-02T20:00:00+07:00'::timestamptz
    ),
    (
      'Ra mắt bảng Khắc chế tướng theo 5 đường',
      'Tra cứu nhanh các phương án khắc chế đối thủ theo từng vị trí đường (Tà Thần, Rừng, Giữa, Xạ Thủ, Trợ Thủ), hỗ trợ xem ngược tướng bạn đang cầm và tối ưu kết quả tìm kiếm trên điện thoại.',
      'counter',
      '/counter',
      'Xem Khắc chế',
      '2026-12-01T18:00:00+07:00'::timestamptz
    )
) as v(title, content, category, link_url, link_label, published_at)
where not exists (
  select 1 from public.site_updates u where u.title = v.title
);
