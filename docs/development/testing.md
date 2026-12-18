# MVP testing strategy

Start with a failure a player would notice or a guarantee the platform could break. Give each risk one primary test at the cheapest level that reliably exposes it. Extend an existing scenario when it already exercises the same behavior. Add a second level only when it catches a different failure.

## Test ownership

| Owner | Primary check | Example regression |
| --- | --- | --- |
| Workspace | TypeScript, ESLint and build | A game client imports the server runtime or database. |
| Game module | Bun Test with generated inputs | Word assignments form several disconnected cycles. |
| SDK | Reusable contract suite | A module cannot restore its serialized state or mutates it while preparing a view. |
| Platform | API integration with real PostgreSQL and Prisma | Concurrent host claims both succeed, or retrying a command awards points twice. |
| Realtime delivery | HTTP and WebSocket integration | A display receives a linked phone's private snapshot, or a rolled-back action emits a success event. |
| Browser | Playwright with isolated contexts | A disconnected phone accepts actions before receiving a fresh authorized snapshot. |

Use the production command logic in the SDK harness. Supply a controlled clock, reproducible randomness and synthetic players. Run common checks against Words and a minimal second module fixture. Keep game rules in their owning package. For example, traverse the assignment cycle from one player across supported group sizes and seeds. Check that the traversal visits everyone exactly once before returning to the start. Report the seed on failure. A dedicated generator library remains optional and requires stack approval.

For integration tests, isolate database state per worker. Coordinate competing requests explicitly and assert the committed outcome. Wait for observable responses or state transitions instead of sleeping. Use synthetic secrets to check actual payloads without recording real player data.

Two races matter even when the screen looks unchanged. Have two phones scan one pairing QR and verify that only the explicitly confirmed phone can link. Transfer control before confirmation and verify neither phone can use the stale request. In Words, delay a submission until a setup departure changes its recipient. The original request must fail without revealing the new recipient or assigning the word.

## Release scenarios

1. **At the table.** Link a host phone to a shared display. Play Words twice in the same room. Confirm that the display shows public progress, a refreshed phone resumes the match, and each result contributes once to the evening total.
2. **Over a voice call.** Join by invitation from separate browser contexts without a display. Disconnect one player, advance the match, and reconnect. Verify that stale input stays unsent and the current screen replaces the offline view.
3. **After deployment.** In a test environment, apply migrations, connect through HTTPS and WSS, restart the API during a match and recover it. Verify the intended public routes and confirm that internal tools stay private.

## Keep the suite useful

Run fast checks locally and exercise integration and browser flows in CI. Skip assertions about library validators, trivial wrappers, mock call counts and CSS class names. Test custom validation when it protects a product rule. Use coverage reports to find risky gaps without imposing a percentage target.

## Room storage

Run `bun run test:db` from the repository root with Docker running. This separate integration check starts a disposable PostgreSQL 17 container on a random loopback port, applies the migrations, compares the database with the Prisma schema and runs the roster scenarios. It ignores any existing `DATABASE_URL` and removes the container on exit.

The roster test stores different games and participants in one room, checks each match's settings and versioned state, and exercises the cross-room foreign keys and single-live-match index. It also deletes a populated room and verifies that guest identities and the other room survive. Keep the deferred membership constraint and partial unique index in SQL when changing the schema.
