-- Tighten student access to classroom files.
-- Students may read a file only when its matching classroom material is currently available
-- and they have an approved request for that teacher.
drop policy if exists "Approved students read classroom files" on storage.objects;
create policy "Approved students read available classroom files" on storage.objects
for select to authenticated using (
  bucket_id = 'classroom-notes'
  and exists (
    select 1
    from public.classroom_materials m
    join public.student_requests r
      on r.teacher_id = m.teacher_id
     and r.student_user_id = auth.uid()
     and r.status = 'approved'
    where m.storage_path = storage.objects.name
      and m.available = true
  )
);

-- Keep the resource RPC restricted to approved students and only return available notes.
-- allow_download and allow_share are returned as metadata so the client can display
-- the controls the teacher enabled. They are not DRM: a student who can view a file
-- may still capture its contents or copy a signed URL.
create or replace function public.get_student_classroom_resources(p_teacher_id text)
returns jsonb
language plpgsql stable security definer
set search_path = public, auth
as $$
declare result jsonb;
begin
  if auth.uid() is null or not exists (
    select 1 from public.student_requests r
    where r.student_user_id = auth.uid()
      and r.teacher_id = upper(trim(p_teacher_id))
      and r.status = 'approved'
  ) then
    raise exception 'You must be approved to view this classroom.';
  end if;

  select jsonb_build_object(
    'teacher', jsonb_build_object(
      'id', t.employee_id,
      'name', coalesce(nullif(p.full_name, ''), u.email, 'Teacher'),
      'subject', coalesce(t.subject, 'General')
    ),
    'materials', coalesce((
      select jsonb_agg(to_jsonb(m) order by m.created_at desc)
      from public.classroom_materials m
      where m.teacher_id = t.employee_id and m.available = true
    ), '[]'::jsonb),
    'exams', coalesce((
      select jsonb_agg(to_jsonb(e) order by e.scheduled_at asc)
      from public.classroom_exams e
      where e.teacher_id = t.employee_id and e.published = true
    ), '[]'::jsonb)
  ) into result
  from public.teachers t
  join public.profiles p on p.id = t.profile_id
  left join auth.users u on u.id = t.profile_id
  where t.employee_id = upper(trim(p_teacher_id));

  if result is null then
    raise exception 'Teacher classroom not found.';
  end if;
  return result;
end;
$$;

revoke all on function public.get_student_classroom_resources(text) from public;
grant execute on function public.get_student_classroom_resources(text) to authenticated;
