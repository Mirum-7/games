# Games

A group of friends shares one room for a game night. Everyone plays on their own device and talks at the table or on a voice call. An optional screen shows public progress. **Words** is the first playable game for 3–12 players.

The workspace builds the lobby, optional shared display, evening standings and room API. Select Words in the lobby and choose whether authors see their recipients before everyone marks themselves ready. The API requires DATABASE_URL and PUBLIC_ORIGIN for device sessions and room commands. Use the exact browser origin without a trailing slash. See [device pairing](docs/architecture/rooms.md#device-pairing-api). The documents describe target behavior. The [interactive prototype](docs/design/igroteka/evening.html) runs locally in a browser with sample players and simulated actions.

## Local development

Use Bun 1.4.2 and Node.js 22.23.0. From the repository root, run:

```sh
bun install --frozen-lockfile
bun run check
```

Installation sets up Lefthook in a Git checkout. Commits check staged whitespace and the Conventional Commit header. Run the full check before review or in CI. It runs `bun run lint`, `bun run typecheck`, `bun run test` and `bun run build` in order. The build generates the Prisma client and produces `apps/api/dist/index.js` and `apps/web/.next`. No database or credentials are needed for these checks. See [.env.example](.env.example) for the connection variable.

With Docker running, use `bun run test:db` for the [isolated PostgreSQL migration and roster checks](docs/development/testing.md#room-storage).

For a live room, apply the database migrations and run both services in separate terminals. Serve them behind [one origin](docs/deployment.md#one-public-origin) with HTTP and WebSocket requests under `/api/` forwarded to the API. Opening the standalone web port alone cannot connect to rooms. Stop each process with Ctrl+C.

| Command | Local URL |
| --- | --- |
| `bun run --filter @games/web dev` | [Next.js](http://localhost:3000) |
| `bun run --filter @games/api dev` | [Elysia health](http://localhost:3001/api/health) |

Use `apps/` for applications, `packages/` for shared packages and `games/` for game modules. Name workspaces under `@games/`. Put private game code in `server/` or `server.ts` and browser code in `client/` or `client.tsx`. Keep shared modules independent of both entries. Lint checks statically identifiable imports against the [SDK boundaries](docs/architecture/game-sdk.md). Use literal module paths so the checks can resolve them.

Tailwind and the shadcn CLI configuration live in `apps/web`. Shared UI components live in `packages/ui`.

## Start here

Read the [MVP specification](docs/superpowers/specs/2026-12-18-mvp-design.md) for scope, decisions, alternatives and the release boundary. Use the following guides for specific questions.

| Question | Reference |
| --- | --- |
| Who can join, host, reconnect or leave? | [Rooms, permissions and storage](docs/architecture/rooms.md) |
| What happens when two devices act at once? | [Commands and live updates](docs/architecture/realtime.md) |
| Which frontend tools handle requests, state and UI? | [MVP frontend stack](docs/architecture/frontend.md) |
| What must a new game provide? | [Game SDK](docs/architecture/game-sdk.md) |
| How do assignments, guesses and departures work? | [Words](docs/games/words.md) |
| What score does a late arrival start with? | [Game night standings](docs/game-night.md) |
| How do games reuse or replace the platform UI? | [Igroteka UI kit and mockups](docs/design/ui-kit.md) |
| What should a test protect? | [Testing strategy](docs/development/testing.md) |
| Which services are public? | [Deployment boundary](docs/deployment.md) |

## Working on the project

Read [AGENTS.md](AGENTS.md) before changing the project. [Backlog.md](backlog/) owns work status, dependencies, acceptance criteria and deferred ideas. From this directory, `npx -y backlog.md@1.57.4 board` opens the terminal board and `npx -y backlog.md@1.57.4 browser` starts the local web board.

Keep decisions and behavior in the relevant guide. Once implemented, use package manifests, generated API references, SDK types, migrations and design tokens for exact implementation details. Change documentation when its meaning changes.
