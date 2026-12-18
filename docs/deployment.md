# Deployment boundary

The first deployment targets the user's home server with a public IP address, a domain, Docker and an existing Nginx Proxy Manager. Preserve the same application layout if the host later moves to the cloud. Host administration is outside the project.

## One public origin

| Request | Destination |
| --- | --- |
| HTTPS pages and static assets | Next.js web service |
| HTTPS under `/api/` | Bun and Elysia API, with the path preserved |
| WSS under `/api/` | The same API with WebSocket upgrades enabled |

Package the web service, one API instance and PostgreSQL with persistent storage for Docker Compose. Only the existing proxy needs public ingress. Keep database access private to the application network. Keep Storybook, MCP, Backlog.md and development tools off the public origin. A single API instance owns transient presence, sockets and scheduled jobs. Adding replicas requires a separate design for coordinating these responsibilities.

## Access and secrets

- The site is public. Guests use invitation links, QR codes or room codes. The MVP has no browsable directory.
- A deployment-wide environment secret optionally protects all room creation paths, including shared displays. When unset, creation is open. When configured, require the password on the server. Joining an existing room still needs only the invitation or room code. The password never grants control of an existing room.
- Keep secrets out of the web bundle, tracked configuration, URLs and logs. Provide example configuration with placeholders when building the workspace. Separate the public invitation code from the private pairing token.
- Use secure, HTTP-only session cookies. Check origin and protect state-changing requests against cross-site use. Validate WebSocket upgrades and messages. Limit repeated creation, join, pairing and password attempts. Set input size limits and avoid caching private responses.
- Keep words, credentials and personal views out of telemetry, error details and shared HTML. Log operation names, timings and safe failure categories. Protect backups as private data.

## Release and recovery checks

Before a release, verify database compatibility with any live game state. Back up persistent data, test restoration in isolation, apply migrations once, then verify readiness through the intended public routes. Confirm the rollback path for the exact schema change.

Rehearse API restart during a match. Sockets reconnect, committed state remains, overdue timers are reconciled and room expiry still applies. Exercise [the remote and shared-screen scenarios](development/testing.md) from outside the home network. Verify that no development or database service is exposed.

For a host move, transfer the deployment configuration and secrets privately, restore PostgreSQL, verify the release checks against the new origin and switch routing with a single writer. A planned migration should require no changes to game packages.

For the security review, use the OWASP guidance on [session cookies](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html) and [WebSocket origin checks, session expiry and logging](https://cheatsheetseries.owasp.org/cheatsheets/WebSocket_Security_Cheat_Sheet.html). Check the actual host bindings against [Docker's port publishing rules](https://docs.docker.com/engine/network/port-publishing/).
