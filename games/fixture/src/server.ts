import { manifest } from "./manifest";
import { defineGame, GameError, type Context } from "@games/sdk/server";

type State = { round: number; draw: number };
function live(round: number, ctx: Context) {
  return {
    status: "LIVE" as const, roundId: String(round), deadline: ctx.now + 60000,
    state: { round, draw: ctx.random() },
  };
}

export const fixture = defineGame<State, Record<string, never>>({
  manifest,
  settings: (s): s is Record<string, never> =>
    !!s && typeof s === "object" && !Array.isArray(s) && !Object.keys(s).length,
  state: (s): s is State => !!s && typeof s === "object" && "round" in s && Number.isInteger(s.round) &&
    "draw" in s && typeof s.draw === "number",
  start: ctx => live(1, ctx),
  public: ({ round }) => ({ round }),
  player: ({ round }) => ({ view: { round, secret: "private" }, actions: ["fixture.advance", "fixture.finish"] }),
  act(state, ctx, { name, input, memberId }) {
    if (Object.keys(input).length) throw new GameError(422);
    if (name === "fixture.advance") return live(state.round + 1, ctx);
    return { status: "FINISHED", state, roundId: String(state.round), results: [{ memberId, points: 100 }] };
  },
  timeout: (state, ctx) => live(state.round + 1, ctx),
  leave: (state, ctx) => ctx.players.length < 2
    ? { status: "CANCELLED", state, roundId: String(state.round) }
    : live(state.round + 1, ctx),
});
