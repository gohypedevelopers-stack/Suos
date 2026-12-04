ALTER TABLE "collections" ADD COLUMN "position" INTEGER NOT NULL DEFAULT 0;

-- Preserve the existing display order when introducing manual ordering.
WITH ranked AS (
  SELECT "id", ROW_NUMBER() OVER (ORDER BY "updatedAt" DESC, "id" ASC) - 1 AS position
  FROM "collections"
)
UPDATE "collections" SET "position" = ranked.position
FROM ranked WHERE "collections"."id" = ranked."id";
