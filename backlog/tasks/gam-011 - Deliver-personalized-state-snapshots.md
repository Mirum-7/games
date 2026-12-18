---
id: GAM-011
title: Deliver personalized state snapshots
status: Backlog
assignee: []
created_date: '2026-12-18T12:56:29Z'
updated_date: '2026-12-18T13:40:55Z'
labels:
  - realtime
milestone: m-2
dependencies:
  - GAM-009
ordinal: 11000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Send commands over HTTP and deliver snapshots and one-time events over WebSocket.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 After reconnecting, the client displays the latest state the user may access and ignores older revisions.
- [ ] #2 While offline, users can read the last snapshot with a stale data indicator. Game commands remain disabled until a fresh snapshot arrives.
- [ ] #3 The client never submits a draft automatically after the round changes. If access is revoked, it clears old data upon receiving the server response.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Show the current screen immediately after reconnecting. Players talk at the table, so skip summaries and replays of missed events.
<!-- SECTION:NOTES:END -->
