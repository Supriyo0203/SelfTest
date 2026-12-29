-- Repair Teacher ID resolution for classroom join requests.
-- Supports both the canonical teachers.employee_id and the legacy dashboard
-- fallback ID derived from the approved teacher's profile UUID.
-- Run this migration in the Supabase SQL Editor.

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

  -- First try the actual teacher ID stored in the teachers table.
  select t.employee_id, t.profile_id
    into canonical_teacher, matched_teacher_profile
  from public.teachers t
  where upper(trim(t.employee_id)) = requested_teacher
  limit 1;

  -- Older versions of the teacher dashboard displayed a fallback ID based on
  -- the teacher profile UUID even if the teachers row had not been created.
  -- Resolve that same ID to an approved teacher profile.
  if matched_teacher_profile is null then
    select p.id, coalesce(nullif(trim(t.subject), ''), 'General')
      into matched_teacher_profile, matched_subject
    from public.profiles p
    left join public.teachers t on t.profile_id = p.id
    where p.role = 'teacher'
      and ('TCH-' || upper(substr(replace(p.id::text, '-', ''), 1, 8))) = requested_teacher
    limit 1;

    if matched_teacher_profile is not null then
      select t.employee_id into canonical_teacher
      from public.teachers t
      where t.profile_id = matched_teacher_profile
      order by t.employee_id
      limit 1;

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
    raise exception 'Your student profile could not be found or approved.';
  end if;

  select status into existing_status
  from public.student_requests
  where student_user_id = current_user_id
    and teacher_id = canonical_teacher
  limit 1;

  if existing_status = 'pending' then
    raise exception 'You already have a pending request for this teacher.';
  elsif existing_status = 'approved' then
    raise exception 'You have already joined this teacher classroom.';
  elsif existing_status = 'rejected' then
    update public.student_requests
    set status = 'pending', created_at = now(), reviewed_at = null
    where student_user_id = current_user_id
      and teacher_id = canonical_teacher
    returning id into request_id;
    return request_id;
  end if;

  insert into public.student_requests (
    student_user_id, teacher_id, full_name, email,
    roll_number, class_name, section, status
  ) values (
    current_user_id, canonical_teacher, student_name, student_email,
    student_roll, student_class, student_section, 'pending'
  )
  returning id into request_id;

  return request_id;
end;
$$;

revoke all on function public.request_to_join_teacher(text) from public;
grant execute on function public.request_to_join_teacher(text) to authenticated;
