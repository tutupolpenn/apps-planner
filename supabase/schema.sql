-- MaintPlan MVP (Fase 1+) Schema for Supabase / PostgreSQL
-- Mencakup: Auth Profiles (RBAC), App Settings, Equipments, Jobs, BOM Items, Repair Histories
create extension if not exists pgcrypto;

-- Schema private tidak diekspos oleh PostgREST / Data API
create schema if not exists private;

-- 1. Profiles (Auth & Role-Based Access Control)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text not null default '',
  role text not null default 'planner' check (role in ('planner', 'admin')),
  is_active boolean not null default true,
  approval_status text not null default 'approved' check (approval_status in ('approved', 'pending')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_role on public.profiles (role);
create index if not exists idx_profiles_is_active on public.profiles (is_active);
create index if not exists idx_profiles_approval_status on public.profiles (approval_status);

-- 2. App Settings (Konfigurasi admin untuk pengembangan bertahap)
create table if not exists public.app_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

insert into public.app_settings (key, value) values
  ('allow_self_register', 'true'::jsonb),
  ('realtime_jobs_enabled', 'true'::jsonb)
on conflict (key) do nothing;

-- Helper RLS di schema private (tidak bisa dipanggil langsung oleh anon)
create or replace function private.is_admin()
returns boolean
language sql
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'admin'
      and is_active = true
  );
$$;

create or replace function private.is_active_user()
returns boolean
language sql
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and is_active = true
  );
$$;

revoke all on function private.is_admin() from PUBLIC, anon;
revoke all on function private.is_active_user() from PUBLIC, anon;
grant usage on schema private to authenticated;
grant execute on function private.is_admin() to authenticated;
grant execute on function private.is_active_user() to authenticated;

