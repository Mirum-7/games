import type { RoomSnapshot } from "@games/api";

export function rank(players: RoomSnapshot["standings"]) {
  const sorted = [...players].sort((a, b) => b.score - a.score);
  let place = 0;
  return sorted.map((player, index) => {
    if (!index || sorted[index - 1].score !== player.score) place = index + 1;
    return { ...player, rank: place };
  });
}
