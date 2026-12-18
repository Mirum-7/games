---
id: GAM-001
title: Agree on the HTTP and WebSocket API
status: Done
assignee: []
created_date: '2026-12-18T12:55:51Z'
updated_date: '2026-12-18T13:41:15Z'
labels:
  - platform
  - realtime
milestone: m-0
dependencies: []
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Define HTTP commands, full per-user state snapshots and one-time WebSocket events.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Define error formats, revisions and command retries.
- [x] #2 Cover reconnection, stale snapshots and permission changes on linked devices.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Agreed on HTTP commands, full per-user snapshots, separate WebSocket events and read-only access while offline. Retrying an identical command with the same commandId returns the acknowledgment without repeating its effects. Responses include revision. Errors include code, message and retryable. Context conflicts return 409. On reconnection, recheck access and replace local data with a fresh authorized snapshot even if the revision is unchanged. Ignore messages from the old connection. Reconcile unacknowledged commands without carrying them into a new round. Clear local state if access is denied. GAM-011 covers implementation checks.
<!-- SECTION:NOTES:END -->