-- Sinkronisasi otomatis saat user baru mendaftar via Supabase Auth
-- Role selalu dipaksa 'planner' (tidak pernah membaca role dari user_metadata)
-- Kebijakan allow_self_register ditegakkan di server: bila false, akun berstatus nonaktif ('pending')
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_allow_self_register boolean := true;
begin
  select coalesce((value #>> '{}')::boolean, true)
  into v_allow_self_register
  from public.app_settings
  where key = 'allow_self_register';

  v_allow_self_register := coalesce(v_allow_self_register, true);

  insert into public.profiles (id, email, full_name, role, is_active, approval_status)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
      split_part(coalesce(new.email, ''), '@', 1)
    ),
    'planner',
    v_allow_self_register,
    case when v_allow_self_register then 'approved' else 'pending' end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function private.handle_new_user() from PUBLIC, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row
execute function private.handle_new_user();

drop function if exists public.handle_new_user();

-- Cegah privilege escalation (role, is_active, email, approval_status) & lindungi admin aktif terakhir
create or replace function private.prevent_profile_role_escalation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_remaining_admins int;
begin
  if (select auth.uid()) is not null and not (select private.is_admin()) then
    if new.role is distinct from old.role
       or new.is_active is distinct from old.is_active
       or new.email is distinct from old.email
       or new.approval_status is distinct from old.approval_status then
      raise exception 'Hanya admin yang dapat mengubah role, email, atau status aktif akun';
    end if;
  end if;

  if old.role = 'admin' and old.is_active = true and (new.role <> 'admin' or new.is_active = false) then
    select count(*) into v_remaining_admins
    from public.profiles
    where role = 'admin'
      and is_active = true
      and id <> old.id;

    if v_remaining_admins = 0 then
      raise exception 'Tidak dapat menurunkan atau menonaktifkan admin aktif terakhir';
    end if;
  end if;

  if new.is_active = true then
    new.approval_status = 'approved';
  end if;

  new.updated_at = now();
  return new;
end;
$$;

revoke all on function private.prevent_profile_role_escalation() from PUBLIC, anon, authenticated;

drop trigger if exists trg_prevent_profile_role_escalation on public.profiles;
create trigger trg_prevent_profile_role_escalation
before update on public.profiles
for each row
execute function private.prevent_profile_role_escalation();

drop function if exists public.prevent_profile_role_escalation();

-- 3. Equipments
create table if not exists public.equipments (
  id uuid primary key default gen_random_uuid(),
  tag_number text not null unique,
  name text not null,
  area text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_equipments_tag_number on public.equipments (tag_number);
create index if not exists idx_equipments_area on public.equipments (area);

-- 4. Jobs (pekerjaan aktif & progres 0-100)
create table if not exists public.jobs (
  id uuid primary key default gen_random_uuid(),
  equipment_id uuid not null references public.equipments (id) on delete cascade,
  title text not null,
  progress int2 not null default 0 check (progress between 0 and 100),
  status text not null default 'Dikerjakan' check (status in ('Dikerjakan', 'Tunggu Part', 'Selesai')),
  remarks text not null default '',
  archived_to_history boolean not null default false,
  updated_at timestamptz not null default now()
);

create index if not exists idx_jobs_equipment_id on public.jobs (equipment_id);
create index if not exists idx_jobs_status on public.jobs (status);
create index if not exists idx_jobs_archived on public.jobs (archived_to_history);

create or replace function public.set_jobs_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_jobs_updated_at on public.jobs;
create trigger trg_jobs_updated_at
before update on public.jobs
for each row
execute function public.set_jobs_updated_at();

-- 5. BOM Items (daftar sparepart terpasang per equipment)
create table if not exists public.bom_items (
  id uuid primary key default gen_random_uuid(),
  equipment_id uuid not null references public.equipments (id) on delete cascade,
  part_number text not null,
  name text not null,
  spec text not null default '',
  qty int4 not null default 1 check (qty >= 0),
  stock_status text not null default 'Tersedia' check (stock_status in ('Tersedia', 'Menipis', 'Kosong'))
);

create index if not exists idx_bom_items_equipment_id on public.bom_items (equipment_id);
create index if not exists idx_bom_items_part_number on public.bom_items (part_number);

-- 6. Repair Histories (riwayat perbaikan)
create table if not exists public.repair_histories (
  id uuid primary key default gen_random_uuid(),
  equipment_id uuid not null references public.equipments (id) on delete cascade,
  repair_date date not null default current_date,
  type text not null check (type in ('PM', 'CM', 'Breakdown')),
  problem text not null,
  action text not null,
  pic text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_repair_histories_equipment_date
  on public.repair_histories (equipment_id, repair_date desc);

-- 7. Row Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.app_settings enable row level security;
alter table public.equipments enable row level security;
alter table public.jobs enable row level security;
alter table public.bom_items enable row level security;
alter table public.repair_histories enable row level security;

-- Profiles: user baca/edit miliknya sendiri, admin baca/kelola semua
drop policy if exists "Authenticated full access profiles" on public.profiles;
drop policy if exists "Profiles select own or admin" on public.profiles;
create policy "Profiles select own or admin"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id or (select private.is_admin()));

drop policy if exists "Profiles update own or admin" on public.profiles;
create policy "Profiles update own or admin"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id or (select private.is_admin()))
  with check ((select auth.uid()) = id or (select private.is_admin()));

-- App settings: publik bisa cek allow_self_register, hanya admin yang bisa ubah
drop policy if exists "App settings readable" on public.app_settings;
create policy "App settings readable"
  on public.app_settings for select to anon, authenticated
  using (true);

drop policy if exists "App settings admin insert" on public.app_settings;
create policy "App settings admin insert"
  on public.app_settings for insert to authenticated
  with check ((select private.is_admin()));

drop policy if exists "App settings admin update" on public.app_settings;
create policy "App settings admin update"
  on public.app_settings for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

drop policy if exists "App settings admin delete" on public.app_settings;
create policy "App settings admin delete"
  on public.app_settings for delete to authenticated
  using ((select private.is_admin()));

-- Equipments: dibaca & ditambah user aktif, diubah/dihapus oleh admin
drop policy if exists "Authenticated full access equipments" on public.equipments;
drop policy if exists "Equipments read active users" on public.equipments;
create policy "Equipments read active users"
  on public.equipments for select to authenticated
  using ((select private.is_active_user()));

drop policy if exists "Equipments admin insert" on public.equipments;
drop policy if exists "Equipments insert active users" on public.equipments;
create policy "Equipments insert active users"
  on public.equipments for insert to authenticated
  with check ((select private.is_active_user()));

drop policy if exists "Equipments admin update" on public.equipments;
create policy "Equipments admin update"
  on public.equipments for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

drop policy if exists "Equipments admin delete" on public.equipments;
create policy "Equipments admin delete"
  on public.equipments for delete to authenticated
  using ((select private.is_admin()));

-- Jobs: akses penuh untuk user aktif
drop policy if exists "Authenticated full access jobs" on public.jobs;
create policy "Authenticated full access jobs"
  on public.jobs for all to authenticated
  using ((select private.is_active_user()))
  with check ((select private.is_active_user()));

-- BOM Items: dibaca & ditambah user aktif, diubah/dihapus oleh admin
drop policy if exists "Authenticated full access bom_items" on public.bom_items;
drop policy if exists "Bom items read active users" on public.bom_items;
create policy "Bom items read active users"
  on public.bom_items for select to authenticated
  using ((select private.is_active_user()));

drop policy if exists "Bom items insert active users" on public.bom_items;
create policy "Bom items insert active users"
  on public.bom_items for insert to authenticated
  with check ((select private.is_active_user()));

drop policy if exists "Bom items admin update" on public.bom_items;
create policy "Bom items admin update"
  on public.bom_items for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

drop policy if exists "Bom items admin delete" on public.bom_items;
create policy "Bom items admin delete"
  on public.bom_items for delete to authenticated
  using ((select private.is_admin()));

-- Repair Histories: dibaca & ditambah user aktif, diubah/dihapus oleh admin
drop policy if exists "Authenticated full access repair_histories" on public.repair_histories;
drop policy if exists "Repair histories read active users" on public.repair_histories;
create policy "Repair histories read active users"
  on public.repair_histories for select to authenticated
  using ((select private.is_active_user()));

drop policy if exists "Repair histories insert active users" on public.repair_histories;
create policy "Repair histories insert active users"
  on public.repair_histories for insert to authenticated
  with check ((select private.is_active_user()));

drop policy if exists "Repair histories admin update" on public.repair_histories;
create policy "Repair histories admin update"
  on public.repair_histories for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

drop policy if exists "Repair histories admin delete" on public.repair_histories;
create policy "Repair histories admin delete"
  on public.repair_histories for delete to authenticated
  using ((select private.is_admin()));

-- Hak akses tabel via Data API (RLS tetap menjadi penyaring baris)
grant usage on schema public to anon, authenticated;
grant select on public.app_settings to anon, authenticated;
grant insert, update, delete on public.app_settings to authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.equipments to authenticated;
grant select, insert, update, delete on public.jobs to authenticated;
grant select, insert, update, delete on public.bom_items to authenticated;
grant select, insert, update, delete on public.repair_histories to authenticated;

-- 8. Atomic RPC: Pindahkan pekerjaan 100% ke Riwayat Perbaikan (1 klik)
create or replace function public.complete_job_to_history(
  p_job_id uuid,
  p_type text default 'CM',
  p_problem text default null,
  p_action text default null,
  p_pic text default 'Planner'
)
returns public.repair_histories
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_job public.jobs%rowtype;
  v_history public.repair_histories%rowtype;
begin
  select * into v_job from public.jobs where id = p_job_id for update;
  if not found then
    raise exception 'Pekerjaan tidak ditemukan (%)', p_job_id;
  end if;

  if v_job.archived_to_history then
    raise exception 'Pekerjaan ini sudah dipindahkan ke riwayat';
  end if;

  insert into public.repair_histories (equipment_id, repair_date, type, problem, action, pic)
  values (
    v_job.equipment_id,
    current_date,
    coalesce(nullif(trim(p_type), ''), 'CM'),
    coalesce(nullif(trim(p_problem), ''), v_job.title),
    coalesce(nullif(trim(p_action), ''), nullif(trim(v_job.remarks), ''), 'Perbaikan selesai (100%)'),
    coalesce(nullif(trim(p_pic), ''), 'Planner')
  )
  returning * into v_history;

  update public.jobs
  set progress = 100,
      status = 'Selesai',
      archived_to_history = true,
      updated_at = now()
  where id = p_job_id;

  return v_history;
end;
$$;

revoke all on function public.complete_job_to_history(uuid, text, text, text, text) from PUBLIC, anon;
grant execute on function public.complete_job_to_history(uuid, text, text, text, text) to authenticated;

-- 9. Supabase Realtime pada tabel jobs
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'jobs'
  ) then
    alter publication supabase_realtime add table public.jobs;
  end if;
end;
$$;

-- Catatan Admin Pertama:
-- Setelah user pertama mendaftar lewat halaman Register, promosikan ke admin via SQL Editor:
-- update public.profiles set role = 'admin' where email = 'admin@perusahaan.com';
