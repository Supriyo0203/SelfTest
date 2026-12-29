-- Replace the student roll-number field with a numeric phone number.
-- BIGINT is required because PostgreSQL INTEGER cannot hold 10-digit phone numbers.
-- Keep legacy roll_number columns for backward compatibility; new app code no longer reads/writes them.

alter table public.students
  add column if not exists phone_number bigint;

alter table public.student_requests
  add column if not exists phone_number bigint;

alter table public.student_requests
  alter column roll_number set default '';

alter table public.students
  alter column roll_number set default '';

alter table public.student_requests
  drop constraint if exists student_requests_phone_number_digits_check;
alter table public.student_requests
  add constraint student_requests_phone_number_digits_check
  check (phone_number is null or phone_number between 1000000000 and 9999999999) not valid;

alter table public.students
  drop constraint if exists students_phone_number_digits_check;
alter table public.students
  add constraint students_phone_number_digits_check
  check (phone_number is null or phone_number between 1000000000 and 9999999999) not valid;

-- Store the phone number submitted in student registration metadata.
create or replace function public.create_student_join_request()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  requested_role text;
  requested_teacher text;
  requested_phone bigint;
begin
  requested_role := new.raw_user_meta_data->>'requested_role';
  if requested_role <> 'student' then
    return new;
  end if;

  requested_teacher := upper(trim(coalesce(new.raw_user_meta_data->>'teacher_id', '')));
  if not exists (select 1 from public.teachers where employee_id = requested_teacher) then
    raise exception 'Teacher ID not found. Please check the ID shared by your teacher.';
  end if;

  requested_phone := nullif(new.raw_user_meta_data->>'phone_number', '')::bigint;
  if requested_phone is null or requested_phone < 1000000000 or requested_phone > 9999999999 then
    raise exception 'Enter a valid 10-digit phone number.';
  end if;

  insert into public.student_requests (
    student_user_id, teacher_id, full_name, email, roll_number, phone_number, class_name, section
  ) values (
    new.id,
    requested_teacher,
    coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), 'Student'),
    new.email,
    '',
    requested_phone,
    coalesce(trim(new.raw_user_meta_data->>'class_name'), ''),
    coalesce(trim(new.raw_user_meta_data->>'section'), '')
  );

  return new;
end;
$$;

-- Copy the phone number to the student's main profile when a teacher approves.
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
  set phone_number = req.phone_number,
      class_name = req.class_name,
      section = req.section
  where profile_id = req.student_user_id;

  if not found then
    insert into public.students (profile_id, roll_number, phone_number, class_name, section)
    values (req.student_user_id, '', req.phone_number, req.class_name, req.section);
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

revoke all on function public.approve_student_request(uuid) from public;
grant execute on function public.approve_student_request(uuid) to authenticated;

-- Update the existing secure admin directory RPC to return phone_number.
drop function if exists public.admin_list_students();

create function public.admin_list_students()
returns table (
  student_id uuid,
  full_name text,
  email text,
  phone_number bigint,
  class_name text,
  section text,
  status text,
  joined_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public, auth
set row_security = off
as $$
begin
  if auth.uid() is null or not (
    coalesce(auth.jwt()->'app_metadata'->>'role', '') = 'admin'
    or exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  ) then
    raise exception 'Only platform administrators can view student accounts.';
  end if;

  return query
  select
    u.id,
    coalesce(nullif(p.full_name, ''), nullif(u.raw_user_meta_data->>'full_name', ''), 'Student')::text,
    coalesce(u.email, '')::text,
    coalesce(s.phone_number, latest_request.phone_number),
    coalesce(s.class_name, latest_request.class_name, '')::text,
    coalesce(s.section, latest_request.section, '')::text,
    case
      when request_status.has_approved then 'active'
      when request_status.has_pending then 'pending'
      when request_status.has_rejected then 'rejected'
      when coalesce(p.role, '') = 'student' then 'active'
      else 'pending'
    end::text,
    coalesce(u.created_at, latest_request.created_at)
  from auth.users u
  left join public.profiles p on p.id = u.id
  left join public.students s on s.profile_id = u.id
  left join lateral (
    select
      bool_or(r.status = 'approved') as has_approved,
      bool_or(r.status = 'pending') as has_pending,
      bool_or(r.status = 'rejected') as has_rejected
    from public.student_requests r
    where r.student_user_id = u.id
  ) request_status on true
  left join lateral (
    select r.phone_number, r.class_name, r.section, r.created_at
    from public.student_requests r
    where r.student_user_id = u.id
    order by r.created_at desc
    limit 1
  ) latest_request on true
  where coalesce(p.role, '') = 'student'
     or coalesce(u.raw_user_meta_data->>'requested_role', '') = 'student'
     or exists (
       select 1 from public.student_requests r
       where r.student_user_id = u.id
     )
  order by u.created_at desc;
end;
$$;

revoke all on function public.admin_list_students() from public;
grant execute on function public.admin_list_students() to authenticated;
