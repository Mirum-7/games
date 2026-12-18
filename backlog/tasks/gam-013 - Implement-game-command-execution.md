---
id: GAM-013
title: Implement game command execution
status: Done
assignee: []
created_date: '2026-12-18T12:56:29Z'
updated_date: '2026-12-18T15:17:13Z'
labels:
  - sdk
milestone: m-3
dependencies:
  - GAM-011
  - GAM-012
ordinal: 13000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Check permissions and persist state transitions atomically. Handle voluntary departures.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Retries are safe, rollbacks produce no notifications, and timers recover after a restart.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
The room service owns transactions and delivery after commit. The runtime returns validated transitions. Verify a recoverable deadline with the shared test fixture. Words only needs elapsed time from a timestamp.

Cover the GAM-011 delayed-start scenario with the first match runtime. Hold a start request until the room returns to a ready lobby after a match and verify it cannot start another match. Bind draft reset and retry eligibility to match and round context and verify no stale submission after reconnect.

Verified with disposable PostgreSQL including HTTP dispatch, stale commands, departure, rollback, timer recovery and exactly-once awards. Review fixes bind configuration to the lobby, completion to the round and all transitions to unexpired deadlines. M3 simplicity review retained the stack, test coverage and SDK surface. Simplified duplicate participant and roster computation on departures. Final checks passed with 22 unit and 18 integration tests.
<!-- SECTION:NOTES:END -->
