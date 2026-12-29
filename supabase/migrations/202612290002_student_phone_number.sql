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
  set phone_number = coalesce(req.phone_number, public.students.phone_number),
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

-- Keep phone number when an existing student requests an additional classroom.
create or replace function public.request_to_join_teacher(p_teacher_id text)
returns uuid
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  current_user_id uuid := auth.uid();
  requested_teacher text := upper(trim(coalesce(p_teacher_id, '')));
  canonical_teacher text;
  matched_teacher_profile uuid;
  matched_subject text;
  student_name text;
  student_email text;
  student_phone bigint;
  student_class text;
  student_section text;
  existing_status text;
  request_id uuid;
begin
  if current_user_id is null then
    raise exception 'Please sign in before requesting to join a classroom.';
  end if;
  if requested_teacher = '' then raise exception 'Enter a teacher ID.'; end if;

  select t.employee_id, t.profile_id into canonical_teacher, matched_teacher_profile
  from public.teachers t where upper(trim(t.employee_id)) = requested_teacher limit 1;

  if matched_teacher_profile is null then
    select p.id, coalesce(nullif(trim(t.subject), ''), 'General')
    into matched_teacher_profile, matched_subject
    from public.profiles p left join public.teachers t on t.profile_id = p.id
    where p.role = 'teacher'
      and ('TCH-' || upper(substr(replace(p.id::text, '-', ''), 1, 8))) = requested_teacher
    limit 1;
    if matched_teacher_profile is not null then
      select t.employee_id into canonical_teacher from public.teachers t
      where t.profile_id = matched_teacher_profile order by t.employee_id limit 1;
      if canonical_teacher is null then
        canonical_teacher := requested_teacher;
        insert into public.teachers (profile_id, employee_id, subject)
        values (matched_teacher_profile, canonical_teacher, coalesce(matched_subject, 'General'));
      end if;
    end if;
  end if;

  if canonical_teacher is null then
    raise exception 'Teacher ID not found. Copy the current ID from the teacher dashboard and try again.';
  end if;

  select
    coalesce(nullif(trim(p.full_name), ''), 'Student'),
    coalesce(nullif(trim(p.email), ''), u.email, ''),
    s.phone_number,
    coalesce(s.class_name, ''),
    coalesce(s.section, '')
  into student_name, student_email, student_phone, student_class, student_section
  from public.profiles p
  join auth.users u on u.id = p.id
  left join public.students s on s.profile_id = p.id
  where p.id = current_user_id and p.role = 'student';

  if not found then raise exception 'Your student profile could not be found or approved.'; end if;
  if student_phone is null then raise exception 'Your phone number is missing. Please contact the administrator.'; end if;

  select status into existing_status from public.student_requests
  where student_user_id = current_user_id and teacher_id = canonical_teacher limit 1;

  if existing_status = 'pending' then
    raise exception 'You already have a pending request for this teacher.';
  elsif existing_status = 'approved' then
    raise exception 'You have already joined this teacher classroom.';
  elsif existing_status = 'rejected' then
    update public.student_requests
    set status = 'pending', created_at = now(), reviewed_at = null,
        phone_number = student_phone, class_name = student_class, section = student_section
    where student_user_id = current_user_id and teacher_id = canonical_teacher
    returning id into request_id;
    return request_id;
  end if;

  insert into public.student_requests (
    student_user_id, teacher_id, full_name, email, roll_number, phone_number, class_name, section, status
  ) values (
    current_user_id, canonical_teacher, student_name, student_email, '', student_phone,
    student_class, student_section, 'pending'
  ) returning id into request_id;
  return request_id;
end;
$$;

revoke all on function public.request_to_join_teacher(text) from public;
grant execute on function public.request_to_join_teacher(text) to authenticated;
