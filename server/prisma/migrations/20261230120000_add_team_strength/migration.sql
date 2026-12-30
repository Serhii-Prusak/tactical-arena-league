-- AlterTable: Rename seasonPoints to strength
PRAGMA foreign_keys=OFF;

CREATE TABLE "Team_new" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "strength" INTEGER NOT NULL DEFAULT 20,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO "Team_new" ("id", "name", "strength", "createdAt")
SELECT "id", "name", "seasonPoints", "createdAt" FROM "Team";

DROP TABLE "Team";

ALTER TABLE "Team_new" RENAME TO "Team";

CREATE UNIQUE INDEX "Team_name_key" ON "Team"("name");

PRAGMA foreign_keys=ON;
