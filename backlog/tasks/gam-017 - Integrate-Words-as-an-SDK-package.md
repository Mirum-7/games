---
id: GAM-017
title: Integrate Words as an SDK package
status: Backlog
assignee: []
created_date: '2026-12-18T12:56:29Z'
updated_date: '2026-12-18T15:16:35Z'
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
- [ ] #1 Players cannot see their own word before guessing it. The agreed spectator mode becomes available when they finish.
- [ ] #2 Handle departures during setup and guessing according to GAM-002. Lock the roster for scoring when guessing starts. Departures do not change points already earned.
- [ ] #3 When a setup departure changes an assignment, reject delayed input for its prior version. Require confirmation before reusing a word.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Connect the existing WordEntry form from GAM-025 to the assignment version and typed SDK sender. Verify the shared contract suite on the complete Words module.
<!-- SECTION:NOTES:END -->
