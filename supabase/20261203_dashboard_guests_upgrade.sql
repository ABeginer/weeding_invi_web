-- ==============================================================================
-- Migration: Dashboard Guests Upgrade (Đợt 2 — #1 & #4)
-- 1. Lưu trạng thái đã gửi thiệp (`is_sent`, `sent_at`) trực tiếp trên DB
-- 2. Bổ sung trường quản lý đám cưới VN: `side` (Nhà trai/Nhà gái/Bạn chung),
--    `group_label` (nhãn vai trò/nhóm hiển thị chính xác), `phone`, `note`.
-- ==============================================================================

alter table public.guests
  add column if not exists is_sent boolean not null default false,
  add column if not exists sent_at timestamptz,
  add column if not exists side text check (side is null or side in ('groom', 'bride', 'both')),
  add column if not exists group_label text check (group_label is null or char_length(group_label) <= 60),
  add column if not exists phone text check (phone is null or char_length(phone) <= 30),
  add column if not exists note text check (note is null or char_length(note) <= 300);

create index if not exists guests_wedding_sent_idx
  on public.guests (wedding_id, is_sent);
