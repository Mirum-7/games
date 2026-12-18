# Games

A group of friends shares one room for a game night. Everyone plays on their own device and talks at the table or on a voice call. An optional screen shows public progress. **Words** is the first playable game planned for release.

This repository contains the design, prototypes and backlog. Application development has not started. The documents describe target behavior. The [interactive prototype](docs/design/igroteka/evening.html) runs locally in a browser with sample players and simulated actions.

## Start here

Read the [MVP specification](docs/superpowers/specs/2026-12-18-mvp-design.md) for scope, decisions, alternatives and the release boundary. Use the following guides for specific questions.

| Question | Reference |
| --- | --- |
| Who can join, host, reconnect or leave? | [Rooms, permissions and storage](docs/architecture/rooms.md) |
| What happens when two devices act at once? | [Commands and live updates](docs/architecture/realtime.md) |
| What must a new game provide? | [Game SDK](docs/architecture/game-sdk.md) |
| How do assignments, guesses and departures work? | [Words](docs/games/words.md) |
| What score does a late arrival start with? | [Game night standings](docs/game-night.md) |
| How do games reuse or replace the platform UI? | [Igroteka UI kit and mockups](docs/design/ui-kit.md) |
| What should a test protect? | [Testing strategy](docs/development/testing.md) |
| Which services are public? | [Deployment boundary](docs/deployment.md) |

## Working on the project

Read [AGENTS.md](AGENTS.md) before changing the project. [Backlog.md](backlog/) owns work status, dependencies, acceptance criteria and deferred ideas. From this directory, `npx -y backlog.md@1.57.4 board` opens the terminal board and `npx -y backlog.md@1.57.4 browser` starts the local web board.

Keep decisions and behavior in the relevant guide. Once implemented, use package manifests, generated API references, SDK types, migrations and design tokens for exact implementation details. Change documentation when its meaning changes.
