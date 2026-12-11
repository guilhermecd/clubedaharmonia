-- Access rules: who sees what. Run with `supabase test db`.
--
-- Scenario
--   School A: teacher T1 (owner), classroom A1 (code AAA111) with student S1.
--   School B: teacher T2 (owner), classroom B1 (code BBB222) with student S2.

begin;
create extension if not exists pgtap with schema extensions;
select plan(24);

-- fixtures (as postgres, bypassing RLS) -----------------------------------------------

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 't1@test.local'),
  ('00000000-0000-0000-0000-0000000000b1', 't2@test.local'),
  ('00000000-0000-0000-0000-0000000000a2', null),
  ('00000000-0000-0000-0000-0000000000b2', null),
  ('00000000-0000-0000-0000-0000000000c3', null);

insert into public.profiles (id, kind, name) values
  ('00000000-0000-0000-0000-0000000000a1', 'teacher', 'T1'),
  ('00000000-0000-0000-0000-0000000000b1', 'teacher', 'T2');
insert into public.profiles (id, kind, nickname) values
  ('00000000-0000-0000-0000-0000000000a2', 'student', 'S1'),
  ('00000000-0000-0000-0000-0000000000b2', 'student', 'S2');

insert into public.schools (id, name) values
  ('10000000-0000-0000-0000-00000000000a', 'Escola A'),
  ('10000000-0000-0000-0000-00000000000b', 'Escola B');
insert into public.schools_has_profiles (schools_id, profiles_id, role) values
  ('10000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000a1', 'owner'),
  ('10000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-0000000000b1', 'owner');

insert into public.classrooms (id, schools_id, teacher_id, name, invite_code) values
  ('20000000-0000-0000-0000-00000000000a', '10000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000a1', 'A1', 'AAA111'),
  ('20000000-0000-0000-0000-00000000000b', '10000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-0000000000b1', 'B1', 'BBB222');
insert into public.enrollments (classrooms_id, student_id, nickname) values
  ('20000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000a2', 'S1'),
  ('20000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-0000000000b2', 'S2');

insert into public.game_sessions (id, student_id, game, mode) values
  ('30000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000a2', 'relampago', 'trail'),
  ('30000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-0000000000b2', 'relampago', 'trail');
insert into public.answers (game_sessions_id, position, question, is_correct) values
  ('30000000-0000-0000-0000-00000000000a', 0, '{}', true),
  ('30000000-0000-0000-0000-00000000000b', 0, '{}', false);

-- not logged in ------------------------------------------------------------------------

set local role anon;
select is((select count(*) from public.profiles)::int, 0, 'anon: sees no profile');
select is((select count(*) from public.game_sessions)::int, 0, 'anon: sees no session');

-- student S1 ---------------------------------------------------------------------------

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000a2", "role": "authenticated"}';

select is((select count(*) from public.profiles)::int, 1, 'S1: sees only own profile');
select is((select count(*) from public.classrooms)::int, 1, 'S1: sees only own classroom');
select is((select count(*) from public.game_sessions)::int, 1, 'S1: sees only own sessions');
select is((select count(*) from public.answers)::int, 1, 'S1: sees only own answers');
select is((select count(*) from public.schools)::int, 0, 'S1: sees no school');

select throws_ok(
  $$update public.profiles set kind = 'teacher' where id = '00000000-0000-0000-0000-0000000000a2'$$,
  '42501', null, 'S1: cannot turn into a teacher'
);
select lives_ok(
  $$update public.profiles set chord_style = 'american' where id = '00000000-0000-0000-0000-0000000000a2'$$,
  'S1: can change own settings'
);
select throws_ok(
  $$insert into public.game_sessions (student_id, game, mode) values ('00000000-0000-0000-0000-0000000000b2', 'relampago', 'trail')$$,
  '42501', null, 'S1: cannot create a session for another student'
);
select throws_ok(
  $$insert into public.answers (game_sessions_id, position, question, is_correct) values ('30000000-0000-0000-0000-00000000000b', 1, '{}', true)$$,
  '42501', null, 'S1: cannot answer in another student''s session'
);
select throws_ok(
  $$select public.create_school('Escola do aluno')$$,
  '42501', null, 'S1: cannot create a school'
);
select throws_ok(
  $$select public.join_classroom('XXX999', 'S1')$$,
  'P0002', null, 'S1: invalid invite code is refused'
);

-- teacher T1 ---------------------------------------------------------------------------

set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000a1", "role": "authenticated"}';

select is(
  (select count(*) from public.profiles where kind = 'student')::int, 1,
  'T1: sees only the students of own classrooms'
);
select is((select count(*) from public.game_sessions)::int, 1, 'T1: sees sessions of own students only');
select is((select count(*) from public.answers)::int, 1, 'T1: sees answers of own students only');
select is((select count(*) from public.schools)::int, 1, 'T1: sees only own school');
select throws_ok(
  $$insert into public.classrooms (schools_id, teacher_id, name, invite_code)
    values ('10000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-0000000000a1', 'Intrusa', 'ZZZ000')$$,
  '42501', null, 'T1: cannot create a classroom in another school'
);
select isnt(public.create_school('Escola A2'), null, 'T1: creates a school through create_school');
select is((select count(*) from public.schools)::int, 2, 'T1: becomes owner of the new school');

-- a new student joins classroom B1 with its code ---------------------------------------

set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000c3", "role": "authenticated"}';

select is(
  public.join_classroom(' bbb222 ', 'Lia'), '20000000-0000-0000-0000-00000000000b'::uuid,
  'new student: joins with the invite code, ignoring case and spaces'
);
select is((select count(*) from public.classrooms)::int, 1, 'new student: now sees classroom B1');

-- teacher T2 sees the new student, T1 does not -----------------------------------------

set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000b1", "role": "authenticated"}';
select is(
  (select count(*) from public.profiles where kind = 'student')::int, 2,
  'T2: sees S2 and the new student'
);

set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-0000000000a1", "role": "authenticated"}';
select is(
  (select count(*) from public.profiles where id = '00000000-0000-0000-0000-0000000000c3')::int, 0,
  'T1: does not see the student of another school'
);

select * from finish();
rollback;
