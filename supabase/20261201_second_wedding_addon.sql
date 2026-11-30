-- ==============================================================================
-- 20261201_second_wedding_addon.sql
-- Cho phép nhân bản tối đa 1 thiệp thứ 2 (Nhà Trai / Nhà Gái) cho thiệp đã mua gói
-- + Dùng chung R2 storage_key giữa thiệp gốc & thiệp phụ
-- + Phân biệt loại đơn 'upgrade' vs 'second_wedding' (39.000đ)
-- ==============================================================================

-- 1. Cột liên kết thiệp cha -> thiệp thứ 2 trên bảng weddings
alter table public.weddings
  add column if not exists parent_wedding_id uuid references public.weddings(id) on delete set null;

create index if not exists weddings_parent_wedding_idx
  on public.weddings (parent_wedding_id)
  where parent_wedding_id is not null;

-- Chống lạm dụng: mỗi thiệp gốc chỉ được tách tối đa 1 thiệp phụ ưu đãi
create unique index if not exists weddings_parent_wedding_unique_idx
  on public.weddings (parent_wedding_id)
  where parent_wedding_id is not null;

-- 2. Cho phép thiệp gốc và thiệp phụ trỏ cùng R2 storage_key trong bảng photos
alter table public.photos
  drop constraint if exists photos_storage_key_key;

create unique index if not exists photos_wedding_storage_key_idx
  on public.photos (wedding_id, storage_key);

create index if not exists photos_storage_key_idx
  on public.photos (storage_key);

-- 3. Phân loại đơn hàng trên bảng orders
alter table public.orders
  add column if not exists order_type text not null default 'upgrade';

alter table public.orders
  drop constraint if exists orders_order_type_check;

alter table public.orders
  add constraint orders_order_type_check
  check (order_type in ('upgrade', 'second_wedding'));
