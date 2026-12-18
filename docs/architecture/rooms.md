# Rooms, permissions and storage

A room lasts for one evening and has one host. It can contain many completed matches and at most one live match. A match owns a fixed starting roster. Joining the room does not insert someone into an existing match.

## Entry and devices

- A guest chooses a name and receives a server-recognized session on that device. The host can create a room on a player device or a shared display. Apply the [creation password policy](../deployment.md) to both paths.
- A room link, six-character code and invitation QR grant the same opportunity to join. None grants host rights. Assign a stable avatar on first entry. Recognize returning members by identity, never by display name.
- A screen joining through a normal invitation receives independent public-only access. It consumes no seat, never marks readiness and cannot become a controller through that invitation. Disconnecting or unlinking a display does not remove a linked member or their phone.
- To control a display-created room from a phone, the host requests a separate, short-lived pairing QR. Bind the request to that room, initiating device, current host tenure and one requesting phone session. Show a matching code on both devices so the host can identify the phone before confirming. Recheck that exact request and current authority, then consume the token atomically once. Competing scans cannot replace the selected phone. Invalidate pending requests on transfer, device revocation or expiry.
- Give the confirmed phone its own revocable session linked to the same member. The member has one player seat if playing. Pairing never adds a second seat or exposes a phone view on the display.
- Control and participation are independent. If the host's public display and phone are linked, both can manage the room. Only the player device can act as that player. Revoking a device ends its room access.

## Lifecycle

| Moment | Platform behavior |
| --- | --- |
| Lobby | Everyone can inspect games and rules. Only the host selects and configures the game. Players mark readiness. |
| Start | Validate settings, readiness and player limits under the room lock. Create a fresh match with its roster and settings, then initialize the module. |
| In progress | A newcomer waits with a public view. A disconnect preserves the seat. A deliberate match departure invokes the module's leave policy and returns the member to public viewing. |
| Finished or cancelled | Persist any earned results once. Return to the same lobby for another game. Include waiting players in the next readiness check. |
| End of evening | Show [final standings](../game-night.md). A finished match and the end of the evening are separate actions. |

Require readiness from all seated players, including a playing host. Clear readiness when switching games and on return to the lobby. Editing settings for the selected game preserves each player's readiness and rotates the lobby ID so a delayed start cannot use settings the host had not yet seen. A display-only host never counts toward the minimum.

## Room capacity

The MVP allows **12 players per room**, including waiting players and a host who plays. Count each player once across linked devices. A disconnected player keeps their seat and can reconnect even when the room is full. A shared display uses no seat.

Check and reserve the last seat atomically, including when a display-only host joins as a player. If the room is full, reject new player admissions and show a room-full message. Game-specific player limits still apply at match start.

## Authorization and host recovery

Use `@games/permissions` for role grants and contextual checks. Each command must pass current session, membership, device, permission and game policy checks. A host may configure, start, finish, remove members, transfer control and close the room. Match actions additionally require an eligible participant in the right phase. Unknown actions are denied. A client can use the permitted action list to render controls. The server repeats all checks.

A host can transfer control manually. Leaving only the match preserves host rights. Before leaving the room, the host chooses a successor or closes the room if alone. Removal of an active player also runs the game's departure policy. Keep historical results.

When every controller of the current host is offline for three continuous minutes, eligible members may claim control. Recheck elapsed time, connection status and host identity under the same lock as the transfer. The first valid claim wins. A reconnect before the claim cancels eligibility. A former host returning afterward remains a regular member. Refresh the views of all affected devices. Only seated members on player devices may claim, including waiting players. An API restart starts a fresh three-minute grace period.

## Persistence boundaries

These are logical records. The Prisma schema and migrations will own the physical layout.

