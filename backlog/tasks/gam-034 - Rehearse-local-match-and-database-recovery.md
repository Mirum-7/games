---
id: GAM-034
title: Rehearse local match and database recovery
status: Done
assignee: []
created_date: '2026-12-18T15:49:50Z'
updated_date: '2026-12-18T15:57:31Z'
labels: []
milestone: m-7
dependencies:
  - GAM-033
ordinal: 32000
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Recover an active match after API restart and verify a backup in isolation.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Four local Chromium contexts reconnected via WSS after restarting the API in a live Words match. Match ID, assignments, words, first placement and roster persisted. Reached results after restart. Restored pg_dump into an isolated PostgreSQL 17 container and compared match state hashes and roster counts. Remote testing remains GAM-019.
<!-- SECTION:NOTES:END -->
