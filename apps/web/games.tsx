import type { ReactNode } from "react";
import type { RoomSnapshot } from "@games/api";
import { assignmentVersion, client as words, WordsRoom } from "@games/words/client";

export const games = [{ ...words, actionVersion: assignmentVersion }];

export function GameContext({ room, children }: { room: RoomSnapshot; children: ReactNode }) {
  if (room.match?.gameId !== words.manifest.id) return children;
  return <WordsRoom value={{
    serverTime: room.serverTime,
    names: Object.fromEntries(room.standings.map(({ id, name, avatar }) => [id, { name, avatar }])),
  }}>
    {children}
  </WordsRoom>;
}
