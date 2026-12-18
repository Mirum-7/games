---
id: GAM-025
title: Build the shared Igroteka UI kit and expose it through the SDK
status: Backlog
assignee: []
created_date: '2026-12-18T13:34:53Z'
updated_date: '2026-12-18T14:52:32Z'
labels:
  - frontend
  - sdk
  - design
milestone: m-3
dependencies:
  - GAM-012
  - GAM-023
documentation:
  - docs/architecture/frontend.md
ordinal: 25000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Identify reusable components in the approved mockups. Define which components game packages can access.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The platform and Words share one implementation of common components.
- [ ] #2 A test game package can replace individual components or opt out of the shared UI without changes to the core. Game styles do not affect the lobby after leaving a game.
- [ ] #3 Storybook shows key component states and examples combining the public SDK UI with custom game components.
<!-- AC:END -->
