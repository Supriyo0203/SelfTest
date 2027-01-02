-- Safe account cleanup prerequisites for admin-delete-account.
-- Shared tests created by a departing teacher are transferred to the deleting admin.
-- Student attempts are removed; their answers cascade from test_attempts.
-- Teacher classroom rows cascade when the teacher profile is removed.

create or replace function public.prepare_admin_account_deletion(
  p_target_user_id uuid,
  p_admin_user_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public, auth
set row_security = off
as $$
declare
  v_target_role text;
  v_teacher_id text;
  v_attempts_deleted integer := 0;
  v_requests_deleted integer := 0;
  v_tests_transferred integer := 0;
begin
  if p_target_user_id is null or p_admin_user_id is null then
    raise exception 'Target and administrator IDs are required';
  end if;

  if p_target_user_id = p_admin_user_id then
    raise exception 'An administrator cannot delete their own account';
  end if;

  if not exists (
    select 1 from public.profiles
    where id = p_admin_user_id and role = 'admin'
  ) then
    raise exception 'Only an administrator can prepare account deletion';
  end if;

  select role into v_target_role
  from public.profiles
  where id = p_target_user_id
  for update;

  if v_target_role not in ('student', 'teacher') or v_target_role is null then
    raise exception 'Target must be an existing student or teacher';
  end if;

  if v_target_role = 'student' then
    -- Remove attempts first; answers referencing attempt_id cascade.
    delete from public.test_attempts ta
    using public.students s
    where ta.student_id = s.id
      and s.profile_id = p_target_user_id;
    get diagnostics v_attempts_deleted = row_count;

    -- Remove requests made by the departing student.
    delete from public.student_requests
    where student_user_id = p_target_user_id;
    get diagnostics v_requests_deleted = row_count;
  else
    select employee_id into v_teacher_id
    from public.teachers
    where profile_id = p_target_user_id;

    if v_teacher_id is not null then
      -- This FK is NO ACTION, so clear requests linked to this teacher.
      delete from public.student_requests
      where teacher_id = v_teacher_id;
      get diagnostics v_requests_deleted = row_count;
    end if;

    -- Preserve institute tests and their attempts/questions by transferring
    -- ownership to the admin performing the removal.
    update public.tests
    set created_by = p_admin_user_id
    where created_by = p_target_user_id;
    get diagnostics v_tests_transferred = row_count;
  end if;

  return jsonb_build_object(
    'role', v_target_role,
    'attempts_deleted', v_attempts_deleted,
    'requests_deleted', v_requests_deleted,
    'tests_transferred', v_tests_transferred
  );
end;
$$;

revoke all on function public.prepare_admin_account_deletion(uuid, uuid) from public, anon, authenticated;
grant execute on function public.prepare_admin_account_deletion(uuid, uuid) to service_role;
