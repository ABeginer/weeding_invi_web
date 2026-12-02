-- ==============================================================================
-- Migration: Performance Index Cleanup & Sort Optimization
-- 1. Xóa 6 index trùng lặp/dư thừa giúp tăng tốc INSERT/UPDATE trên guests, wishes, orders, weddings
-- 2. Bổ sung cột `created_at` vào index sort cho events & photos để tránh sort trên RAM
-- ==============================================================================

drop index if exists public.orders_code_idx;
drop index if exists public.bank_transactions_ref_idx;
drop index if exists public.wishes_wedding_approved_created_idx;
drop index if exists public.orders_wedding_created_idx;
drop index if exists public.weddings_owner_idx;
drop index if exists public.guests_wedding_idx;

create index if not exists events_wedding_pos_created_idx
  on public.events (wedding_id, position, created_at);

create index if not exists photos_wedding_pos_created_idx
  on public.photos (wedding_id, position, created_at);
