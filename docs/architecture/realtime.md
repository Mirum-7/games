# HTTP commands and WebSocket delivery

The API owns authoritative state. The browser sends changes over HTTP and receives complete, personalized snapshots and optional transient events over WebSocket. Use Eden Treaty for typed HTTP calls. Keep the network protocol version independent of SDK and game versions.

## Command contract

| Direction | Data | Meaning |
| --- | --- | --- |
| Client to API | Target room or match, `commandId`, action and payload | One ID per user intent. A retry reuses it. The server derives actor and permissions from the session. |
| API success | `ok`, `commandId`, `revision` | Acknowledges committed work. A snapshot can arrive before this response. |
| API rejection | `ok: false`, `error.code`, `error.message`, `error.retryable` | Stable machine code, safe message and retry guidance. Use game namespaces for module-specific errors. |
| API to viewer | `state.snapshot`, room revision, server time and authorized data | Replaces the viewer's state, including available actions. |
| API to viewer | Event ID, revision, kind and safe audience-specific payload | Optional animation or notification. Never needed to reconstruct state. |

Room creation, joining, readiness, pairing and host controls are platform commands. Match actions use a common dispatch route, for example `POST /api/v1/matches/{matchId}/actions`. A guess sends `words.guess` with an empty payload. The runtime validates it against the current match, actor and phase.

Return 401 for a lost session, 403 for denied access, 409 for conflicting context, 410 for expiry, 422 for invalid input and 429 for throttling. Avoid exposing hidden values or internal errors in responses.

## Atomicity and ordering

1. Authenticate and validate the envelope. For an existing room, serialize writes with a short PostgreSQL transaction locking the room row. Recheck access, expiry and device rights.
2. Scope the command receipt to the authenticated caller and operation. Compare a fingerprint of the original request on retry. Return the prior safe acknowledgment for an identical authorized retry. Reject reuse with different input. Keep receipts through the retry window and never persist raw secrets in them.
3. For a new command, validate semantic context and permissions. Another player's guess should not reject a valid guess. Reject the wrong match, a stale round ID or a superseded word assignment version with a context conflict. The room revision orders snapshots. It is not a blanket write precondition.
4. Save the transition, any score changes, requested deadlines and receipt atomically. Advance the revision on a committed room change. Apply [activity rules](rooms.md) independently. Rollback produces no success notification.
5. After commit, prepare snapshots from a consistent revision for current recipients. Drop queued data that no longer belongs to the authorized viewer. Send only the public projection to a display. Repeated actions with different IDs still obey domain constraints such as one result per player.

For operations without a room yet, such as creation, deduplicate against the initiating session before creating resources. A retried departure cannot restore access after removal.

## Loss and recovery

- On connect, check the browser origin, session and room membership. Subscribe and obtain a fresh snapshot without a gap. Buffer intervening updates or recheck the revision after subscribing.
- Accept newer revisions within the current connection and viewer context. On a permission, membership or device change, invalidate that context and its pending responses. Reauthorize and replace the old view even at the same revision. Ignore delayed data from previous connections.
- While disconnected, label the last authorized screen as stale and read-only. Keep local drafts only while relevant. Previously delivered information cannot be recalled from an offline device.
- Reconnect with bounded backoff and jitter, and retry promptly when the tab resumes or network returns. Reconcile unacknowledged commands by their original IDs. Never submit an old draft or action into a new match or phase. Clear stale state and drafts on denial or closure.
- If an acknowledgment outpaces delivery, fetch an authorized HTTP snapshot. Recheck the latest revision on resume and during connection health checks so missed notifications heal without extending room lifetime. Skip missed animations and summaries.

Render elapsed time from a server timestamp. A countdown uses a server deadline. Only the server may advance a phase. Connectivity indicators are transient and cannot authorize commands.

## Room delivery in M2

Subscribe at `/api/v1/rooms/{code}/presence`. The first `state.snapshot` establishes the view. A committed change triggers a fresh projection. The server also rechecks access and sends a snapshot every 15 seconds or rechecks earlier at expiry. A host transfer can produce an optional `host.changed` event after the snapshot. An HTTP `room.snapshot` action with an empty payload returns the same projection without advancing activity or revision.

The web client treats `viewerId` as an opaque context key. A change resets local controls and pending intents. A command-level 403 clears the old view and prompts a new subscription because a single action can be forbidden while membership remains valid. A subscription denial (1008) or denied snapshot clears the view and stops retries. The room component is available for the lobby to mount in GAM-015.

## Match commands

Use the same room actions route and string-valued payload envelope. Take identifiers from the current snapshot. The server validates each command against the locked room.

| Action | Payload |
| --- | --- |
| room.configure | hostEpoch, lobbyId, gameId and settings encoded as a JSON object string |
| room.ready | lobbyId and ready as the string true or false |
| match.start | hostEpoch and lobbyId |
| match.act | matchId, roundId, name and input encoded as a JSON object string |
| match.leave | matchId |
| match.finish | hostEpoch, matchId and roundId when the module supports host completion |

A participant leaving the entire room also includes matchId in room.leave. Changing settings within the same game rotates lobbyId to reject stale starts and preserves readiness. Switching games and completing or cancelling a match rotate lobbyId and clear readiness. A snapshot can retain the latest completed result during the next lobby. Only a LIVE match accepts actions. An expired deadline blocks further game transitions until the server processes it.
