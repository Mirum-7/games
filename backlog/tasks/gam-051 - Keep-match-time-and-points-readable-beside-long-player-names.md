---
id: GAM-051
title: Keep match time and points readable beside long player names
status: Done
assignee: []
created_date: '2026-12-18T16:54:06Z'
updated_date: '2026-12-18T17:02:07Z'
labels:
  - ui
dependencies: []
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
GAM-046, medium priority. Finish a three-player Words match with a 10-letter first name and an 8-letter surname separated by a space in second place. At 320 x 640 the time splits across two lines and +67 across three. At 390 x 844 the last digits drop to a separate line. Keep each numeric value intact while allowing the name to wrap. Also check 40-character unbroken names at tablet and desktop widths. See [phone evidence](../assets/GAM-046/results320.png). DRAFT-033 separately covers matching answers to scores.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 In narrow result cards, show the time below the full name and align points on the right as in the approved demo.
- [x] #2 In wider cards keep time inline. Long names wrap without breaking numeric values, including when place or time is absent.
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Promoted DRAFT-034. Result rows adapt to the card width. Verified [320 × 640](../assets/GAM-051/results320.png), 375 × 667, 390 × 844, 768 × 1024 and 1440 × 900 in Chromium with three players, a full name and a 40-letter unbroken name. Timed and early finishes kept each score and time intact. Players without a place or time kept the same points alignment. Lint, type checks, 47 tests, production builds and independent review passed.
<!-- SECTION:FINAL_SUMMARY:END -->
