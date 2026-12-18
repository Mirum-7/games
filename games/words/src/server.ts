import { defineGame, GameError, type Transition } from "@games/sdk/server";
import { manifest, type View } from "./manifest";

type Settings = { hiddenRecipients: boolean };
type Player = {
  memberId: string;
  revision: number;
  word: string | null;
  previousWord: string | null;
  left: boolean;
  place?: number;
  durationMs?: number;
};
type State = Settings & {
  // Each member writes for the next one, wrapping at the end. Never project this order.
  cycle: Player[];
  phase: View["phase"];
  startedAt: number | null;
};

function validWord(value: unknown): value is string {
  return typeof value === "string" && value.length > 0 && value.length <= 80 &&
    value.trim() === value && !/[\r\n\uD800-\uDFFF]/u.test(value) && !value.includes("\0");
}

function validState(value: unknown): value is State {
  if (!value || typeof value !== "object") return false;
  const { hiddenRecipients, cycle, phase, startedAt } = value as State;
  if (typeof hiddenRecipients !== "boolean" || !Array.isArray(cycle) ||
      cycle.length < manifest.players.min || cycle.length > manifest.players.max ||
      new Set(cycle.map(p => p?.memberId)).size !== cycle.length) return false;
  const setup = phase === "setup";
  if (!setup && phase !== "guessing" && phase !== "finished") return false;
  if (setup ? startedAt !== null : !Number.isSafeInteger(startedAt)) return false;
  const places = cycle.flatMap(p => p?.place === undefined ? [] : [p.place]);
  return cycle.every(p => p && typeof p.memberId === "string" && !!p.memberId &&
    Number.isSafeInteger(p.revision) && p.revision >= 1 && typeof p.left === "boolean" &&
    (!setup || !p.left) && ((setup && p.word === null) || validWord(p.word)) &&
    (p.previousWord === null || (p.word === null && validWord(p.previousWord))) &&
    (p.place === undefined ? p.durationMs === undefined :
      !setup && Number.isSafeInteger(p.durationMs) && p.durationMs! >= 0)) &&
    places.every((_, index) => places.includes(index + 1));
}

function view({ phase, startedAt, cycle, hiddenRecipients }: State, id?: string): View {
  const index = cycle.findIndex(p => p.memberId === id && !p.left);
  const self = cycle[index];
  const players = cycle.map(({ memberId, word, left, place, durationMs }, i) => {
    const reveal = phase === "finished" || (phase === "guessing" && self && (self.place || memberId !== id));
    return {
      memberId, left, ready: word !== null,
      ...(place && { place, durationMs }),
      ...(reveal && { word: cycle[(i + cycle.length - 1) % cycle.length].word! }),
    };
  }).sort((a, b) => a.memberId.localeCompare(b.memberId));
  const result: View = { phase, startedAt, players };
  if (self) {
    result.self = self.memberId;
    if (phase === "setup" && !self.word) {
      result.assignment = {
        version: String(self.revision), changed: self.revision > 1,
        ...(!hiddenRecipients && { recipient: cycle[(index + 1) % cycle.length].memberId }),
        ...(self.previousWord && { previousWord: self.previousWord }),
      };
    }
  }
  return result;
}

function finish(state: State): Transition<State> {
  if (state.phase !== "guessing") throw new GameError(409);
  const count = state.cycle.length;
  return {
    status: "FINISHED", roundId: "finished", state: { ...state, phase: "finished" },
    results: state.cycle.map(({ memberId, place, durationMs }) => place ?
      { memberId, place, durationMs, points: 100 * (count - place + 1) / count } : { memberId, points: 0 })
      .sort((a, b) => a.memberId.localeCompare(b.memberId)),
  };
}

function advance(state: State): Transition<State> {
  if (state.phase === "guessing" && state.cycle.every(p => p.left || p.place)) return finish(state);
  return { status: "LIVE", state, roundId: state.phase };
}

const game = defineGame<State, Settings>({
  manifest,
  settings: (s): s is Settings => !!s && typeof s === "object" && Object.keys(s).length === 1 &&
    "hiddenRecipients" in s && typeof s.hiddenRecipients === "boolean",
  state: validState,
  start(ctx, settings) {
    const cycle = ctx.players.map(memberId => ({ memberId, revision: 1, word: null, previousWord: null, left: false }));
    for (let i = cycle.length - 1; i > 0; i--) {
      const j = Math.floor(ctx.random() * (i + 1));
      [cycle[i], cycle[j]] = [cycle[j], cycle[i]];
    }
    return advance({ ...settings, phase: "setup", startedAt: null, cycle });
  },
  public: state => view(state),
  player(state, id) {
    const personal = view(state, id);
    const canGuess = personal.phase === "guessing" && personal.self && !personal.players.find(p => p.memberId === id)?.place;
    return { view: personal, actions: personal.assignment ? ["words.submit"] : canGuess ? ["words.guess"] : [] };
  },
  act(state, ctx, { memberId, input, name }) {
    const cycle = state.cycle.slice();
    const i = cycle.findIndex(p => p.memberId === memberId);
    if (name === "words.submit") {
      const word = typeof input.word === "string" && input.word.trim();
      if (Object.keys(input).length !== 2 || typeof input.version !== "string" || !validWord(word)) throw new GameError(422);
      if (input.version !== String(cycle[i].revision)) throw new GameError(409);
      cycle[i] = { ...cycle[i], word, previousWord: null };
      return advance(cycle.every(p => p.word) ? { ...state, cycle, phase: "guessing", startedAt: ctx.now } : { ...state, cycle });
    }
    if (Object.keys(input).length) throw new GameError(422);
    cycle[i] = { ...cycle[i], place: cycle.filter(p => p.place).length + 1, durationMs: Math.max(0, ctx.now - state.startedAt!) };
    return advance({ ...state, cycle });
  },
  leave(state, ctx, id) {
    if (state.phase === "guessing") {
      return advance({ ...state, cycle: state.cycle.map(p => p.memberId === id ? { ...p, left: true } : p) });
    }
    if (ctx.players.length < manifest.players.min) return { status: "CANCELLED", state, roundId: state.phase };
    const cycle = state.cycle.slice();
    const i = cycle.findIndex(p => p.memberId === id);
    const prior = (i + cycle.length - 1) % cycle.length;
    const author = cycle[prior];
    cycle[prior] = { ...author, revision: author.revision + 1, previousWord: author.word ?? author.previousWord, word: null };
    cycle.splice(i, 1);
    return advance({ ...state, cycle });
  },
  finish,
});

// Host actions are advertised from the loaded module's capabilities.
export const words = {
  ...game,
  load(value: unknown, version: number) {
    const loaded = game.load(value, version);
    if ((value as State).phase !== "guessing") loaded.finish = undefined;
    return loaded;
  },
};
