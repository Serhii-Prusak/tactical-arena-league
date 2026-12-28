-- CreateTable
CREATE TABLE "Team" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "seasonPoints" INTEGER NOT NULL DEFAULT 20,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "Match" (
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
    CONSTRAINT "Match_homeTeamId_fkey" FOREIGN KEY ("homeTeamId") REFERENCES "Team" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Match_awayTeamId_fkey" FOREIGN KEY ("awayTeamId") REFERENCES "Team" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Season" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "currentRound" INTEGER NOT NULL DEFAULT 1,
    "totalRounds" INTEGER NOT NULL DEFAULT 15,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateIndex
CREATE UNIQUE INDEX "Team_name_key" ON "Team"("name");

-- CreateIndex
CREATE INDEX "Match_roundNumber_idx" ON "Match"("roundNumber");

-- CreateIndex
CREATE INDEX "Match_played_idx" ON "Match"("played");
