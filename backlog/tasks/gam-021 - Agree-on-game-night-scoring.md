---
id: GAM-021
title: Agree on game night scoring
status: Done
assignee: []
created_date: '2026-12-18T13:09:52Z'
updated_date: '2026-12-18T13:41:44Z'
labels:
  - platform
  - sdk
milestone: m-0
dependencies: []
ordinal: 21000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Sum points across games in the same room and display standings in the lobby. Keep these totals separate from long-term statistics.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Define a common scoring scale and awards for multiple winners.
- [x] #2 New players start at the lowest current score. Define how to handle returning players and players who join mid-match.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Each player can earn up to 100 points per match regardless of duration. Each joint winner receives 100. In Words, place p earns 100 × (N − p + 1) / N. Players who did not guess correctly receive 0. New players, including those joining from the waiting room, receive the lowest player score immediately before their first match, or 0 if the standings are empty. Returning players keep their previous score.
<!-- SECTION:NOTES:END -->
