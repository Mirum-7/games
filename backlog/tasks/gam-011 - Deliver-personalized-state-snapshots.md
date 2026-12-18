---
id: GAM-011
title: Deliver personalized state snapshots
status: Done
assignee: []
created_date: '2026-12-18T12:56:29Z'
updated_date: '2026-12-18T15:02:24Z'
labels:
  - realtime
milestone: m-2
dependencies:
  - GAM-009
documentation:
  - docs/architecture/frontend.md
ordinal: 11000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Send commands over HTTP and deliver snapshots and one-time events over WebSocket.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 After reconnecting, the client displays the latest state the user may access and ignores older revisions.
- [x] #2 While offline, users can read the last snapshot with a stale data indicator. Game commands remain disabled until a fresh snapshot arrives.
- [x] #3 The client never submits a draft automatically after the round changes. If access is revoked, it clears old data upon receiving the server response.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Show the current screen immediately after reconnecting. Players talk at the table, so skip summaries and replays of missed events.

Extend the integration scenarios to cover two cases from the M0 review. Delay a start command until the same room returns to a ready lobby after a match. The stale command must not start another match. Expire one device session while its WebSocket stays open in an active room. Verify that private snapshots and events stop for that device while authorized devices continue receiving updates.

Delivered room snapshots, host change events, HTTP recovery and the reusable RoomView. No automatic draft submission. Verified 18 unit tests, 12 PostgreSQL integration tests, the production build and a browser flow on a temporary fixture. Two independent reviews verified fixes for delayed denial and reauthorization after forbidden actions. M2 simplicity review retained the architecture and tests and reduced retained state to the previous host epoch. Match start and round-specific integration scenarios are tracked under GAM-013 because no game runtime exists in M2.
<!-- SECTION:NOTES:END -->
