# Game SDK and runtime

The SDK defines what a game may ask of the platform and what the platform may ask of a game. The runtime implements that contract. A game must keep working when platform internals change without changing the contract.

## Dependencies

| Consumer | Allowed dependencies |
| --- | --- |
| Web shell | Client catalog, authorized state, room commands, shared UI and client game registry |
| API composition root | Room services, game runtime, permissions, persistence and server game registry |
| Game server entry | SDK server contracts, its own game logic and shared schemas |
| Game client entry | SDK client hooks, optional SDK UI, local assets, components and shared public types |
| Test harness | SDK testing entry, production transitions, deterministic inputs and fake external effects |

Use separate client and server entries in each workspace game package. The composition roots alone bind concrete games to the platform. Keep private schemas, answers and server modules out of the web dependency graph. Enforce boundaries with static checks and a client build. Games never import an application, Prisma, Elysia handlers, another game or private UI internals.

## Public surface

The following names describe the intended TypeScript package surface. Detailed signatures belong in SDK exports and TSDoc once built.

- **`@games/sdk`** supplies public manifest types, game ID, display metadata, player range, rules, settings metadata and compatibility information. The catalog reads registered manifests.
- **`@games/sdk/server`** defines validated settings, action payloads, private state, initialization, transitions, viewer projections and results. The runtime supplies the authorized actor, roster, current time, controlled randomness, permission checks and a way to request timers or events.
- **`@games/sdk/react`** supplies the current authorized view, available actions and a typed action sender. A game chooses an action name and input. The platform handles transport, revisions and retries.
- **`@games/sdk/ui`** exposes the [optional public component set](../design/ui-kit.md). A package using only the server SDK must not load React, styles or animations.
- **`@games/sdk/testing`** makes the same transitions available with test players, deterministic time and randomness. See the [test matrix](../development/testing.md).

## One match through the contract

1. **Start.** Resolve the selected module, validate settings and roster, then produce initial private state. Reject unknown or incompatible modules before a match starts.
2. **Act.** Resolve the registered action for the actual match. Validate its input and evaluate policies against current state. The runtime returns validated state and requested effects. Rejections leave state unchanged. The room service alone owns the [transaction and post-commit delivery](realtime.md).
3. **Handle departures and deadlines.** Explicit departures invoke the module's leave policy. A game can continue, finish or cancel. A deadline targets the phase that scheduled it. Persist it with the transition, reload pending deadlines after restart and discard obsolete deliveries. Words needs an elapsed clock only.
4. **Project.** Produce a public view, a personal view for an active player or an optional spectator view. The platform resolves the audience using [room and device permissions](rooms.md). Waiting members and shared screens always use the public view. If a spectator projection is missing, use the public view. A game may supply a dedicated display layout or reuse the platform summary.
5. **Finish.** Return placements, durations and awards as appropriate. The platform validates the recipients and scoring range, records the results and updates [standings](../game-night.md) exactly once.

## Compatibility and extension

Track the module release, SDK major and stored state version independently. Add optional capabilities compatibly. Deprecate published behavior before replacing it in another major. Maintain one SDK major for the MVP. Validate stored state before use. Migrate older shapes through the owning game or explicitly resolve affected matches before rollout. Never silently reset a match.

To add a game, create its workspace package, implement the entries above, register both sides and run the shared contract suite plus game-specific checks. Reuse one test-only fixture for registration, contract checks, deadline recovery and UI substitution. Keep it out of the production catalog. It should need no new platform routes or game-specific tables. Future separately published packages use the same public imports. The registry loads trusted code at build time. It provides no sandbox for untrusted plugins.

## Registering and exercising a module

Use a shared manifest, a server entry calling `defineGame` and a client entry exporting a `ClientGame`. See [the fixture](../../games/fixture/src/). Register the server entry in [the API registry](../../apps/api/src/games.ts) and the client entry in [the web registry](../../apps/web/games.tsx). The API passes the same registry to command handlers, snapshot delivery and deadline processing. The web registry owns game-specific context and retry version selection. The import check reads game package manifests and limits direct imports to these registration files and tests. Cross-game imports remain forbidden.

The production registries load [Words](../../games/words/src/). The web entry supplies display names, avatars and server time through the Words room context. The game screen also renders the revealed words alongside the platform results.

- Implement settings and state guards. Validate the action input in `act` before using it. Reject invalid payloads with `GameError(422)` and obsolete assignments with `GameError(409)`. Each participant's `player` projection supplies the allowlist and personal or spectator data. Use the public projection for spectators without a dedicated view. The platform never passes a player ID to the public projection.
- Return a fresh transition with an opaque round ID. Rotate the ID when pending commands expire. A live transition can schedule one absolute deadline in Unix milliseconds. The next transition replaces or clears it. The API polls persisted deadlines every second and checks the match, round and timestamp again under lock. A departure receives the remaining roster. A finish supplies one result per scoring recipient.
- In the game screen, call `useGame<View, Actions>()` with a map from action names to input types. Only send actions in the current list. The shell scopes the screen, drafts and pending requests to the authorized viewer, match and round. Use an additional assignment key for player-specific replacements.
- Run `contract(module, settings)` from `@games/sdk/testing`. Use `scenario(module, count, seed)` to advance the clock and replay the same random draws in game-specific tests.