| Record | Durable information and constraints |
| --- | --- |
| Identity and session | Guest identity, separate device sessions, expiry and revocation. |
| Room and membership | Unique invitation code, current host member, selected game, settings, revision and last activity. One membership per identity and room. Preserve the member's score on return. |
| Room device and pairing | Authorized session, device mode, room member, expiry and one-time pairing state. |
| Match and participation | Room, game ID, lifecycle, timestamps, roster and participation state. Store validated settings and private versioned state in JSONB. |
| Results and standings | At most one award per match and player, optional place and duration, initial score and current total. |
| Receipts and timers | [Command deduplication](realtime.md) and pending game deadlines that survive restart. |

Live sockets and connectivity are transient. Keep room history only for the lifetime of the room.

## Expiry

Set last activity on creation. Update it in the same transaction as a successful user change such as joining, pairing, configuring, transferring control or acting in a match. Reads, reconnects, heartbeats, timers, rejected commands, duplicates and no-ops do not count.

At 24 hours of inactivity, deny access even to an abandoned active match. Check access on reads, commands and subscriptions. Expire live subscriptions too. Run cleanup hourly through Elysia Cron, rechecking inactivity under lock before deleting room-owned data. A delayed or repeated run must be safe. Global guest identities and sessions may belong to other rooms.

## Device pairing API

Send same-origin JSON POST requests under `/api/v1`. Initialize a device with `sessions` and retain the secure HTTP-only cookie. Calling it again preserves an active session. Sessions expire after 30 days. Run Prisma migrations before serving requests.

Use `rooms/{code}/actions` with a fresh UUID `commandId`, an `action` and a string-valued `payload` object. Reuse the ID only for retries of the same intent.

1. The host display sends `pairing.start` with an empty payload. Keep the returned `requestId` and share the private `token` only with the intended phone. A new request replaces the old one. Each expires after two minutes.
2. A phone without a room binding sends `pairing.scan` with the token and shows the returned six-digit `matchCode`.
3. The initiating display reads `pairing.status` with the request ID. Once the codes match, the host explicitly approves with `pairing.confirm` containing both `requestId` and `matchCode`. The phone keeps its own session. Confirmation links that session to the host without allocating another seat.

## Guest room API

Set `ROOM_CREATION_PASSWORD` on the API to require a shared password when creating a room. Omit the variable to allow open creation. An empty configured value blocks creation. Invitations always use the room code alone after session initialization.

Use the same JSON command envelope as pairing. POST `room.create` to `/api/v1/rooms` with `name`, `mode` (PLAYER or DISPLAY) and the optional `password`. Use the returned six-character `code` in the actions route for all other commands.

- `room.join` accepts a mode and player name. A paired phone may take a seat with PLAYER. A full room returns HTTP 409 with `room_full`. Reconnecting with the same device preserves the member ID and avatar.
- `room.info` with an empty payload reads the public roster, caller member ID, host ID and current `hostEpoch` string. Include that epoch in transfer, claim and leave requests.
- `host.transfer` designates a seated member by `target` ID. A departing host uses `room.leave` with a successor in the same request, or closes the room by leaving when no other player remains. A display cannot leave on a seated player's behalf.
- Keep a WebSocket open at `/api/v1/rooms/{code}/presence`. The first personalized snapshot acknowledges the subscription. The channel accepts no application messages. After all host connections close, a new connection or authenticated host activity restarts the grace period. `host.claim` succeeds only after three minutes without the host. Disconnecting never frees a seat.

## Browser entry

The home shelf reads registered manifests from same-origin `POST /api/v1/catalog` without creating a session. A room invitation uses `/?room=CODE`. Shared screens use `/?room=CODE&display=1`. The browser checks the device mode returned by `room.info` before subscribing and verifies it again on each snapshot. Use a separate browser profile to open a different mode for the same room.

The private host pairing link carries the one-time token in a URL fragment. The phone clears the fragment before scanning. Never include a pairing token or a creation password in an invitation. The [evening presentation](../game-night.md) uses the same room and authorized devices.
