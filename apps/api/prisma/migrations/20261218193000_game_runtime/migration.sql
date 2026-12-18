ALTER TABLE "Room" ADD COLUMN "lobbyId" TEXT;
UPDATE "Room" SET "lobbyId" = gen_random_uuid()::text;
ALTER TABLE "Room" ALTER COLUMN "lobbyId" SET NOT NULL;
ALTER TABLE "RoomMember"
  ADD COLUMN "ready" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "initial" DOUBLE PRECISION,
  ADD COLUMN "score" DOUBLE PRECISION;
ALTER TABLE "Match"
  ADD COLUMN "release" TEXT,
  ADD COLUMN "roundId" TEXT,
  ADD COLUMN "deadline" TIMESTAMPTZ(3);
CREATE INDEX "Match_deadline_idx" ON "Match"("deadline");
ALTER TABLE "MatchPlayer"
  ADD COLUMN "points" DOUBLE PRECISION CHECK ("points" BETWEEN 0 AND 100),
  ADD COLUMN "place" INTEGER,
  ADD COLUMN "durationMs" INTEGER;
