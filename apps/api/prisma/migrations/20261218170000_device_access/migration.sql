-- CreateEnum
CREATE TYPE "DeviceMode" AS ENUM ('DISPLAY', 'PLAYER');

-- AlterTable
ALTER TABLE "Room" ADD COLUMN     "hostEpoch" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "hostId" TEXT;

-- AlterTable
ALTER TABLE "RoomMember" ADD COLUMN     "seated" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "Session" (
    "id" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "guestId" TEXT NOT NULL,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,
    "revoked" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RoomDevice" (
    "roomId" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "memberId" TEXT,
    "mode" "DeviceMode" NOT NULL,
    "revoked" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "RoomDevice_pkey" PRIMARY KEY ("roomId","sessionId")
);

-- CreateTable
CREATE TABLE "Pairing" (
    "roomId" TEXT NOT NULL,
    "requestId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "hostEpoch" INTEGER NOT NULL,
    "initiatorId" TEXT NOT NULL,
    "phoneId" TEXT,
    "matchCode" TEXT,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Pairing_pkey" PRIMARY KEY ("roomId")
);

-- CreateTable
CREATE TABLE "Receipt" (
    "sessionId" TEXT NOT NULL,
    "commandId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "roomId" TEXT NOT NULL,
    "fingerprint" TEXT NOT NULL,
    "revision" INTEGER NOT NULL,
    "requestId" TEXT,

    CONSTRAINT "Receipt_pkey" PRIMARY KEY ("sessionId","action","commandId")
);

-- CreateIndex
CREATE UNIQUE INDEX "Session_tokenHash_key" ON "Session"("tokenHash");

-- CreateIndex
CREATE UNIQUE INDEX "Pairing_requestId_key" ON "Pairing"("requestId");

-- AddForeignKey
ALTER TABLE "Session" ADD CONSTRAINT "Session_guestId_fkey" FOREIGN KEY ("guestId") REFERENCES "Guest"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RoomDevice" ADD CONSTRAINT "RoomDevice_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "Room"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RoomDevice" ADD CONSTRAINT "RoomDevice_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "Session"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RoomDevice" ADD CONSTRAINT "RoomDevice_roomId_memberId_fkey" FOREIGN KEY ("roomId", "memberId") REFERENCES "RoomMember"("roomId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pairing" ADD CONSTRAINT "Pairing_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "Room"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Receipt" ADD CONSTRAINT "Receipt_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "Session"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Receipt" ADD CONSTRAINT "Receipt_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "Room"("id") ON DELETE CASCADE ON UPDATE CASCADE;
