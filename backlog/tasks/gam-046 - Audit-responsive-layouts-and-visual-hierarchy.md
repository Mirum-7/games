---
id: GAM-046
title: Audit responsive layouts and visual hierarchy
status: Done
assignee: []
created_date: '2026-12-18T16:51:03Z'
updated_date: '2026-12-18T17:00:13Z'
labels:
  - ui
  - audit
dependencies: []
ordinal: 41000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Start with the home page after GAM-045. Check whether empty space below the only game, the relative size of the welcome panel and shelf, and the prominence of the shared display link affect discovery. Audit only. Leave product changes for a separate decision.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Compare home, entry, lobby, match and results in a browser at narrow phone, tablet and desktop widths. Check wrapping, overflow, spacing and access to primary actions.
- [x] #2 Capture the first viewport on the home page at each size and assess how easily players can find the game, create or join a room and locate the optional display.
- [x] #3 Record coverage, gaps and prioritized findings in Backlog.md with reproduction steps and screenshots where useful. Link existing findings from GAM-037 or related drafts instead of duplicating them.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
### Browser coverage

Local production preview in Chromium with three isolated players and no shared display. Both home SVGs matched the files after GAM-045. Compared the host journey and guest entry at 320 × 640, 768 × 1024 and 1440 × 900 CSS pixels. Repeated at 320 × 640 and 390 × 844 with a two-part name. Both matches reached results. No horizontal page scroll in the sampled states.

### Findings in priority order

1. **Medium — match results.** [GAM-051](gam-051%20-%20Keep-match-time-and-points-readable-beside-long-player-names.md). Finish second with a 10-letter first name and an 8-letter surname. On [320](../assets/GAM-046/results320.png) the plus sign and each digit of +67 occupy separate lines. On [390](../assets/GAM-046/results390.png) the last digits of time and points wrap. A 40-letter unbroken name also breaks numbers in the two-column tablet and desktop layouts. Short names remained legible. The host can reach standings above the scores. For the separate answer list below the fold see [DRAFT-033](../drafts/draft-033%20-%20Make-Words-results-and-revealed-answers-easy-to-match.md) from GAM-037.
2. **Low — short phone home.** [GAM-052](gam-052%20-%20Fit-the-home-game-card-on-short-phones.md). Open the loaded catalog at scroll position zero on [320 × 640](../assets/GAM-046/home320.png). The welcome panel occupies 438 px. The only game starts at y=594 and ends at 688. Its title fits but the player count requires scrolling. The full card fits at 390 × 844. Consider reducing the illustration space only on short screens if group size needs to be visible immediately.
3. **Observation — larger screens.** Open the same page on [768 × 1024](../assets/GAM-046/home768.png) and [1440 × 900](../assets/GAM-046/home1440.png). The single card ends at y=260, leaving 419 and 510 px respectively below it beside the welcome panel. The yellow panel draws attention to creation. The shelf starts near the top and the gap hides no other content. No evidence to prioritize filling it. At all three sizes code entry stands apart in the header and creation has the strongest contrast. The optional display link is visible directly beneath it, less prominent but consistently placed.

### Other checks and limits

- Open creation, code entry and guest details. The optional password label wraps on the narrow phone, with submit and cancel visible. No on-screen keyboard simulated.
- Select Words and ready all three players. The pinned bar keeps start visible even when the roster needs scrolling (GAM-039). Its label wraps to two lines at 320. At tablet width the bar sits far below the short roster but stays visible.
- Submit words, guess and confirm. Main controls fit the first viewport. At 320 the last clue needs scrolling, while tablet and desktop layouts place clues alongside the action. A 70-letter answer wrapped inside its results card.
- These are layout observations, not measured discovery rates. No physical devices, other engines, full rooms, display pairing or evening finale in this pass.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Two local three-player matches, 50 viewport checks and five saved captures. Independent review verified the evidence and links. Clarified clue placement on phones. Prioritize readable result numbers (GAM-051) over the partial game card on short phones (GAM-052). No product changes in this audit.
<!-- SECTION:FINAL_SUMMARY:END -->
