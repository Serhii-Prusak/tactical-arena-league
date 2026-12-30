-- Add season tracking fields
PRAGMA foreign_keys=OFF;

-- Create new Season table with tracking fields
CREATE TABLE "Season_new" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "seasonNumber" INTEGER NOT NULL DEFAULT 1,
    "currentRound" INTEGER NOT NULL DEFAULT 1,
    "totalRounds" INTEGER NOT NULL DEFAULT 15,
    "completed" BOOLEAN NOT NULL DEFAULT 0,
    "completedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Copy existing data
INSERT INTO "Season_new" ("id", "currentRound", "totalRounds", "createdAt")
SELECT "id", "currentRound", "totalRounds", "createdAt" FROM "Season";

-- Drop old table
DROP TABLE "Season";

-- Rename new table
ALTER TABLE "Season_new" RENAME TO "Season";

-- Create indexes
CREATE INDEX "Season_seasonNumber_idx" ON "Season"("seasonNumber");
CREATE INDEX "Season_completed_idx" ON "Season"("completed");

PRAGMA foreign_keys=ON;
