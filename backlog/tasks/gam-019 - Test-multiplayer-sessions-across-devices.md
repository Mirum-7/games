---
id: GAM-019
title: Test multiplayer sessions across devices
status: In Progress
assignee: []
created_date: '2026-12-18T12:56:29Z'
updated_date: '2026-12-18T15:40:12Z'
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
- [x] #1 Play two matches of Words in the same room without rejoining. Verify cumulative scores, phone state recovery and the absence of private data on the shared display.
- [ ] #2 Remote players can join through a link shared on an external call and finish a match on separate devices without a shared display.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Check invitation and pairing QR codes with physical cameras. Exercise a slow WebSocket where the host receives the presentation acknowledgment first. Recovery can skip the animation and must always show the correct final scores.

Verified locally with isolated Chromium contexts and disposable PostgreSQL. Paired the host by link, played two matches with three phones and a display, toggled hidden recipients, refreshed a phone, inspected live display frames for secrets and delayed standings frames until after HTTP acknowledgment. Totals were 200, 133 and 67 after rounding. In a separate room, three isolated clients joined without a display, recovered after an offline interval and completed an early finish. Outstanding manual checks: invitation and pairing QR codes with physical cameras and a remote call across separate devices and networks.
<!-- SECTION:NOTES:END -->
