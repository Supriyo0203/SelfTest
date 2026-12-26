-- Database-backed teacher classrooms: real teacher identity, notes and exams.
-- Apply this migration in Supabase SQL Editor after pulling branch3.

create table if not exists public.classroom_materials (
  id uuid primary key default gen_random_uuid(),
  teacher_id text not null references public.teachers(employee_id) on update cascade on delete cascade,
  title text not null,
  topic text not null,
  folder text not null default 'General',
  storage_path text not null,
  mime_type text,
  size_bytes bigint not null default 0,
  available boolean not null default false,
  allow_download boolean not null default false,
  allow_share boolean not null default false,
  anti_screenshot boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists classroom_materials_teacher_idx on public.classroom_materials(teacher_id, created_at desc);

create table if not exists public.classroom_exams (
  id uuid primary key default gen_random_uuid(),
  teacher_id text not null references public.teachers(employee_id) on update cascade on delete cascade,
  title text not null,
  exam_type text not null default 'QUIZ',
  scheduled_at timestamptz not null,
  exam_data jsonb not null,
  published boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists classroom_exams_teacher_idx on public.classroom_exams(teacher_id, scheduled_at);

alter table public.classroom_materials enable row level security;
alter table public.classroom_exams enable row level security;

drop policy if exists "Teachers manage their classroom materials" on public.classroom_materials;
create policy "Teachers manage their classroom materials" on public.classroom_materials
for all to authenticated
using (exists (select 1 from public.teachers t where t.employee_id = classroom_materials.teacher_id and t.profile_id = auth.uid()))
with check (exists (select 1 from public.teachers t where t.employee_id = classroom_materials.teacher_id and t.profile_id = auth.uid()));

drop policy if exists "Approved students read available classroom materials" on public.classroom_materials;
create policy "Approved students read available classroom materials" on public.classroom_materials
for select to authenticated
using (available and exists (
  select 1 from public.student_requests r
  where r.teacher_id = classroom_materials.teacher_id
    and r.student_user_id = auth.uid()
    and r.status = 'approved'
));

drop policy if exists "Teachers manage their classroom exams" on public.classroom_exams;
create policy "Teachers manage their classroom exams" on public.classroom_exams
for all to authenticated
using (exists (select 1 from public.teachers t where t.employee_id = classroom_exams.teacher_id and t.profile_id = auth.uid()))
with check (exists (select 1 from public.teachers t where t.employee_id = classroom_exams.teacher_id and t.profile_id = auth.uid()));

drop policy if exists "Approved students read published classroom exams" on public.classroom_exams;
create policy "Approved students read published classroom exams" on public.classroom_exams
for select to authenticated
using (published and exists (
  select 1 from public.student_requests r
  where r.teacher_id = classroom_exams.teacher_id
    and r.student_user_id = auth.uid()
    and r.status = 'approved'
));

-- Let a student read their own profile/student row and their approved teacher identity.
grant select on public.profiles, public.students, public.teachers to authenticated;
drop policy if exists "Users can read own profile" on public.profiles;
create policy "Users can read own profile" on public.profiles for select to authenticated using (id = auth.uid());
drop policy if exists "Students can read own student record" on public.students;
create policy "Students can read own student record" on public.students for select to authenticated using (profile_id = auth.uid());
drop policy if exists "Students can read approved classroom teachers" on public.teachers;
create policy "Students can read approved classroom teachers" on public.teachers for select to authenticated
using (
  profile_id = auth.uid()
  or exists (
    select 1 from public.student_requests r
    where r.teacher_id = teachers.employee_id
      and r.student_user_id = auth.uid()
      and r.status = 'approved'
  )
);

-- Private storage bucket for classroom files.
insert into storage.buckets (id, name, public, file_size_limit)
values ('classroom-notes', 'classroom-notes', false, 52428800)
on conflict (id) do update set public = false, file_size_limit = 52428800;

drop policy if exists "Teachers upload to their classroom folder" on storage.objects;
create policy "Teachers upload to their classroom folder" on storage.objects
for insert to authenticated with check (
  bucket_id = 'classroom-notes'
  and exists (select 1 from public.teachers t where t.employee_id = split_part(name, '/', 1) and t.profile_id = auth.uid())
);
drop policy if exists "Teachers manage their classroom files" on storage.objects;
create policy "Teachers manage their classroom files" on storage.objects
for all to authenticated using (
  bucket_id = 'classroom-notes'
  and exists (select 1 from public.teachers t where t.employee_id = split_part(name, '/', 1) and t.profile_id = auth.uid())
) with check (
  bucket_id = 'classroom-notes'
  and exists (select 1 from public.teachers t where t.employee_id = split_part(name, '/', 1) and t.profile_id = auth.uid())
);
drop policy if exists "Approved students read classroom files" on storage.objects;
create policy "Approved students read classroom files" on storage.objects
for select to authenticated using (
  bucket_id = 'classroom-notes'
  and exists (
    select 1 from public.student_requests r
    where r.teacher_id = split_part(name, '/', 1)
      and r.student_user_id = auth.uid()
      and r.status = 'approved'
  )
);

-- One trusted RPC supplies the student's actual linked classrooms without exposing
-- unrelated teacher/profile rows.
create or replace function public.get_my_student_classrooms()
returns table(request_id uuid, teacher_id text, teacher_name text, subject text, status text, created_at timestamptz)
language sql stable security definer
set search_path = public, auth
as $$
  select r.id, r.teacher_id,
         coalesce(nullif(p.full_name, ''), u.email, 'Teacher'),
         coalesce(t.subject, 'General'),
         r.status, r.created_at
  from public.student_requests r
  join public.teachers t on t.employee_id = r.teacher_id
  join public.profiles p on p.id = t.profile_id
  left join auth.users u on u.id = t.profile_id
  where r.student_user_id = auth.uid()
  order by r.created_at desc;
$$;
revoke all on function public.get_my_student_classrooms() from public;
grant execute on function public.get_my_student_classrooms() to authenticated;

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

  return result;
end;
$$;
revoke all on function public.get_student_classroom_resources(text) from public;
grant execute on function public.get_student_classroom_resources(text) to authenticated;
