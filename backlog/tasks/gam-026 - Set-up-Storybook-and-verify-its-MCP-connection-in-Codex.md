---
id: GAM-026
title: Set up Storybook and verify its MCP connection in Codex
status: Backlog
assignee: []
created_date: '2026-12-18T13:37:52Z'
updated_date: '2026-12-18T14:52:32Z'
labels:
  - frontend
  - design
  - infrastructure
milestone: m-3
dependencies:
  - GAM-006
  - GAM-023
documentation:
  - docs/architecture/frontend.md
ordinal: 26000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Provide one UI kit showcase for development. Keep the preconfigured Codex entry disabled until the showcase is running.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Storybook runs locally and renders components using the platform theme.
- [ ] #2 Register the official addon-mcp and expose the component manifest. After enabling the MCP server in the project configuration, Codex can find a component and retrieve its documentation.
- [ ] #3 The app and games run without the Storybook server.
<!-- AC:END -->
