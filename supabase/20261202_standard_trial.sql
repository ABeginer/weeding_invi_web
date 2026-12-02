-- ==============================================================================
-- 20261202_standard_trial.sql
-- Cơ chế dùng thử gói Standard 5 ngày (tối đa 10 khách mời, 50 lượt xem link chung)
-- + Khóa mềm không xóa dữ liệu khi hết 5 ngày hoặc chạm mốc 50 lượt xem
-- ==============================================================================

-- 1. Cột trạng thái dùng thử & đếm lượt xem link chung trên bảng weddings
alter table public.weddings
  add column if not exists trial_plan text check (trial_plan is null or trial_plan in ('pro'));

alter table public.weddings
  add column if not exists trial_expires_at timestamptz;

alter table public.weddings
  add column if not exists public_view_count integer not null default 0;

-- 2. Cập nhật trigger giới hạn khách mời:
--    - Gói Free thường (trial_plan is null): tối đa 20 khách / 25 lượt tạo suốt đời
--    - Gói Standard dùng thử (plan = 'free' & trial_plan = 'pro'): tối đa 10 khách / 12 lượt tạo suốt đời
create or replace function public.enforce_free_guest_limit()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_plan text;
  v_trial_plan text;
  v_lifetime integer;
  v_current integer;
begin
  select w.plan, w.trial_plan, w.free_guests_created_count
    into v_plan, v_trial_plan, v_lifetime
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

    if v_trial_plan = 'pro' then
      if v_current >= 10 then
        raise exception 'TRIAL_GUEST_LIMIT_REACHED' using errcode = 'P0001';
      end if;

      if v_lifetime >= 12 then
        raise exception 'TRIAL_GUEST_LIFETIME_LIMIT_REACHED' using errcode = 'P0001';
      end if;
    else
      if v_current >= 20 then
        raise exception 'FREE_GUEST_LIMIT_REACHED' using errcode = 'P0001';
      end if;

      if v_lifetime >= 25 then
        raise exception 'FREE_GUEST_LIFETIME_LIMIT_REACHED' using errcode = 'P0001';
      end if;
    end if;

    update public.weddings
       set free_guests_created_count = v_lifetime + 1
     where id = new.wedding_id;
  end if;

  return new;
end;
$$;

-- 3. RPC atomic tăng lượt xem link chung /w/[slug] dưới ngưỡng p_limit
create or replace function public.increment_wedding_public_view(
  p_wedding_id uuid,
  p_limit integer
)
returns table (allowed boolean, view_count integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
begin
  update public.weddings
     set public_view_count = public_view_count + 1
   where id = p_wedding_id
     and public_view_count < p_limit
  returning public_view_count into v_count;

  if found then
    return query select true, v_count;
    return;
  end if;

  select w.public_view_count
    into v_count
    from public.weddings w
   where w.id = p_wedding_id;

  return query select false, coalesce(v_count, p_limit);
end;
$$;

revoke all on function public.increment_wedding_public_view(uuid, integer) from public;
grant execute on function public.increment_wedding_public_view(uuid, integer) to service_role;
