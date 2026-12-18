---
id: DRAFT-029
title: Dismiss obsolete game retries after assignment changes
status: Draft
assignee: []
created_date: '2026-12-18T15:40:12Z'
labels:
  - realtime
dependencies: []
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
A failed submission can leave a retry control on screen if the assignment changes without a new round. The server rejects the old version. Remove the obsolete retry without discarding still-valid pending commands when unrelated players act.
<!-- SECTION:DESCRIPTION:END -->
