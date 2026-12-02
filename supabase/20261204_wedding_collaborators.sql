-- ==============================================================================
-- Migration: Wedding Collaborators (Đợt 4 — #3 Đồng quản lý Cô dâu / Chú rể)
-- Cho phép chủ thiệp (gói Standard / Pro) mời thêm email cùng chỉnh sửa thiệp,
-- quản lý khách mời và sổ mừng mà không cần dùng chung 1 tài khoản.
-- ==============================================================================

create table if not exists public.wedding_collaborators (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references public.weddings (id) on delete cascade,
  email text not null check (email = lower(email) and char_length(email) between 3 and 254),
  role text not null default 'editor' check (role in ('editor', 'viewer')),
  invited_by text,
  created_at timestamptz not null default now(),
  unique (wedding_id, email)
);

create index if not exists wedding_collaborators_email_idx
  on public.wedding_collaborators (email);

alter table public.wedding_collaborators enable row level security;
revoke all on table public.wedding_collaborators from anon, authenticated;
