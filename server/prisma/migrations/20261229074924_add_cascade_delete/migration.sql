-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Match" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "roundNumber" INTEGER NOT NULL,
    "homeTeamId" TEXT NOT NULL,
    "awayTeamId" TEXT NOT NULL,
    "homePoints" REAL NOT NULL DEFAULT 0,
    "awayPoints" REAL NOT NULL DEFAULT 0,
    "homeHits" INTEGER NOT NULL DEFAULT 0,
    "awayHits" INTEGER NOT NULL DEFAULT 0,
    "homeZones" TEXT NOT NULL DEFAULT '{}',
    "awayZones" TEXT NOT NULL DEFAULT '{}',
    "roundCondition" TEXT NOT NULL DEFAULT '{}',
    "matchLog" TEXT NOT NULL DEFAULT '{}',
    "played" BOOLEAN NOT NULL DEFAULT false,
    "playedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Match_homeTeamId_fkey" FOREIGN KEY ("homeTeamId") REFERENCES "Team" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Match_awayTeamId_fkey" FOREIGN KEY ("awayTeamId") REFERENCES "Team" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Match" ("awayHits", "awayPoints", "awayTeamId", "awayZones", "createdAt", "homeHits", "homePoints", "homeTeamId", "homeZones", "id", "matchLog", "played", "playedAt", "roundCondition", "roundNumber") SELECT "awayHits", "awayPoints", "awayTeamId", "awayZones", "createdAt", "homeHits", "homePoints", "homeTeamId", "homeZones", "id", "matchLog", "played", "playedAt", "roundCondition", "roundNumber" FROM "Match";
DROP TABLE "Match";
ALTER TABLE "new_Match" RENAME TO "Match";
CREATE INDEX "Match_roundNumber_idx" ON "Match"("roundNumber");
CREATE INDEX "Match_played_idx" ON "Match"("played");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
