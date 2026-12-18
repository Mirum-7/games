---
id: GAM-022
title: Show lobby standings and game night results
status: Backlog
assignee: []
created_date: '2026-12-18T13:13:13Z'
updated_date: '2026-12-18T13:58:38Z'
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
- [ ] #1 Count each match once. Animate score increases and changes in rank.
- [ ] #2 Show the winners and full standings in a short finale. Display the results immediately when animations are disabled.
- [ ] #3 Scoring and handling of new and returning players follow GAM-021. Animate ranking changes with Anime.js.
- [ ] #4 Playing again from the finale restores the same lobby, code and scores without applying awards again. A new room starts at zero.
<!-- AC:END -->
