---
id: GAM-039
title: Keep lobby readiness and start controls within reach on phones
status: Done
assignee: []
created_date: '2026-12-18T16:10:41Z'
updated_date: '2026-12-18T16:25:40Z'
labels:
  - ux
dependencies: []
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Implement the approved GAM-038 prototype for the live lobby.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Show full names in an adaptive roster and keep readiness and start controls accessible during scrolling.
- [x] #2 Keep invitations, standings, permissions, rules and game settings accessible and verify the live app in a browser.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Follow-up design decisions: omit the redundant roster legend, center an SVG chevron on the room button and use a styled native checkbox in the UI kit. Verified Chromium at widths 320, 390 and 1440 with 3, 5, 8 and 12 players including a 40-character name. Checked keyboard and label activation, guest and display restrictions, invitations, room controls, offline recovery and standings. Review prompted visible retry feedback and clamping wide tracks. Independent simplification review found no significant excess.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Shipped adaptive roster, compact settings and pinned actions. Independent review passed. bun run check passed with 45 tests.
<!-- SECTION:FINAL_SUMMARY:END -->
