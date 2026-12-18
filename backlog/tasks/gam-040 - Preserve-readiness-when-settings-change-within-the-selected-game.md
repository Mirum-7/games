---
id: GAM-040
title: Preserve readiness when settings change within the selected game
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
GAM-037. Changing the hidden recipient setting currently clears readiness on every phone. Preserve existing readiness when only settings change. Keep the current setting visible. Switching games and returning after play remain separate events. GAM-038 explores this behavior without changing the app.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Retain readiness on settings edits within one game while invalidating stale starts.
- [x] #2 Verify game changes and return to lobby still clear readiness.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Keep the lobby ID rotation for settings edits. Wait for updated lobby state before enabling Start after an early acknowledgment. Independent review verified the stale start guard, documentation and tests.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
All 21 database integration tests passed. Twelve browser clients started with the new setting and retained readiness. Switching games and returning after cancellation reset readiness.
<!-- SECTION:FINAL_SUMMARY:END -->
