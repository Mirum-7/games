---
id: GAM-037
title: Audit the local game night UI and UX
status: Done
assignee: []
created_date: '2026-12-18T16:08:26Z'
updated_date: '2026-12-18T16:11:28Z'
labels: []
dependencies: []
ordinal: 35000
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Exercise the main player journey on phone and desktop browser viewports using local services.
- [x] #2 Compare with approved references and record prioritized reproducible findings without changing the product.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Audited local production build 44a21d4 with disposable PostgreSQL and separate Chromium contexts. Verified code and link entry, readiness changes, setup cancellation, a complete three-player match without a display, standings and replay, offline recovery and twelve-player early finish with a display. Viewports included 390 x 844, 320 x 640 for narrow lobby, and 1440 x 900. Compared the approved Igroteka mobile lobby and evening prototype. The prototype also places actions after the roster. The current mobile lobby shows three players in approximately the same space as five in the reference. The display showed progress and no secret words during guessing. No physical devices, human usability study or external deployment.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Full player journey verified locally. Independent review confirmed all six findings against screenshots and code. DRAFT-028 and DRAFT-029 have the highest proposed priority. DRAFT-030 through DRAFT-033 cover finale eligibility, offline feedback, readiness resets and results. No application changes.
<!-- SECTION:FINAL_SUMMARY:END -->
