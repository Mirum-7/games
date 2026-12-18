---
id: GAM-015
title: Build the lobby and waiting room
status: Backlog
assignee: []
created_date: '2026-12-18T12:56:29Z'
updated_date: '2026-12-18T14:52:32Z'
labels:
  - frontend
milestone: m-4
dependencies:
  - GAM-013
  - GAM-025
documentation:
  - docs/architecture/frontend.md
ordinal: 15000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The host chooses a game. Other participants can read the rules and mark themselves ready.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Players joining mid-match see the public view and can play the next match without rejoining.
- [ ] #2 Each participant automatically receives a colorful words-game-style avatar that stays the same throughout the evening without manual setup.
- [ ] #3 Alongside the QR code and room code, the host can copy an invitation link. The link grants no host privileges.
- [ ] #4 Explain when the room is full to a new player, including a display-only host trying to take a player seat.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Follow design B from GAM-004 for the home page and lobby. Keep the multi-game catalog layout regardless of how many modules are available.
<!-- SECTION:NOTES:END -->
