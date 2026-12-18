import type { Data, Manifest } from "./index";

export type Context = {
  /** Starting roster minus voluntary departures, including disconnected players. */
  players: readonly string[];
  now: number;
  random(): number;
};

export type Result = { memberId: string; points: number; place?: number; durationMs?: number };
export type Transition<S extends Data = Data> = {
  state: S;
  /** Change this opaque ID whenever outstanding commands must expire. */
  roundId: string;
} & (
  | { status: "LIVE"; deadline?: number }
  | { status: "CANCELLED" }
  | { status: "FINISHED"; results: Result[] }
);

type Projection = { view: Data; actions: string[] };
export type Action = { name: string; input: Data; memberId: string };
export type Game<S extends Data, Settings extends Data> = {
  manifest: Manifest;
  settings(value: unknown): value is Settings;
  state(value: unknown): value is S;
  start(context: Context, settings: Settings): Transition<S>;
  /** Only return actions currently authorized for this participant. */
  player(state: S, memberId: string): Projection;
  public(state: S): Data;
  act(state: S, context: Context, action: Action): Transition<S>;
  leave(state: S, context: Context, memberId: string): Transition<S>;
  timeout?(state: S, context: Context): Transition<S>;
  finish?(state: S, context: Context): Transition<S>;
};

export class GameError extends Error {
  constructor(readonly status: 403 | 409 | 422) { super(); }
}

/** Bind the typed implementation before registering heterogeneous games. */
export function defineGame<S extends Data, Settings extends Data>(game: Game<S, Settings>) {
  const { manifest } = game;
  function restore(value: unknown, version: number) {
    if (version !== manifest.stateVersion || !game.state(value)) throw new GameError(409);
    return value;
  }
  function validate(next: Transition<S>, ctx: Context) {
    if (!next.roundId || next.roundId.length > 256 || !game.state(next.state)) throw new GameError(409);
    if (next.status === "LIVE" && next.deadline !== undefined &&
      (!game.timeout || !Number.isSafeInteger(next.deadline) || next.deadline <= ctx.now)) throw new GameError(409);
    return next;
  }
  return {
    manifest,
    settings(value: unknown) {
      if (!game.settings(value)) throw new GameError(422);
      return value;
    },
    start(ctx: Context, settings: unknown) {
      const { min, max } = manifest.players;
      if (ctx.players.length < min || ctx.players.length > max) throw new GameError(409);
      if (!game.settings(settings)) throw new GameError(422);
      return validate(game.start(ctx, settings), ctx);
    },
    load(value: unknown, version: number) {
      const state = restore(value, version);
      return {
        project(memberId?: string): Projection {
          return memberId ? game.player(state, memberId) : { view: game.public(state), actions: [] };
        },
        act(ctx: Context, action: Action) {
          if (!ctx.players.includes(action.memberId) ||
              !game.player(state, action.memberId).actions.includes(action.name)) throw new GameError(403);
          return validate(game.act(state, ctx, action), ctx);
        },
        leave(ctx: Context, memberId: string) {
          return validate(game.leave(state, ctx, memberId), ctx);
        },
        timeout(ctx: Context) {
          if (!game.timeout) throw new GameError(409);
          return validate(game.timeout(state, ctx), ctx);
        },
        finish: game.finish && ((ctx: Context) => validate(game.finish!(state, ctx), ctx)),
      };
    },
  };
}

export type Module = ReturnType<typeof defineGame>;

export class Registry {
  private readonly modules = new Map<string, Module>();

  constructor(games: Module[]) {
    for (const game of games) {
      const { id, sdkMajor, players, stateVersion } = game.manifest;
      if (!id || sdkMajor !== 1 || this.modules.has(id) || !Number.isInteger(stateVersion) || stateVersion < 1 ||
          !Number.isInteger(players.min) || !Number.isInteger(players.max) ||
          players.min < 1 || players.max > 12 || players.min > players.max) throw new GameError(409);
      this.modules.set(id, game);
    }
  }

  get catalog() { return Array.from(this.modules.values(), game => game.manifest); }

  get(id: string) {
    const game = this.modules.get(id);
    if (!game) throw new GameError(422);
    return game;
  }
}
