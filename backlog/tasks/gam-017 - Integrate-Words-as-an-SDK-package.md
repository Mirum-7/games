---
id: GAM-017
title: Integrate Words as an SDK package
status: Done
assignee: []
created_date: '2026-12-18T12:56:29Z'
updated_date: '2026-12-18T15:40:12Z'
labels:
  - game:words
milestone: m-5
dependencies:
  - GAM-014
  - GAM-015
ordinal: 17000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Implement word assignments in a single cycle, hints, guessing, and spectator mode.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Players cannot see their own word before guessing it. The agreed spectator mode becomes available when they finish.
- [x] #2 Handle departures during setup and guessing according to GAM-002. Lock the roster for scoring when guessing starts. Departures do not change points already earned.
- [x] #3 When a setup departure changes an assignment, reject delayed input for its prior version. Require confirmation before reusing a word.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Connect the existing WordEntry form from GAM-025 to the assignment version and typed SDK sender. Verify the shared contract suite on the complete Words module.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Registered Words in both applications and implemented setup, private views, reassignment, elapsed time, departures, scoring and public results. The SDK suite and three seeds cover 3–12 players. All 39 fast tests, 20 PostgreSQL tests and the web build passed. Independent server and UI reviews found no blockers. Adjusted the timer to server time. Independent overengineering review found no refactoring necessary.
<!-- SECTION:FINAL_SUMMARY:END -->
