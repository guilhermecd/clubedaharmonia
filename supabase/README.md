# Banco de dados

Postgres no Supabase, um banco só para tudo (monolito). Nomes do banco em inglês.
As migrações ficam em `migrations/`, em ordem de data.

## Comandos

```bash
npx supabase start      # sobe o Supabase local no Docker e aplica as migrações
npx supabase test db    # testes das regras de acesso (supabase/tests/database)
npx supabase db reset   # recria o banco local do zero com as migrações
npx supabase stop       # desliga
```

Painel local (Studio, com o diagrama em Database > Schema Visualizer): http://127.0.0.1:54323

## Regras de acesso (RLS)

- O aluno vê só os próprios dados e as turmas e tarefas das turmas em que está matriculado.
- O professor vê as turmas que dá e os alunos delas, com partidas, respostas e progresso.
- Dono e coordenador da escola cuidam de todas as turmas da escola.
- Sem login, ninguém vê nada.
- Criar escola e entrar na turma com o código só pelas funções `create_school` e `join_classroom`.

## Convenções

- Tabelas no plural, em snake_case.
- Chave estrangeira `<tabela>_id` (`schools_id`, `classrooms_id`), salvo quando o papel importa: `teacher_id`, `student_id`, `created_by`.
- Toda tabela tem `created_at`, `updated_at` (atualizado por trigger) e `deleted_at`.
- Dados de aluno (menores, LGPD): ao pedido de exclusão, apagar de verdade ou tornar anônimo; `deleted_at` não basta.
- Conteúdo da trilha (fases, etapas, jogos, Desafio do dia) fica no código. O banco guarda só a chave de texto (`stage = 'T4'`, `game = 'relampago'`).
- RLS ligada em todas as tabelas. Sem políticas, nada é lido pela API até a migração de políticas.

## Diagrama

```mermaid
erDiagram
  profiles ||--o{ schools_has_profiles : "trabalha em"
  schools  ||--o{ schools_has_profiles : "tem equipe"
  schools  ||--o{ classrooms : "tem turmas"
  profiles ||--o{ classrooms : "professor (teacher_id)"
  classrooms ||--o{ enrollments : "tem alunos"
  profiles ||--o{ enrollments : "aluno (student_id)"
  classrooms ||--o{ assignments : "recebe tarefas"
  profiles ||--o{ assignments : "criada por (created_by)"
  profiles ||--o{ game_sessions : "aluno joga"
  assignments |o--o{ game_sessions : "entrega da tarefa"
  game_sessions ||--o{ answers : "perguntas"
  profiles ||--o{ stage_progress : "progresso na trilha"

  profiles {
    uuid id PK "= auth.users.id"
    text kind "student | teacher"
    text name
    text nickname
    text email
    text instrument "keyboard | guitar"
    text note_naming "solfege | letters"
    text chord_style "brazilian | american"
    boolean colorblind_mode
  }
  schools {
    uuid id PK
    text name
    text trade_name
    text tax_id UK
    text email
    text phone
    text logo_url
  }
  schools_has_profiles {
    uuid schools_id PK,FK
    uuid profiles_id PK,FK
    text role "owner | coordinator | teacher"
  }
  classrooms {
    uuid id PK
    uuid schools_id FK
    uuid teacher_id FK
    text name
    text invite_code UK
    smallint max_accidentals
  }
  enrollments {
    uuid id PK
    uuid classrooms_id FK
    uuid student_id FK
    text nickname "único na turma"
    timestamptz joined_at
    timestamptz left_at
  }
  assignments {
    uuid id PK
    uuid classrooms_id FK
    uuid created_by FK
    text title
    text game
    text stage
    jsonb settings
    timestamptz due_at
  }
  game_sessions {
    uuid id PK
    uuid student_id FK
    uuid assignments_id FK
    text game
    text stage
    text mode "trail | free_practice | daily_challenge | review | assignment"
    date daily_challenge_date
    timestamptz started_at
    timestamptz finished_at
    integer duration_seconds
    integer correct_count
    integer wrong_count
    integer score
  }
  answers {
    uuid id PK
    uuid game_sessions_id FK
    smallint position
    jsonb question
    jsonb answer
    boolean is_correct
    integer time_ms
  }
  stage_progress {
    uuid id PK
    uuid student_id FK
    text stage
    smallint stars "0 a 3"
    integer best_score
    timestamptz completed_at
  }
```

Todas as tabelas também têm `created_at`, `updated_at` e `deleted_at` (omitidos no diagrama).

## Para depois da 1ª versão

`subscriptions` (plano, preço por aluno ativo, vigência), `consents` (LGPD, aceite do responsável), `review_items` (repetição espaçada), `notifications`.
