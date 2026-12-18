---
id: GAM-042
title: Polish lobby controls and dismiss dialogs on backdrop clicks
status: Done
assignee: []
created_date: '2026-12-18T16:32:46Z'
updated_date: '2026-12-18T16:36:15Z'
labels: []
dependencies: []
ordinal: 38000
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Keep shelf art at full column width and center the waiting dots.
- [x] #2 Dismiss dialogs on outside clicks and taps while keeping pending forms protected.
- [x] #3 Return home after closing the room and make remaining home links unmistakable.
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Scoped cover dimensions to the selected game, centered SVG status marks, added guarded backdrop dismissal and returned deliberate room exits to home. Preserved explicit denial feedback for other access failures. Independent review identified a lost leave acknowledgment case, fixed and verified with regression tests. All 47 tests, lint, types and builds passed. Chromium HTTP and WebKit HTTPS passed the lobby flows at widths 883 and 390. Plain HTTP WebKit returned 401 on creation.
<!-- SECTION:FINAL_SUMMARY:END -->
