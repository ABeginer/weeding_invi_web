-- Hardening giới hạn 20 khách gói Free (chống race condition & xóa-tạo xoay vòng)
-- và hỗ trợ tracking mã giới thiệu B2B (orders.referral_code)

-- 1. Cột đếm tổng lượt tạo khách suốt đời trên tiệc gói Free
alter table public.weddings
  add column if not exists free_guests_created_count integer not null default 0;

-- Backfill dữ liệu tiệc Free hiện có để không âm hoặc thấp hơn số khách đang lưu
update public.weddings w
   set free_guests_created_count = greatest(
     w.free_guests_created_count,
     (select count(*)::integer from public.guests g where g.wedding_id = w.id)
   )
 where w.plan = 'free';

-- Trigger khóa dòng wedding khi INSERT guest để chống race condition & xoay vòng xóa-tạo
create or replace function public.enforce_free_guest_limit()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_plan text;
  v_lifetime integer;
  v_current integer;
begin
  select w.plan, w.free_guests_created_count
    into v_plan, v_lifetime
    from public.weddings w
   where w.id = new.wedding_id
   for update;

  if not found then
    raise exception 'WEDDING_NOT_FOUND' using errcode = 'P0001';
  end if;

  if v_plan = 'free' then
    select count(*)::integer
      into v_current
      from public.guests g
     where g.wedding_id = new.wedding_id;

    if v_current >= 20 then
      raise exception 'FREE_GUEST_LIMIT_REACHED' using errcode = 'P0001';
    end if;

    if v_lifetime >= 25 then
      raise exception 'FREE_GUEST_LIFETIME_LIMIT_REACHED' using errcode = 'P0001';
    end if;

    update public.weddings
       set free_guests_created_count = v_lifetime + 1
     where id = new.wedding_id;
  end if;

  return new;
end;
$$;

drop trigger if exists guests_enforce_free_limit on public.guests;
create trigger guests_enforce_free_limit
  before insert on public.guests
  for each row
  execute function public.enforce_free_guest_limit();

-- 2. Cột mã giới thiệu đối tác B2B trên đơn hàng (Studio cưới / Wedding Planner)
alter table public.orders
  add column if not exists referral_code text;

alter table public.orders drop constraint if exists orders_referral_code_check;
alter table public.orders add constraint orders_referral_code_check
  check (referral_code is null or referral_code ~ '^[a-zA-Z0-9_-]{2,32}$');

create index if not exists orders_referral_code_idx
  on public.orders (referral_code)
  where referral_code is not null;
