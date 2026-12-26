-- Allow a student to join more than one teacher classroom.
-- Run this migration in Supabase SQL Editor after it appears on branch3.

-- Replace the old one-request-per-student constraint with one request per
-- student/teacher pair. Existing requests are preserved.
alter table public.student_requests
  drop constraint if exists student_requests_student_user_id_key;

create unique index if not exists student_requests_student_teacher_uidx
  on public.student_requests (student_user_id, teacher_id);

-- Students may read only their own request statuses. Teachers keep their
-- existing policy for requests addressed to their classroom.
drop policy if exists "Students can view their own join requests" on public.student_requests;
create policy "Students can view their own join requests"
on public.student_requests for select to authenticated
using (student_user_id = auth.uid());

grant select on public.student_requests to authenticated;

-- Securely create/retry a join request using the signed-in student's details.
-- The browser supplies only the teacher ID; identity and student details are
-- derived from the authenticated account and existing database rows.
create or replace function public.request_to_join_teacher(p_teacher_id text)
returns uuid
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  current_user_id uuid := auth.uid();
  requested_teacher text := upper(trim(coalesce(p_teacher_id, '')));
  student_name text;
  student_email text;
  student_roll text;
  student_class text;
  student_section text;
  existing_status text;
  request_id uuid;
begin
  if current_user_id is null then
    raise exception 'Please sign in before requesting to join a classroom.';
  end if;

  if requested_teacher = '' then
    raise exception 'Enter a teacher ID.';
  end if;

  if not exists (
    select 1 from public.teachers
    where upper(employee_id) = requested_teacher
  ) then
    raise exception 'Teacher ID not found. Check the ID shared by your teacher.';
  end if;

  select
    coalesce(nullif(trim(p.full_name), ''), 'Student'),
    coalesce(nullif(trim(p.email), ''), u.email, ''),
    coalesce(s.roll_number, ''),
    coalesce(s.class_name, ''),
    coalesce(s.section, '')
  into student_name, student_email, student_roll, student_class, student_section
  from public.profiles p
  join auth.users u on u.id = p.id
  left join public.students s on s.profile_id = p.id
  where p.id = current_user_id
    and p.role = 'student';

  if not found then
    raise exception 'Your student profile could not be found.';
  end if;

  select status into existing_status
  from public.student_requests
  where student_user_id = current_user_id
    and upper(teacher_id) = requested_teacher
  limit 1;

  if existing_status = 'pending' then
    raise exception 'You already have a pending request for this teacher.';
  elsif existing_status = 'approved' then
    raise exception 'You have already joined this teacher classroom.';
  elsif existing_status = 'rejected' then
    update public.student_requests
    set status = 'pending', created_at = now(), reviewed_at = null
    where student_user_id = current_user_id
      and upper(teacher_id) = requested_teacher
    returning id into request_id;
    return request_id;
  end if;

  insert into public.student_requests (
    student_user_id, teacher_id, full_name, email,
    roll_number, class_name, section, status
  ) values (
    current_user_id, requested_teacher, student_name, student_email,
    student_roll, student_class, student_section, 'pending'
  )
  returning id into request_id;

  return request_id;
end;
$$;

revoke all on function public.request_to_join_teacher(text) from public;
grant execute on function public.request_to_join_teacher(text) to authenticated;
