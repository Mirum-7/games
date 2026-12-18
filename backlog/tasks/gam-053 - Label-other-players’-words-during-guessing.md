---
id: GAM-053
title: Label other players’ words during guessing
status: Done
assignee: []
created_date: '2026-12-18T17:13:06Z'
updated_date: '2026-12-18T17:16:56Z'
labels:
  - ui
dependencies: []
ordinal: 47000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
GAM-047 and DRAFT-034. Rename only the active guessing list heading.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Show «Слова других игроков» before confirmation and keep «Все слова» after confirmation.
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Renamed only the active guessing heading. The isolated Words screen in Chromium showed one line at 320, 375 and 390 CSS pixels and «Все слова» after confirmation. Production build, ESLint and nine Words tests passed. The existing live preview still serves its previous build.
<!-- SECTION:FINAL_SUMMARY:END -->
