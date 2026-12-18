---
id: GAM-013
title: Implement game command execution
status: Backlog
assignee: []
created_date: '2026-12-18T12:56:29Z'
updated_date: '2026-12-18T13:40:55Z'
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
- [ ] #1 Retries are safe, rollbacks produce no notifications, and timers recover after a restart.
<!-- AC:END -->
