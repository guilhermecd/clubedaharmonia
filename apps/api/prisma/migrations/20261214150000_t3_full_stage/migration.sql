-- T3 had one provisional part, "T3.1" (the Relâmpago on the treble clef, one level). Now it has
-- 8 parts and T3.1 is "Linhas e espaços". What the old part asked is today's T3.5, level 2.

-- 1. Who finished the provisional T3 keeps T3 finished: every part done, on its last level.
INSERT INTO "stage_progress" (
  "id", "student_id", "classrooms_id", "stage", "substage", "level", "good_rounds",
  "unlocked_by", "unlocked_by_user_id", "card_seen_at", "completed_at", "created_at", "updated_at"
)
SELECT
  gen_random_uuid(), p."student_id", p."classrooms_id", 'T3', part."substage", part."level", part."good_rounds",
  p."unlocked_by", p."unlocked_by_user_id", p."completed_at", p."completed_at", p."created_at", now()
FROM "stage_progress" p
CROSS JOIN (
  VALUES ('T3.2', 2, 2), ('T3.3', 2, 2), ('T3.4', 2, 2), ('T3.5', 2, 2), ('T3.6', 3, 2), ('T3.7', 2, 2), ('T3.8', 2, 3)
) AS part ("substage", "level", "good_rounds")
WHERE p."substage" = 'T3.1' AND p."completed_at" IS NOT NULL AND p."deleted_at" IS NULL
ON CONFLICT DO NOTHING;

UPDATE "stage_progress"
SET "level" = 3, "good_rounds" = 2, "updated_at" = now()
WHERE "substage" = 'T3.1' AND "completed_at" IS NOT NULL;

-- 2. Who was in the middle of it starts at the new T3.1, from its first level and its card.
UPDATE "stage_progress"
SET "level" = 1, "good_rounds" = 0, "card_seen_at" = NULL, "updated_at" = now()
WHERE "substage" = 'T3.1' AND "completed_at" IS NULL;

-- 3. Rounds left open are closed (no seed = "this round is closed"): the new T3.1 would grade
--    them with other questions. Their answers and time stay in the report.
UPDATE "game_sessions"
SET "seed" = NULL, "updated_at" = now()
WHERE "substage" = 'T3.1' AND "finished_at" IS NULL AND "questions" IS NULL;

-- 4. Old rounds and errors move to T3.5, so nothing calls them "Linhas e espaços".
UPDATE "game_sessions"
SET "questions" = replace("questions"::text, '"substage": "T3.1"', '"substage": "T3.5"')::jsonb, "updated_at" = now()
WHERE "questions"::text LIKE '%"substage": "T3.1"%';

UPDATE "game_sessions"
SET "substage" = 'T3.5', "level" = CASE WHEN "level" IS NULL THEN NULL ELSE 2 END, "updated_at" = now()
WHERE "substage" = 'T3.1';

UPDATE "review_items"
SET "substage" = 'T3.5', "updated_at" = now()
WHERE "substage" = 'T3.1' AND "target" LIKE 'staff:%';
