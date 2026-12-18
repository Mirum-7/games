# Games MVP design

**Design review · 18 December 2026 · GAM-005**

## What a successful evening looks like

A friend creates a room on a phone or computer. Everyone else joins with a link, a QR code or a six-character code and chooses a name. The host chooses Words. Each player submits a word, puts the device down and talks to friends. A player can glance at permitted hints and confirm a guess. The group sees results, plays again in the same room and ends the evening with cumulative standings.

The entire flow works over the internet with separate devices, including a group on Discord. At the table a shared screen can show progress without exposing hints. It can host the room or connect later. Losing that screen cannot stop the match.

## Release boundary

Ship one complete game through the same public SDK that a second game would use. Prove extensibility with a small test fixture. Keep the approved multi-game catalog layout and show the games the deployment actually provides. The additional titles in the prototype illustrate scale.

Each room supports [up to 12 players](../../architecture/rooms.md#room-capacity). The optional display takes no seat. [Playing again after the finale](../../game-night.md#playing-again) keeps the room and its standings. A new room starts a fresh scoreboard.

Defer the survival game, public room directory, persistent groups, accounts, customization, voting on the next game, local network discovery and loading plugins at runtime. Use the existing voice conversation for discussion. Reconnection restores the current screen without a catch-up feed.

## System shape

One TypeScript repository managed by Bun Workspaces. The frontend and API are separate processes. The API is a modular monolith with one PostgreSQL database.

```text
Player devices and optional shared display
                |
        Existing Nginx Proxy Manager
          /                     \
     Next.js                 Bun + Elysia
     App Router              HTTP + WebSocket
          |                         |
     Platform shell          Room service + permissions → Prisma → PostgreSQL
          |                         |
     Client registry         Game runtime + server registry
          |                         |
     Words client            Words rules and projections
     via SDK client          via SDK server
```

The room service owns transactions and calls the game runtime inside them. Only the API accesses Prisma. The registry connects trusted packages to the runtime and screen loader at build time. The SDK exposes separate client and server contracts. See the [package boundaries](../../architecture/game-sdk.md).

## Approaches considered

| Decision | Why this fits the first release | Cost or alternative |
| --- | --- | --- |
| Separate Elysia API | One long-lived process owns WebSockets, presence and scheduling. | Two services to run. Embedding the API in Next.js would simplify deployment but couple their lifecycles. |
| HTTP commands and personalized WebSocket snapshots | The next authorized snapshot is enough to recover a phone. | More bytes per update than deltas. SSE revision notifications would also require state fetches. |
| One workspace package per game | Rules, tests, views and assets can evolve together using a versioned SDK. | Requires import checks. A declarative engine or dynamic plugin loader would add unproven constraints. |
| Relational platform data and JSONB game state | Room membership and results remain queryable. A new game can define its own state without a platform migration. | The module must validate and migrate its private state. |
| Shared optional UI kit | Games can adopt the approved theme, compose components or supply their own UI. | The public component subset must remain compatible across SDK releases. |

## Ownership and acceptance

| Area | Authority | Check before release |
| --- | --- | --- |
| [Rooms](../../architecture/rooms.md) | Platform and permissions package | A linked host can play on a phone while the display stays public. Only one host claim succeeds. |
| [Delivery](../../architecture/realtime.md) | API and shared client synchronization | A retry cannot award twice. A reconnect cannot replay a superseded command or expose a previous viewer's state. |
| [Words](../../games/words.md) | Game module | A group can finish despite a departure. No active guesser receives their answer. |
| [Standings](../../game-night.md) | Platform using game awards | Two matches in one room accumulate correctly, including a late arrival. |
| [Presentation](../../design/ui-kit.md) | Next.js shell, shared UI and game screens | The approved mobile and display flows work independently. |
| [Verification](../../development/testing.md) and [deployment](../../deployment.md) | Workspace and operations | An external player rejoins after an API restart without another room invitation. |

## Decisions left to implementation

Choose code layout, precise TypeScript signatures, schema names, endpoint spelling, retry intervals and component internals within the approved boundaries. Verify compatible versions when the workspace is created. Follow [project rules](../../../AGENTS.md) for new dependencies and changes to architecture or UX.

The [room guide](../../architecture/rooms.md) proposes defaults for readiness and host recovery. The [standings guide](../../game-night.md) describes suggested tie handling and rounding. Review these defaults before implementing the affected behavior. No feature in a prototype, test fixture or draft automatically enters the release.
