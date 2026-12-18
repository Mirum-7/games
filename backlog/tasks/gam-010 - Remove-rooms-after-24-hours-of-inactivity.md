---
id: GAM-010
title: Remove rooms after 24 hours of inactivity
status: In Progress
assignee: []
created_date: '2026-12-18T12:56:29Z'
updated_date: '2026-12-18T14:57:02Z'
labels:
  - backend
milestone: m-2
dependencies:
  - GAM-007
ordinal: 10000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Schedule cleanup in Elysia. Count successful user actions that change state as activity.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Reads and reconnections do not extend room lifetime. Expired rooms are inaccessible before cleanup runs. Cleanup preserves rooms that have become active again.
<!-- AC:END -->
