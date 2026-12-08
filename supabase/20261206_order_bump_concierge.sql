-- Bổ sung hỗ trợ Order Bump "Hỗ trợ làm hộ trọn gói (+149.000đ)" trên bảng orders
alter table public.orders
  add column if not exists include_concierge boolean not null default false;

alter table public.orders
  add column if not exists concierge_fee_vnd integer not null default 0;

create index if not exists idx_orders_include_concierge
  on public.orders (include_concierge, status, created_at desc)
  where include_concierge = true;
