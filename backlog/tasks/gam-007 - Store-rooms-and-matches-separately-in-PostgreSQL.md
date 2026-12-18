---
id: GAM-007
title: Store rooms and matches separately in PostgreSQL
status: Backlog
assignee: []
created_date: '2026-12-18T12:56:29Z'
updated_date: '2026-12-18T13:40:55Z'
labels:
  - database
milestone: m-1
dependencies:
  - GAM-006
ordinal: 7000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Use relational tables for shared entities and JSONB for settings and versioned game state.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 One room can store two matches with different player rosters without game-specific schema changes.
<!-- AC:END -->
