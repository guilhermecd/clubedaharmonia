-- Clube da Harmonia: initial schema (1st version)
--
-- Conventions
--   * Everything in English; tables in plural snake_case.
--   * Foreign keys named <table>_id (schools_id, classrooms_id...), except
--     when the role matters (teacher_id, student_id, created_by).
--   * Every table has created_at, updated_at, deleted_at.
--     deleted_at is a soft delete for school data. Student data (minors, LGPD)
--     must be really deleted or anonymized when requested, not only soft deleted.
--   * Trail content (phases, stages, games, daily challenge) lives in code
--     (packages/jogos, packages/teoria). The database stores only their text keys,
--     e.g. stage = 'T4', game = 'relampago'.
--   * Row Level Security is enabled on every table with no policies yet, so
--     nothing is readable through the API until the policies migration.

create extension if not exists pgcrypto;

-- updated_at trigger ---------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- profiles: anyone who uses the app (student, teacher, school owner) ---------

create table public.profiles (
  id               uuid primary key references auth.users (id) on delete cascade,
  kind             text not null check (kind in ('student', 'teacher')),
  name             text,                        -- teachers; students may leave it empty
  nickname         text,                        -- students log in with class code + nickname
  email            text,                        -- teachers only; students have none
  instrument       text check (instrument in ('keyboard', 'guitar')),
  note_naming      text not null default 'solfege' check (note_naming in ('solfege', 'letters')),
  chord_style      text not null default 'brazilian' check (chord_style in ('brazilian', 'american')),
  colorblind_mode  boolean not null default false,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  deleted_at       timestamptz
);

-- schools: the paying customer. A private teacher is a school of one. ---------

create table public.schools (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  trade_name  text,
  tax_id      text unique,                      -- CNPJ or CPF
  email       text,
  phone       text,
  logo_url    text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  deleted_at  timestamptz
);

-- who works at which school ----------------------------------------------------

create table public.schools_has_profiles (
  schools_id   uuid not null references public.schools (id) on delete cascade,
  profiles_id  uuid not null references public.profiles (id) on delete cascade,
  role         text not null check (role in ('owner', 'coordinator', 'teacher')),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  deleted_at   timestamptz,
  primary key (schools_id, profiles_id)
);

-- classrooms (turmas) ------------------------------------------------------------

create table public.classrooms (
  id               uuid primary key default gen_random_uuid(),
  schools_id       uuid not null references public.schools (id) on delete cascade,
  teacher_id       uuid not null references public.profiles (id),
  name             text not null,
  invite_code      text not null unique,          -- students type it to join
  max_accidentals  smallint not null default 7 check (max_accidentals between 0 and 7),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  deleted_at       timestamptz
);

create index classrooms_schools_id_idx on public.classrooms (schools_id);
create index classrooms_teacher_id_idx on public.classrooms (teacher_id);

-- enrollments: student in a classroom -------------------------------------------

create table public.enrollments (
  id             uuid primary key default gen_random_uuid(),
  classrooms_id  uuid not null references public.classrooms (id) on delete cascade,
  student_id     uuid not null references public.profiles (id) on delete cascade,
  nickname       text not null,                  -- as shown to the teacher in this class
  joined_at      timestamptz not null default now(),
  left_at        timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  deleted_at     timestamptz,
  unique (classrooms_id, student_id)
);

-- the same nickname cannot be used twice in the same class
create unique index enrollments_classroom_nickname_uq
  on public.enrollments (classrooms_id, lower(nickname))
  where deleted_at is null;

create index enrollments_student_id_idx on public.enrollments (student_id);

-- assignments: challenges a teacher gives to a class ---------------------------

create table public.assignments (
  id             uuid primary key default gen_random_uuid(),
  classrooms_id  uuid not null references public.classrooms (id) on delete cascade,
  created_by     uuid not null references public.profiles (id),
  title          text not null,
  game           text not null,                  -- key from packages/jogos
  stage          text,                           -- key from the trail, e.g. 'T4'
  settings       jsonb not null default '{}'::jsonb,
  due_at         timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  deleted_at     timestamptz
);

create index assignments_classrooms_id_idx on public.assignments (classrooms_id);

-- game_sessions: every round played, from any of the student's paths ----------

create table public.game_sessions (
  id                    uuid primary key default gen_random_uuid(),
  student_id            uuid not null references public.profiles (id) on delete cascade,
  game                  text not null,
  stage                 text,
  mode                  text not null check (mode in ('trail', 'free_practice', 'daily_challenge', 'review', 'assignment')),
  assignments_id        uuid references public.assignments (id) on delete set null,
  daily_challenge_date  date,
  started_at            timestamptz not null default now(),
  finished_at           timestamptz,
  duration_seconds      integer check (duration_seconds >= 0),
  correct_count         integer not null default 0 check (correct_count >= 0),
  wrong_count           integer not null default 0 check (wrong_count >= 0),
  score                 integer not null default 0,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  deleted_at            timestamptz,
  check (mode <> 'assignment' or assignments_id is not null),
  check (mode <> 'daily_challenge' or daily_challenge_date is not null)
);

create index game_sessions_student_started_idx on public.game_sessions (student_id, started_at desc);
create index game_sessions_assignments_id_idx on public.game_sessions (assignments_id) where assignments_id is not null;

-- one daily challenge result per student per day
create unique index game_sessions_daily_challenge_uq
  on public.game_sessions (student_id, daily_challenge_date)
  where mode = 'daily_challenge' and deleted_at is null;

-- answers: each question of a session (feeds Review and teacher reports) -----

create table public.answers (
  id                uuid primary key default gen_random_uuid(),
  game_sessions_id  uuid not null references public.game_sessions (id) on delete cascade,
  position          smallint not null check (position >= 0),
  question          jsonb not null,
  answer            jsonb,
  is_correct        boolean not null,
  time_ms           integer check (time_ms >= 0),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  deleted_at        timestamptz,
  unique (game_sessions_id, position)
);

-- stage_progress: where the student is on the trail -----------------------------

create table public.stage_progress (
  id            uuid primary key default gen_random_uuid(),
  student_id    uuid not null references public.profiles (id) on delete cascade,
  stage         text not null,
  stars         smallint not null default 0 check (stars between 0 and 3),
  best_score    integer not null default 0,
  completed_at  timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  deleted_at    timestamptz,
  unique (student_id, stage)
);

-- updated_at triggers and RLS on every table -----------------------------------

do $$
declare
  t text;
begin
  foreach t in array array[
    'profiles', 'schools', 'schools_has_profiles', 'classrooms', 'enrollments',
    'assignments', 'game_sessions', 'answers', 'stage_progress'
  ]
  loop
    execute format(
      'create trigger %I before update on public.%I for each row execute function public.set_updated_at()',
      t || '_set_updated_at', t
    );
    execute format('alter table public.%I enable row level security', t);
  end loop;
end;
$$;
