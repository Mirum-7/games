# MVP frontend stack

This guide records the approved frontend choices. Add each dependency when its first use lands. Check [the web manifest](../../apps/web/package.json) and [workspace manifest](../../package.json) for installed packages and versions.

## From player action to screen update

Next.js 16 App Router handles routes and the application shell. React 19 renders screens. TypeScript covers the web app, typed API calls and game contracts.

When a player confirms a guess, the game sends an action through `@games/sdk/react`. The platform handles the rest.

1. **Eden Treaty** sends the typed HTTP command to Elysia. The shared client tracks pending commands and errors and reuses the command ID on retry.
2. **Native WebSocket** delivers a full snapshot for the current viewer and optional transient events. The API owns the game state. The HTTP acknowledgment confirms a revision and can arrive before or after the snapshot.
3. **Zustand** holds the latest authorized room and match view and connection status. The shared client checks the viewer context and revision before replacing the view. Components subscribe to the data they need.
4. **React** keeps local details such as an open dialog or an unsent word in component state. Discard drafts when their context expires.

The [web HTTP helpers](../../apps/web/api.ts) configure Eden and copy the payload when creating a command. Each HTTP attempt gets a fresh ten-second timeout. Entry, pairing and realtime delivery each decide when to retry the same command.

While offline, show the last authorized view as stale and read-only. The shared client reconnects, reconciles pending commands and uses Eden Treaty to fetch a snapshot if delivery falls behind. Clear the old view on loss of access. See [delivery and recovery](realtime.md) for ordering and retry rules.

## Shared UI and games

The platform uses `@games/ui` directly. Games use [Game SDK](game-sdk.md) hooks from `@games/sdk/react` for their view, available actions and typed action sender. The store and transport stay private to the platform. Games can use the public components from `@games/sdk/ui`, mix them with custom components or supply their own UI.

| Tool | Role in the [Igroteka UI kit](../design/ui-kit.md) |
| --- | --- |
| Tailwind CSS 4 and shadcn/ui | Style shared components and adapt primitives to the platform theme. |
| clsx and tailwind-merge | Compose conditional class names and resolve conflicting Tailwind utilities. |
| class-variance-authority | Define reusable component variants. |
| Lucide React | Provide interface icons. |
| Anime.js | Animate changes such as standings movement. Show final values immediately with reduced motion. |
| Sonner | Show transient feedback such as confirmation that an invitation link was copied. Keep essential information on screen. |

## Development and verification

Use Storybook for the component catalog and Storybook MCP (`@storybook/addon-mcp`) for local access from Codex. ESLint checks code, Lefthook runs Git hooks, Bun Test runs unit tests and Playwright covers browser flows across devices. See the [testing strategy](../development/testing.md).

## When to revisit deferred tools

These options require a separate decision before adoption.

| Option | Revisit when |
| --- | --- |
| TanStack Query | HTTP data outside the live snapshot, such as paginated match history, needs shared caching and invalidation. |
| Axios | A concrete HTTP requirement cannot be met through Eden Treaty. |
| Socket.IO | A delivery requirement warrants changing the native WebSocket protocol on both ends. |
| React Hook Form | Complex forms require repeated handling of dependent fields or validation state. |
| Zod | Client-side input checks need a reusable runtime schema beyond existing contracts. |
| date-fns | Date calculations outgrow native Date and Intl. |
| Framer Motion | An agreed interaction needs animation behavior that is difficult to implement with Anime.js. |
| React Testing Library | A recurring component regression needs an isolated interaction test beyond Storybook and Playwright coverage. |
| Sentry | Deployment planning identifies a need for production error reporting. Review privacy before collecting any diagnostics. |
