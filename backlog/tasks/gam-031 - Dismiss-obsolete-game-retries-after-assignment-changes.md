---
id: GAM-031
title: Dismiss obsolete game retries after assignment changes
status: Done
assignee: []
created_date: '2026-12-18T15:40:12Z'
updated_date: '2026-12-18T15:57:30Z'
labels:
  - realtime
dependencies: []
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
A failed submission can leave a retry control on screen if the assignment changes without a new round. The server rejects the old version. Remove the obsolete retry without discarding still-valid pending commands when unrelated players act.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Invalidate a stale assignment retry while preserving valid retries across unrelated updates.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Verified both response orderings and stale callbacks. Four Chromium profiles confirmed that another submission keeps the retry and a replacement assignment clears it. Independent review verified the generic transport guard and game binding at the composition root.
<!-- SECTION:NOTES:END -->
