import { expect, test } from "bun:test";
import { Registry, type Context, type Module, type Transition } from "../server";

export function scenario(game: Module, count = game.manifest.players.min, seed = 1): Context {
  return {
    players: Array.from({ length: count }, (_, i) => "p" + i),
    now: 0,
    random() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 2 ** 32;
    },
  };
}

/** Run for each registered module with a representative valid settings object. */
export function contract(game: Module, settings: unknown) {
  const { id, stateVersion, players } = game.manifest;
  test(id + " restores serialized state and projects without changing it", () => {
    const module = new Registry([game]).get(id);
    for (const count of new Set([players.min, players.max])) {
      const ctx = scenario(module, count);
      const initial: Transition = module.start(ctx, settings);
      expect(initial).toEqual(module.start(scenario(module, count), settings));
      const saved = JSON.stringify(initial.state);
      const state = JSON.parse(saved);
      const loaded = module.load(state, stateVersion);
      expect(loaded.project().actions).toEqual([]);
      for (const player of ctx.players) loaded.project(player);
      expect(state).toEqual(initial.state);
      expect(() => module.load(state, stateVersion + 1)).toThrow();
    }
  });
}
