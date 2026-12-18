---
id: GAM-002
title: Agree on the rules for Words
status: Done
assignee: []
created_date: '2026-12-18T12:56:28Z'
updated_date: '2026-12-18T13:41:44Z'
labels:
  - game:words
milestone: m-0
dependencies: []
ordinal: 2000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Describe how word assignments work and when participation ends.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Define word visibility, placement and what happens if a player leaves before or after entering a word.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Competitive mode tracks placement, guessing time and points.

The 3–12 players form a single cycle. Before guessing correctly, players can see only the words assigned to others. Afterward, they can see every word as spectators. The shared display hides all words until the end. If a player leaves during setup, rebuild the cycle while preserving as many assignments as possible. Return to the lobby if fewer than three players remain during setup. Once guessing begins, preserve words and earned places. The match ends once all remaining players have guessed correctly or the host ends it. Rank players in the order they guessed correctly. Scores decrease linearly from 100 to 100/N. Players who did not guess correctly receive 0.
<!-- SECTION:NOTES:END -->
