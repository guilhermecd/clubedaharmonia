-- Clube da Harmonia: access rules (Row Level Security)
--
-- Who sees what
--   * A student sees only their own data and the classrooms and assignments of
--     the classrooms they are enrolled in.
--   * A teacher sees the classrooms they teach and the students enrolled in them,
--     with their sessions, answers and progress.
--   * The owner and coordinators of a school manage every classroom of that school.
--   * Nobody sees anything without logging in (no policy is granted to anon).
--
-- Helper functions live in the "private" schema, which the API does not expose.
-- They are SECURITY DEFINER so that policies can check memberships without
-- recursing into the policies of the tables they read.
--
-- Creating a school and joining a classroom with an invite code go through the
-- functions public.create_school and public.join_classroom, never by direct insert.

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

-- helpers ------------------------------------------------------------------------

-- role of the current user in a school, or null
create or replace function private.school_role(p_school uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select m.role
  from public.schools_has_profiles m
  where m.schools_id = p_school
    and m.profiles_id = (select auth.uid())
    and m.deleted_at is null;
$$;

-- the current user teaches this classroom, or manages its school
create or replace function private.manages_classroom(p_classroom uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.classrooms c
    where c.id = p_classroom
      and c.deleted_at is null
      and (
        c.teacher_id = (select auth.uid())
        or exists (
          select 1
          from public.schools_has_profiles m
          where m.schools_id = c.schools_id
            and m.profiles_id = (select auth.uid())
            and m.role in ('owner', 'coordinator')
            and m.deleted_at is null
        )
      )
  );
$$;

-- the current user is an active student of this classroom
create or replace function private.is_enrolled(p_classroom uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.enrollments e
    where e.classrooms_id = p_classroom
      and e.student_id = (select auth.uid())
      and e.left_at is null
      and e.deleted_at is null
  );
$$;

-- the current user manages a classroom where this student is enrolled
create or replace function private.manages_student(p_student uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.enrollments e
    where e.student_id = p_student
      and e.deleted_at is null
      and private.manages_classroom(e.classrooms_id)
  );
$$;

-- the current user and this profile work at the same school
create or replace function private.is_colleague(p_profile uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.schools_has_profiles mine
    join public.schools_has_profiles theirs on theirs.schools_id = mine.schools_id
    where mine.profiles_id = (select auth.uid())
      and theirs.profiles_id = p_profile
      and mine.deleted_at is null
      and theirs.deleted_at is null
  );
$$;

-- the session belongs to the current user, or to a student the user manages
create or replace function private.can_read_session(p_session uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.game_sessions s
    where s.id = p_session
      and (s.student_id = (select auth.uid()) or private.manages_student(s.student_id))
  );
$$;

revoke all on all functions in schema private from public;
grant execute on all functions in schema private to authenticated;

-- profiles -----------------------------------------------------------------------

create policy "profiles: read own, students taught, colleagues"
  on public.profiles for select to authenticated
  using (
    id = (select auth.uid())
    or private.manages_student(id)
    or private.is_colleague(id)
  );

create policy "profiles: create own"
  on public.profiles for insert to authenticated
  with check (id = (select auth.uid()));

create policy "profiles: update own"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- a user may change their settings, never their kind (student/teacher) or id
revoke update on public.profiles from authenticated, anon;
grant update (name, nickname, email, instrument, note_naming, chord_style, colorblind_mode)
  on public.profiles to authenticated;

-- schools ------------------------------------------------------------------------

create policy "schools: members read"
  on public.schools for select to authenticated
  using (private.school_role(id) is not null);

create policy "schools: owner updates"
  on public.schools for update to authenticated
  using (private.school_role(id) = 'owner')
  with check (private.school_role(id) = 'owner');

-- schools_has_profiles -------------------------------------------------------------

create policy "school staff: members read"
  on public.schools_has_profiles for select to authenticated
  using (private.school_role(schools_id) is not null);

create policy "school staff: owner adds"
  on public.schools_has_profiles for insert to authenticated
  with check (private.school_role(schools_id) = 'owner');

create policy "school staff: owner changes"
  on public.schools_has_profiles for update to authenticated
  using (private.school_role(schools_id) = 'owner')
  with check (private.school_role(schools_id) = 'owner');

create policy "school staff: owner removes"
  on public.schools_has_profiles for delete to authenticated
  using (private.school_role(schools_id) = 'owner' and profiles_id <> (select auth.uid()));

-- classrooms ---------------------------------------------------------------------

create policy "classrooms: managers and students read"
  on public.classrooms for select to authenticated
  using (private.manages_classroom(id) or private.is_enrolled(id));

-- a teacher opens a classroom for themselves; owner and coordinator for any teacher of the school
create policy "classrooms: staff create"
  on public.classrooms for insert to authenticated
  with check (
    (teacher_id = (select auth.uid()) and private.school_role(schools_id) is not null)
    or (private.school_role(schools_id) in ('owner', 'coordinator')
        and exists (
          select 1 from public.schools_has_profiles m
          where m.schools_id = classrooms.schools_id
            and m.profiles_id = classrooms.teacher_id
            and m.deleted_at is null
        ))
  );

create policy "classrooms: managers update"
  on public.classrooms for update to authenticated
  using (private.manages_classroom(id))
  with check (private.school_role(schools_id) is not null);

create policy "classrooms: managers delete"
  on public.classrooms for delete to authenticated
  using (private.manages_classroom(id));

-- enrollments ----------------------------------------------------------------------

create policy "enrollments: own and managers read"
  on public.enrollments for select to authenticated
  using (student_id = (select auth.uid()) or private.manages_classroom(classrooms_id));

-- students join through public.join_classroom; teachers can rename or remove
create policy "enrollments: managers update"
  on public.enrollments for update to authenticated
  using (private.manages_classroom(classrooms_id))
  with check (private.manages_classroom(classrooms_id));

create policy "enrollments: managers delete"
  on public.enrollments for delete to authenticated
  using (private.manages_classroom(classrooms_id));

-- assignments ----------------------------------------------------------------------

create policy "assignments: managers and students read"
  on public.assignments for select to authenticated
  using (private.manages_classroom(classrooms_id) or private.is_enrolled(classrooms_id));

create policy "assignments: managers create"
  on public.assignments for insert to authenticated
  with check (private.manages_classroom(classrooms_id) and created_by = (select auth.uid()));

create policy "assignments: managers update"
  on public.assignments for update to authenticated
  using (private.manages_classroom(classrooms_id))
  with check (private.manages_classroom(classrooms_id));

create policy "assignments: managers delete"
  on public.assignments for delete to authenticated
  using (private.manages_classroom(classrooms_id));

-- game_sessions --------------------------------------------------------------------

create policy "game sessions: own and teachers read"
  on public.game_sessions for select to authenticated
  using (student_id = (select auth.uid()) or private.manages_student(student_id));

create policy "game sessions: student creates own"
  on public.game_sessions for insert to authenticated
  with check (
    student_id = (select auth.uid())
    and (
      assignments_id is null
      or exists (
        select 1 from public.assignments a
        where a.id = assignments_id and private.is_enrolled(a.classrooms_id)
      )
    )
  );

create policy "game sessions: student updates own"
  on public.game_sessions for update to authenticated
  using (student_id = (select auth.uid()))
  with check (student_id = (select auth.uid()));

-- answers --------------------------------------------------------------------------

create policy "answers: own and teachers read"
  on public.answers for select to authenticated
  using (private.can_read_session(game_sessions_id));

create policy "answers: student adds to own session"
  on public.answers for insert to authenticated
  with check (
    exists (
      select 1 from public.game_sessions s
      where s.id = game_sessions_id and s.student_id = (select auth.uid())
    )
  );

-- stage_progress -------------------------------------------------------------------

create policy "stage progress: own and teachers read"
  on public.stage_progress for select to authenticated
  using (student_id = (select auth.uid()) or private.manages_student(student_id));

create policy "stage progress: student creates own"
  on public.stage_progress for insert to authenticated
  with check (student_id = (select auth.uid()));

create policy "stage progress: student updates own"
  on public.stage_progress for update to authenticated
  using (student_id = (select auth.uid()))
  with check (student_id = (select auth.uid()));

-- functions called by the app --------------------------------------------------------

-- a teacher creates a school and becomes its owner
create or replace function public.create_school(p_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_school uuid;
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  if not exists (select 1 from public.profiles p where p.id = v_user and p.kind = 'teacher' and p.deleted_at is null) then
    raise exception 'only teachers can create a school' using errcode = '42501';
  end if;

  insert into public.schools (name) values (p_name) returning id into v_school;
  insert into public.schools_has_profiles (schools_id, profiles_id, role) values (v_school, v_user, 'owner');
  return v_school;
end;
$$;

-- a student joins a classroom with its invite code and a nickname
create or replace function public.join_classroom(p_invite_code text, p_nickname text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_classroom uuid;
  v_nickname text := btrim(p_nickname);
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  if v_nickname is null or length(v_nickname) not between 2 and 30 then
    raise exception 'nickname must have 2 to 30 characters' using errcode = '22023';
  end if;

  select c.id into v_classroom
  from public.classrooms c
  where upper(c.invite_code) = upper(btrim(p_invite_code))
    and c.deleted_at is null;

  if v_classroom is null then
    raise exception 'invalid invite code' using errcode = 'P0002';
  end if;

  insert into public.profiles (id, kind, nickname)
  values (v_user, 'student', v_nickname)
  on conflict (id) do nothing;

  if exists (select 1 from public.profiles p where p.id = v_user and p.kind <> 'student') then
    raise exception 'only students can join a classroom' using errcode = '42501';
  end if;

  insert into public.enrollments (classrooms_id, student_id, nickname)
  values (v_classroom, v_user, v_nickname)
  on conflict (classrooms_id, student_id) do update
    set left_at = null, deleted_at = null, nickname = excluded.nickname;

  return v_classroom;
end;
$$;

revoke all on function public.create_school(text) from public, anon;
revoke all on function public.join_classroom(text, text) from public, anon;
grant execute on function public.create_school(text) to authenticated;
grant execute on function public.join_classroom(text, text) to authenticated;
