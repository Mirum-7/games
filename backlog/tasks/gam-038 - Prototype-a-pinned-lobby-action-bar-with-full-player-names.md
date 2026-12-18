---
id: GAM-038
title: Prototype a pinned lobby action bar with full player names
status: Done
assignee: []
created_date: '2026-12-18T16:15:07Z'
updated_date: '2026-12-18T16:17:38Z'
labels: []
dependencies: []
ordinal: 36000
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Compare a list and adaptive grid for 3, 5 and 12 players without shortening names.
- [x] #2 Verify pinned readiness and start actions, role changes and settings edits without readiness resets in the standalone prototype.
- [x] #3 Document the design direction and trade-offs without changing production behavior.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Standalone discussion prototype. Use a compact game card and a pinned mobile action bar. At 390 px, three columns fit short names, two columns accommodate longer labels and a list gives the widest labels room to wrap. A list can require more scrolling. The longest name can change the layout for everyone on that viewport. The prototype compares both layouts using sample data. Settings preserve readiness. No production changes.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Verified 72 layout combinations each in Chromium and WebKit across six viewport sizes, two layouts, two name sets and three group sizes. Checked 40-character wrapping, similar surnames, scrolling to the last player, guest restrictions, host start and settings preservation. Independent review passed.
<!-- SECTION:FINAL_SUMMARY:END -->
