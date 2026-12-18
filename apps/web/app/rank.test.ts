import { expect, test } from "bun:test";
import { rank } from "./rank";

test("shared places use exact totals before display rounding and skip occupied ranks", () => {
  const players = [52.1, 52.3, 52.3, 0].map((score, i) => ({ id: String(i), avatar: "", name: "Player", score }));
  expect(rank(players).map(p => [p.id, p.rank])).toEqual([["1", 1], ["2", 1], ["0", 3], ["3", 4]]);
  expect(players[0].score).toBe(52.1);
});
