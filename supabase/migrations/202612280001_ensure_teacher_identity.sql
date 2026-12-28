-- Ensure every approved teacher has a real row in public.teachers before
-- their Teacher ID is shown or shared with students.
-- Run this migration in the Supabase SQL Editor.

create or replace function public.get_or_create_my_teacher_identity()
returns table (employee_id text, subject text)
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  current_user_id uuid := auth.uid();
  teacher_name_subject text;
  generated_id text;
  existing_row public.teachers%rowtype;
begin
  if current_user_id is null then
    raise exception 'Please sign in to view your Teacher ID.';
  end if;

  if not exists (
    select 1 from public.profiles p
    where p.id = current_user_id and p.role = 'teacher'
  ) then
    raise exception 'This account is not an approved teacher account.';
  end if;

  -- Serialize creation for this account so repeated dashboard loads cannot
  -- create duplicate teacher rows.
  perform pg_advisory_xact_lock(hashtextextended(current_user_id::text, 0));

  select t.* into existing_row
  from public.teachers t
  where t.profile_id = current_user_id
  order by t.employee_id
  limit 1;

  if found then
    return query select existing_row.employee_id, existing_row.subject;
    return;
  end if;

  select coalesce(nullif(trim(u.raw_user_meta_data->>'subject'), ''), 'General')
  into teacher_name_subject
  from auth.users u
  where u.id = current_user_id;

  generated_id := 'TCH-' || upper(substr(replace(current_user_id::text, '-', ''), 1, 8));

  if exists (select 1 from public.teachers t where upper(t.employee_id) = generated_id) then
    raise exception 'Unable to create a unique Teacher ID. Please contact the administrator.';
  end if;

  insert into public.teachers (profile_id, employee_id, subject)
  values (current_user_id, generated_id, coalesce(teacher_name_subject, 'General'))
  returning * into existing_row;

  return query select existing_row.employee_id, existing_row.subject;
end;
$$;

revoke all on function public.get_or_create_my_teacher_identity() from public;
grant execute on function public.get_or_create_my_teacher_identity() to authenticated;
