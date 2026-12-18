---
id: GAM-023
title: Agree on the shared UI kit and its public Game SDK interface
status: Done
assignee: []
created_date: '2026-12-18T13:34:53Z'
updated_date: '2026-12-18T13:51:59Z'
labels:
  - design
  - sdk
milestone: m-0
dependencies:
  - GAM-004
ordinal: 23000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Provide a consistent platform design and reusable components while keeping game logic independent of the UI.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Define the boundaries between platform controls and game screens, including shared themes and custom styling.
- [x] #2 Describe standard, mixed and fully custom game interfaces and compatibility with external packages.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Use Storybook as the shared UI kit showcase. Games can use the shared UI, combine it with custom components or use only the SDK logic. Provide agent access through the official addon-mcp.

User approved the shared UI kit and SDK distribution. The design reference is docs/design/ui-kit.md.
<!-- SECTION:NOTES:END -->
