-- Fix circular RLS evaluation between student_requests and teachers.
-- The student_requests teacher policy reads teachers, while the teachers
-- visibility policy reads student_requests. These SECURITY DEFINER helpers
-- perform the narrow checks without recursively invoking the other table's RLS.

create or replace function public.is_teacher_owner_of_request(p_teacher_id text)
returns boolean
language sql
stable
security definer
set search_path = public, auth
set row_security = off
as $$
  select auth.uid() is not null and exists (
    select 1
    from public.teachers t
    where upper(t.employee_id) = upper(trim(coalesce(p_teacher_id, '')))
      and t.profile_id = auth.uid()
  );
$$;

create or replace function public.is_student_approved_for_teacher(p_teacher_id text)
returns boolean
language sql
stable
security definer
set search_path = public, auth
set row_security = off
as $$
  select auth.uid() is not null and exists (
    select 1
    from public.student_requests r
    where r.student_user_id = auth.uid()
      and upper(r.teacher_id) = upper(trim(coalesce(p_teacher_id, '')))
      and r.status = 'approved'
  );
$$;

revoke all on function public.is_teacher_owner_of_request(text) from public;
revoke all on function public.is_student_approved_for_teacher(text) from public;
grant execute on function public.is_teacher_owner_of_request(text) to authenticated;
grant execute on function public.is_student_approved_for_teacher(text) to authenticated;

-- Teacher can read only requests addressed to their own teacher account.
drop policy if exists "Teachers can view their student requests" on public.student_requests;
create policy "Teachers can view their student requests"
on public.student_requests
for select
to authenticated
using (public.is_teacher_owner_of_request(teacher_id));

-- Students can see the identity of teachers whose classrooms they joined.
-- Use the helper rather than querying student_requests directly from this policy.
drop policy if exists "Students can read approved classroom teachers" on public.teachers;
create policy "Students can read approved classroom teachers"
on public.teachers
for select
to authenticated
using (
  profile_id = auth.uid()
  or public.is_student_approved_for_teacher(employee_id)
);
