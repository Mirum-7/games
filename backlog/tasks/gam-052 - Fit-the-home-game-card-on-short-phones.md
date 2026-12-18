---
id: GAM-052
title: Fit the home game card on short phones
status: Done
assignee: []
created_date: '2026-12-18T16:59:33Z'
updated_date: '2026-12-18T17:01:30Z'
labels:
  - ui
dependencies: []
ordinal: 46000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
GAM-046. Reduce the welcome illustration and vertical spacing on phones up to 700 px tall.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 At 320 x 640 and 375 x 667 the entire Words card and all home actions fit without scrolling.
- [x] #2 Preserve the layout on taller phones, tablets and desktops.
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Reduced illustration height and paragraph margins on short phones only. In Chromium the complete card including its shadow ends at y=624 on [320 × 640](../assets/GAM-052/home320.png) and y=651 on 375 × 667. Verified all home actions, the original 390 × 844 layout and byte-identical home captures at 768 × 1024 and 1440 × 900 against GAM-046. Independent review found no issues.
<!-- SECTION:FINAL_SUMMARY:END -->
