-- Secure, read-only admin listing for real student accounts.
-- Returns one row per student, including students waiting for teacher approval.
-- Does not alter existing student/teacher records or any RLS policies.

create or replace function public.admin_list_students()
returns table (
  student_id uuid,
  full_name text,
  email text,
  roll_number text,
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
    coalesce(s.roll_number, latest_request.roll_number, '')::text,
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
    select r.roll_number, r.class_name, r.section, r.created_at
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
