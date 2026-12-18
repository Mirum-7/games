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

## Build and start

Run from the repository root with Docker Compose and BuildKit. Use a separate checkout per environment and a stable Compose project name. The examples below use the directory name. Changing it selects another volume and image.

1. Copy `.env.compose.example` to `.env` in a fresh checkout. Protect it with `chmod 600 .env`. Preserve any existing environment file. Set `PUBLIC_ORIGIN` to the exact HTTPS browser origin, including a nonstandard port if used, without a path or trailing slash.
2. Set `POSTGRES_PASSWORD` to 32 random bytes encoded as hexadecimal. This value goes into a connection URL. The database initializes it on first start only. Editing the file alone will not rotate an existing database password. Compose constructs `DATABASE_URL` for the API and migration container.
3. To restrict room creation, set `ROOM_CREATION_PASSWORD` to a nonempty private value of at most 256 characters. To open creation, remove the variable from both the file and shell. An empty value blocks creation. For a password-only change on a running stack, use `docker compose up -d --no-deps --force-recreate api`. Joining a room remains open. Keep configuration and resolved Compose output private.
4. Choose free loopback ports for `WEB_PORT` and `API_PORT`. Build the shared application image and start the services.

```sh
docker compose config --quiet
docker compose build api
docker compose up -d
docker compose ps -a
docker compose logs --tail 30 migrate
```

The migration job waits for PostgreSQL and must exit with status 0 before the API starts. If it fails, keep traffic off, inspect its logs and resolve the migration before retrying. Check the home page and `/api/health` through the proxy, then create and join a test room to verify database access. Stop the stack with `docker compose down`. Keep the named data volume.

## Existing Nginx Proxy Manager

Point the domain's A record at the public address. Publish an AAAA record only if the proxy also accepts IPv6 traffic. Use a proxy host for this domain with a valid certificate, forced HTTPS and WebSocket support. Forward HTTP to the web upstream and add a custom location for `/api/` pointing to the API upstream over HTTP. Preserve the request path, Host, browser Origin and WebSocket upgrade. Disable proxy caching for private responses.

A proxy on the host can use `127.0.0.1` with the configured host ports. For a containerized proxy, use a dedicated existing network shared with that proxy. Save the following local `compose.override.yaml` beside the Compose file, replacing the network name as needed. Use `games-web:3000` and `games-api:3001` as upstreams. Keep the database on the project network only.

```yaml
services:
  web:
    networks:
      default: {}
      proxy:
        aliases: [games-web]
  api:
    networks:
      default: {}
      proxy:
        aliases: [games-api]
networks:
  proxy:
    external: true
    name: games-proxy
```

Recheck upstream resolution after recreating containers. On the target proxy, test a burst of guest arrivals and pairing polls from the same IP. The API counts requests by its direct peer and session. Treat the proxy as a shared peer and leave unverified forwarded headers untrusted.

## Back up, restore and move

Keep encrypted copies of dumps and configuration outside the server. For a planned cutover, pause incoming traffic and stop the old writer with `docker compose stop web api` before the final dump. For a routine snapshot, leave the services running.

```sh
umask 077
mkdir -p backups
dump="backups/games-$(date -u +%Y%m%dT%H%M%SZ).dump"
docker compose exec -T db pg_dump -U games -Fc games > "$dump"
```

Check the exit status before retaining or transferring the dump. Rehearse on an isolated host or a fresh Compose project with separate ports, no production proxy and an empty volume. Use the same PostgreSQL major version and the release that wrote the backup. Set `dump` to the transferred file's path and run each step only after the previous one succeeds.

```sh
docker compose build api
docker compose up -d --wait db
docker compose exec -T db pg_restore --exit-on-error --no-owner --no-acl -U games -d games < "$dump"
docker compose exec -T db psql -X -U games -c 'SELECT status, count(*) FROM "Match" GROUP BY status;'
docker compose up -d
```

Compare counts and saved match state with the source. Verify sessions on the intended domain, then run `docker compose restart api` during a test match. Confirm that players reconnect with the same words, placements and scores and can finish. For an update, build the target revision before starting the restored services and check migration logs. Switch routing only after verification. Keep the old writer stopped. Before accepting new writes, rollback can use the untouched old volume and release. After new writes, reconcile them before reverting to any older snapshot.
