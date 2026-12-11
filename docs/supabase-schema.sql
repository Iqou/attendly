-- Apply to a fresh Supabase project with email confirmation enabled.
begin;

create schema if not exists attendly_private;
revoke all on schema attendly_private from public;
grant usage on schema attendly_private to authenticated;

create type public.app_role as enum ('student', 'teacher');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null,
  role public.app_role not null default 'student',
  created_at timestamptz not null default now()
);

create table public.classes (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.profiles(id) on delete cascade,
  course_code text not null,
  title text not null,
  created_at timestamptz not null default now()
);

create table public.class_members (
  class_id uuid not null references public.classes(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (class_id, student_id)
);

create table public.class_schedules (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null check (ends_at > starts_at),
  location text,
  created_at timestamptz not null default now()
);

create table public.attendance_sessions (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  opened_by uuid not null references public.profiles(id) on delete cascade,
  opens_at timestamptz not null,
  closes_at timestamptz not null check (closes_at > opens_at),
  qr_version integer not null default 1 check (qr_version > 0),
  active_token_hash text not null check (length(active_token_hash) = 64),
  token_expires_at timestamptz not null,
  status text not null default 'active' check (status in ('active', 'closed')),
  created_at timestamptz not null default now()
);

create table public.attendance_logs (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.attendance_sessions(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  checked_in_at timestamptz not null default now(),
  unique (session_id, student_id)
);

create index on public.classes(teacher_id);
create index on public.class_members(student_id);
create index on public.class_schedules(class_id);
create index on public.attendance_sessions(class_id);
create index on public.attendance_logs(student_id);

alter table public.profiles enable row level security;
alter table public.classes enable row level security;
alter table public.class_members enable row level security;
alter table public.class_schedules enable row level security;
alter table public.attendance_sessions enable row level security;
alter table public.attendance_logs enable row level security;

-- Supabase installations can have broad default grants. Revoke them explicitly.
revoke all on public.profiles, public.classes, public.class_members, public.class_schedules,
  public.attendance_sessions, public.attendance_logs from public, anon, authenticated, service_role;
grant select on public.profiles, public.classes, public.class_members, public.class_schedules to authenticated;
grant select on public.profiles, public.classes, public.class_members, public.class_schedules,
  public.attendance_sessions, public.attendance_logs to service_role;
grant insert on public.classes, public.class_members, public.class_schedules,
  public.attendance_sessions to service_role;
grant update on public.attendance_sessions to service_role;

create policy profiles_read_own on public.profiles
  for select to authenticated using (id = (select auth.uid()));

-- Run the ownership lookup without re-entering the classes or membership policies.
create function attendly_private.can_read_class(target_class uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.classes c
    join public.profiles viewer on viewer.id = (select auth.uid())
    where c.id = target_class and (
      (viewer.role = 'teacher' and c.teacher_id = viewer.id)
      or (viewer.role = 'student' and exists (
        select 1 from public.class_members m where m.class_id = c.id and m.student_id = viewer.id
      ))
    )
  )
$$;
revoke all on function attendly_private.can_read_class(uuid) from public, anon;
grant execute on function attendly_private.can_read_class(uuid) to authenticated;

create policy classes_read_scoped on public.classes
  for select to authenticated using (attendly_private.can_read_class(id));

create policy membership_read_own on public.class_members
  for select to authenticated using (student_id = (select auth.uid()));

create policy schedules_read_scoped on public.class_schedules
  for select to authenticated using (attendly_private.can_read_class(class_id));

-- A verified account starts as a student. Metadata never supplies a role.
create function attendly_private.sync_verified_profile() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.email_confirmed_at is not null and new.email is not null then
    insert into public.profiles (id, email, full_name)
    values (
      new.id,
      lower(new.email),
      coalesce(nullif(left(btrim(new.raw_user_meta_data ->> 'full_name'), 100), ''), 'Student')
    )
    on conflict (id) do update set email = excluded.email;
  end if;
  return new;
end;
$$;
revoke all on function attendly_private.sync_verified_profile() from public, anon, authenticated;

create trigger attendly_sync_verified_profile
  after insert or update of email, email_confirmed_at on auth.users
  for each row execute function attendly_private.sync_verified_profile();

-- Only the server may call this function, after validating the signed QR token.
-- The session lock keeps its token current until the insert commits.
create function public.record_attendance(checked_session uuid, checked_student uuid, token_hash text)
returns setof public.attendance_logs
language plpgsql security definer set search_path = ''
as $$
declare
  session_row public.attendance_sessions%rowtype;
begin
  select * into session_row from public.attendance_sessions
    where id = checked_session for update;
  if not found then
    raise sqlstate 'PT404' using message = 'Attendance session was not found.';
  end if;
  if session_row.status <> 'active' or session_row.closes_at <= clock_timestamp()
    or session_row.opens_at > clock_timestamp() then
    raise sqlstate 'PT410' using message = 'Attendance session is unavailable.';
  end if;
  if session_row.token_expires_at <= clock_timestamp()
    or session_row.active_token_hash is distinct from token_hash then
    raise sqlstate 'PT401' using message = 'This QR code is no longer valid.';
  end if;

  perform 1 from public.class_members member
    join public.profiles profile on profile.id = member.student_id
    where member.class_id = session_row.class_id
      and member.student_id = checked_student
      and profile.role = 'student'
    for share of member, profile;
  if not found then
    raise sqlstate 'PT403' using message = 'Student is not enrolled in this class.';
  end if;

  return query insert into public.attendance_logs (session_id, student_id)
    values (checked_session, checked_student) returning *;
end;
$$;
revoke all on function public.record_attendance(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.record_attendance(uuid, uuid, text) to service_role;

commit;
