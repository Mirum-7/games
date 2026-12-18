---
id: GAM-016
title: Add an optional shared display
status: Done
assignee: []
created_date: '2026-12-18T12:56:29Z'
updated_date: '2026-12-18T15:30:51Z'
labels:
  - frontend
milestone: m-4
dependencies:
  - GAM-015
ordinal: 16000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Support connecting a monitor and creating a room from a computer.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The display takes no player slot. Players can continue on their phones if the display disconnects.
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Verified display creation and joining, explicit pairing, continued phone play after disconnect, and refusal to resume a private player session in display mode. The pairing URL was exercised directly in Chromium. Physical camera coverage remains for GAM-019.
<!-- SECTION:FINAL_SUMMARY:END -->
