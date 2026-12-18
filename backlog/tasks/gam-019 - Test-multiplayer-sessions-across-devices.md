---
id: GAM-019
title: Test multiplayer sessions across devices
status: Backlog
assignee: []
created_date: '2026-12-18T12:56:29Z'
updated_date: '2026-12-18T13:41:44Z'
labels:
  - testing
milestone: m-7
dependencies:
  - GAM-016
  - GAM-017
  - GAM-022
ordinal: 19000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Simulate a game night in isolated Playwright contexts.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Play two matches of Words in the same room without rejoining. Verify cumulative scores, phone state recovery and the absence of private data on the shared display.
- [ ] #2 Remote players can join through a link shared on an external call and finish a match on separate devices without a shared display.
<!-- AC:END -->
