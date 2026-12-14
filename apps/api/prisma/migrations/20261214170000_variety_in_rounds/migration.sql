-- Variety in a round: some parts have fewer levels, and a Revisão error is about its subject
-- whatever the type of the question was.

-- 1. A level that no longer exists becomes the last one of the part. Good rounds stay, up to one
--    less than the part needs while it is not done; a part already done stays done.
UPDATE "stage_progress" AS p
SET
  "level" = part."levels",
  "good_rounds" = CASE WHEN p."completed_at" IS NULL THEN LEAST(p."good_rounds", 1) ELSE p."good_rounds" END,
  "updated_at" = now()
FROM (VALUES ('T1.1', 1), ('T2.1', 1), ('T2.2', 1), ('T3.1', 2), ('T3.3', 1)) AS part ("substage", "levels")
WHERE p."substage" = part."substage" AND p."level" > part."levels";

UPDATE "game_sessions" AS s
SET "level" = part."levels", "updated_at" = now()
FROM (VALUES ('T1.1', 1), ('T2.1', 1), ('T2.2', 1), ('T3.1', 2), ('T3.3', 1)) AS part ("substage", "levels")
WHERE s."substage" = part."substage" AND s."level" > part."levels";

-- 2. New names of the subjects. "Toque o Mi" (find:note:E), "Que nota é esta?" (name:key:E) and
--    "Toque outro Mi" (find:octave:E) are all the Mi: note:E. Levels of T1.1 and T3.1 move too:
--    the lines of T3.1 (old level 2) are on level 1 now, and lines with spaces (3) on level 2.
CREATE TEMPORARY TABLE "moved_review_items" AS
WITH renamed AS (
  SELECT
    "id", "student_id", "classrooms_id", "substage", "misses", "resolved_at", "deleted_at", "updated_at",
    CASE
      WHEN "target" ~ '^find:(note|allNotes|octave):[A-G]$' OR "target" ~ '^name:key:[A-G]$'
        THEN 'note:' || right("target", 1)
      WHEN "substage" = 'T1.1' AND "target" = 'listen:L2' THEN 'listen:L1'
      WHEN "substage" = 'T3.1' AND "target" = 'staff:L2' THEN 'staff:L1'
      WHEN "substage" = 'T3.1' AND "target" = 'staff:L3' THEN 'staff:L2'
      ELSE "target"
    END AS "target"
  FROM "review_items"
)
SELECT
  "id",
  "target",
  -- two old subjects may be one now: the one still to review stays, with the errors of both
  row_number() OVER (
    subject ORDER BY ("deleted_at" IS NULL) DESC, ("resolved_at" IS NULL) DESC, "updated_at" DESC, "id"
  ) AS "place",
  sum("misses") OVER (PARTITION BY "student_id", "classrooms_id", "substage", "target") AS "misses"
FROM renamed
WINDOW subject AS (PARTITION BY "student_id", "classrooms_id", "substage", "target");

DELETE FROM "review_items" WHERE "id" IN (SELECT "id" FROM "moved_review_items" WHERE "place" > 1);

-- in two steps, so that a new name never meets an old one still to be renamed (T3.1: L3 -> L2 -> L1)
UPDATE "review_items" AS r
SET "target" = 'moving:' || m."target"
FROM "moved_review_items" AS m
WHERE r."id" = m."id" AND (r."target" <> m."target" OR r."misses" <> m."misses");

UPDATE "review_items" AS r
SET "target" = m."target", "misses" = LEAST(m."misses", 32767), "updated_at" = now()
FROM "moved_review_items" AS m
WHERE r."id" = m."id" AND r."target" = 'moving:' || m."target";

DROP TABLE "moved_review_items";
