-- SelfTest: teacher-linked student registration and approval
-- Run this migration in Supabase SQL Editor after reviewing it.
-- Additive migration: preserves existing profiles, teachers and teacher_requests.

-- Give existing teacher profiles stable, unique teacher IDs.
-- Update existing teacher rows first, then add missing rows. This does not
-- assume profile_id has a UNIQUE constraint.
update public.teachers t
set employee_id = 'TCH-' || upper(substr(replace(p.id::text, '-', ''), 1, 8)),
    subject = coalesce(nullif(u.raw_user_meta_data->>'subject', ''), t.subject, 'General')
from public.profiles p
left join auth.users u on u.id = p.id
where p.role = 'teacher' and t.profile_id = p.id;

insert into public.teachers (profile_id, employee_id, subject)
select
  p.id,
  'TCH-' || upper(substr(replace(p.id::text, '-', ''), 1, 8)),
  coalesce(nullif(u.raw_user_meta_data->>'subject', ''), 'General')
from public.profiles p
left join auth.users u on u.id = p.id
where p.role = 'teacher'
  and not exists (select 1 from public.teachers t where t.profile_id = p.id);

create unique index if not exists teachers_employee_id_uidx
  on public.teachers (employee_id);

create table if not exists public.student_requests (
  id uuid primary key default gen_random_uuid(),
  student_user_id uuid not null references auth.users(id) on delete cascade,
  teacher_id text not null references public.teachers(employee_id) on update cascade,
  full_name text not null,
  email text not null,
  roll_number text not null,
  class_name text not null,
  section text not null,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  unique (student_user_id)
);

alter table public.student_requests enable row level security;
grant select on public.student_requests to authenticated;

drop policy if exists "Teachers can view their student requests" on public.student_requests;
create policy "Teachers can view their student requests"
on public.student_requests for select to authenticated
using (
  exists (
    select 1 from public.teachers t
    where t.employee_id = student_requests.teacher_id
      and t.profile_id = auth.uid()
  )
);

-- The auth trigger stores the request even when email confirmation is enabled
-- and Supabase does not return a logged-in session immediately after sign-up.
create or replace function public.create_student_join_request()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  requested_role text;
  requested_teacher text;
begin
  requested_role := new.raw_user_meta_data->>'requested_role';
  if requested_role <> 'student' then
    return new;
  end if;

  requested_teacher := upper(trim(coalesce(new.raw_user_meta_data->>'teacher_id', '')));
  if not exists (select 1 from public.teachers where employee_id = requested_teacher) then
    raise exception 'Teacher ID not found. Please check the ID shared by your teacher.';
  end if;

  insert into public.student_requests (
    student_user_id, teacher_id, full_name, email, roll_number, class_name, section
  ) values (
    new.id,
    requested_teacher,
    coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), 'Student'),
    new.email,
    coalesce(trim(new.raw_user_meta_data->>'roll_number'), ''),
    coalesce(trim(new.raw_user_meta_data->>'class_name'), ''),
    coalesce(trim(new.raw_user_meta_data->>'section'), '')
  );

  return new;
end;
$$;

drop trigger if exists on_student_join_request_created on auth.users;
create trigger on_student_join_request_created
after insert on auth.users
for each row execute function public.create_student_join_request();

create or replace function public.approve_student_request(p_request_id uuid)
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  req public.student_requests%rowtype;
  teacher_profile uuid;
begin
  select t.profile_id into teacher_profile
  from public.teachers t
  join public.student_requests r on r.teacher_id = t.employee_id
  where r.id = p_request_id;

  if teacher_profile is distinct from auth.uid() then
    raise exception 'You are not authorized to review this request.';
  end if;

  select * into req from public.student_requests
  where id = p_request_id and status = 'pending'
  for update;

  if not found then
    raise exception 'This request is no longer pending.';
  end if;

  update public.students
  set roll_number = req.roll_number,
      class_name = req.class_name,
      section = req.section
  where profile_id = req.student_user_id;

  if not found then
    insert into public.students (profile_id, roll_number, class_name, section)
    values (req.student_user_id, req.roll_number, req.class_name, req.section);
  end if;

  update public.profiles set role = 'student' where id = req.student_user_id;

  update auth.users
  set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb)
    || jsonb_build_object('role', 'student')
  where id = req.student_user_id;

  update public.student_requests
  set status = 'approved', reviewed_at = now()
  where id = p_request_id;
end;
$$;

create or replace function public.reject_student_request(p_request_id uuid)
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  teacher_profile uuid;
begin
  select t.profile_id into teacher_profile
  from public.teachers t
  join public.student_requests r on r.teacher_id = t.employee_id
  where r.id = p_request_id;

  if teacher_profile is distinct from auth.uid() then
    raise exception 'You are not authorized to review this request.';
  end if;

  update public.student_requests
  set status = 'rejected', reviewed_at = now()
  where id = p_request_id and status = 'pending';

  if not found then
    raise exception 'This request is no longer pending.';
  end if;
end;
$$;

revoke all on function public.approve_student_request(uuid) from public;
revoke all on function public.reject_student_request(uuid) from public;
grant execute on function public.approve_student_request(uuid) to authenticated;
grant execute on function public.reject_student_request(uuid) to authenticated;
