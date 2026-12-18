---
id: GAM-004
title: Approve the phone and shared display designs
status: Done
assignee: []
created_date: '2026-12-18T12:56:28Z'
updated_date: '2026-12-18T13:41:44Z'
labels:
  - design
milestone: m-0
dependencies: []
ordinal: 4000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Build on the words-game visual style with board game illustrations.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Approve the lobby, player screen and shared display that hides private data.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Use Anime.js for animations and automatic avatars inspired by words-game. Include a shared display, animated standings and a short game night finale. Defer customization and exclude special abilities from the MVP.

Three home and lobby designs were prepared. The catalog should accommodate multiple games even when only one is available. The demo catalog does not define the release scope.

Design B (Igroteka) was approved in full for both the home screen and lobby. See docs/design/igroteka/ for mobile and desktop references. The top navigation bar is for switching mockups only.

The interactive prototype at docs/design/igroteka/evening.html shows seven additional screens in style B with Anime.js. The demo checks covered the main transitions, ending a match early and hiding words on the shared display.

The user approved all seven additional screens, including the shared display and standings.
<!-- SECTION:NOTES:END -->
