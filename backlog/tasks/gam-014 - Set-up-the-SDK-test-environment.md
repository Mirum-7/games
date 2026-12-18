---
id: GAM-014
title: Set up the SDK test environment
status: Done
assignee: []
created_date: '2026-12-18T12:56:29Z'
updated_date: '2026-12-18T15:17:13Z'
labels:
  - sdk
  - testing
milestone: m-3
dependencies:
  - GAM-012
ordinal: 14000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Reuse game logic with controlled time and randomness.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Contract checks run across games without duplicating tests for library behavior or implementation details.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
The shared contract exercises serialization and projection at roster limits with controlled time and seeded randomness. Ran against the fixture. The second consumer is tracked in GAM-017.
<!-- SECTION:NOTES:END -->
