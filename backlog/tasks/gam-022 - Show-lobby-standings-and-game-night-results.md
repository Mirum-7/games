---
id: GAM-022
title: Show lobby standings and game night results
status: Done
assignee: []
created_date: '2026-12-18T13:13:13Z'
updated_date: '2026-12-18T15:30:51Z'
labels:
  - frontend
  - platform
milestone: m-4
dependencies:
  - GAM-015
  - GAM-021
ordinal: 22000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Combine results across games in the same room. Present the results on phones and the optional shared display.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Count each match once. Animate score increases and changes in rank.
- [x] #2 Show the winners and full standings in a short finale. Display the results immediately when animations are disabled.
- [x] #3 Scoring and handling of new and returning players follow GAM-021. Animate ranking changes with Anime.js.
- [x] #4 Playing again from the finale restores the same lobby, code and scores without applying awards again. A new room starts at zero.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Approved synchronized room phases for match results, standings and finale. The host advances the group and the current phase survives reloads.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Implemented persistent host-controlled presentation with shared ranks, podium and replay. Root checks and PostgreSQL integration passed. Two independent reviews verified fixes for device mode conflicts and readiness reset. M4 overengineering review retained the phase guards and separate invitation and pairing flows. Simplified ranking work for completed animations. No unnecessary dependency or test identified.
<!-- SECTION:FINAL_SUMMARY:END -->
