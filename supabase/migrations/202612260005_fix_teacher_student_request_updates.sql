-- Allow a teacher to approve or reject only requests addressed to their own classroom.
-- SECURITY DEFINER avoids recursive RLS checks; ownership is checked explicitly
-- against the authenticated teacher profile and teacher ID.

create or replace function public.approve_student_request(p_request_id uuid)
returns void
language plpgsql
security definer
set search_path = public, auth
set row_security = off
as $$
declare
  v_teacher_id text;
begin
  if auth.uid() is null then
    raise exception 'You must be signed in to manage student requests.';
  end if;

  select r.teacher_id
    into v_teacher_id
  from public.student_requests r
  where r.id = p_request_id
  for update;

  if not found then
    raise exception 'Student request not found.';
  end if;

  if not exists (
    select 1
    from public.teachers t
    where t.profile_id = auth.uid()
      and upper(t.employee_id) = upper(trim(v_teacher_id))
  ) then
    raise exception 'You are not authorized to update this student request.';
  end if;

  update public.student_requests
  set status = 'approved'
  where id = p_request_id;
end;
$$;

create or replace function public.reject_student_request(p_request_id uuid)
returns void
language plpgsql
security definer
set search_path = public, auth
set row_security = off
as $$
declare
  v_teacher_id text;
begin
  if auth.uid() is null then
    raise exception 'You must be signed in to manage student requests.';
  end if;

  select r.teacher_id
    into v_teacher_id
  from public.student_requests r
  where r.id = p_request_id
  for update;

  if not found then
    raise exception 'Student request not found.';
  end if;

  if not exists (
    select 1
    from public.teachers t
    where t.profile_id = auth.uid()
      and upper(t.employee_id) = upper(trim(v_teacher_id))
  ) then
    raise exception 'You are not authorized to update this student request.';
  end if;

  update public.student_requests
  set status = 'rejected'
  where id = p_request_id;
end;
$$;

revoke all on function public.approve_student_request(uuid) from public;
revoke all on function public.reject_student_request(uuid) from public;
grant execute on function public.approve_student_request(uuid) to authenticated;
grant execute on function public.reject_student_request(uuid) to authenticated;
