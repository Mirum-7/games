---
id: GAM-007
title: Store rooms and matches separately in PostgreSQL
status: Done
assignee: []
created_date: '2026-12-18T12:56:29Z'
updated_date: '2026-12-18T14:14:09Z'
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
- [x] #1 One room can store two matches with different player rosters without game-specific schema changes.
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Added the initial Prisma migration for guests, rooms, memberships, matches and per-match rosters. Verified different rosters and versioned JSONB payloads in one room on disposable PostgreSQL 17. Cross-room participation and a second live match are rejected. The deletion regression exposed a cascade ordering issue, fixed with a deferred membership key and verified by both reviewers. Full workspace checks passed. The independent M1 simplicity review found no unnecessary abstractions or dependencies and recommended retaining both foreign-key tests. No refactoring required.
<!-- SECTION:FINAL_SUMMARY:END -->
