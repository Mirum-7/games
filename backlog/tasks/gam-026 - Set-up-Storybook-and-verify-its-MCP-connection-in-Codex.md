---
id: GAM-026
title: Set up Storybook and verify its MCP connection in Codex
status: Done
assignee: []
created_date: '2026-12-18T13:37:52Z'
updated_date: '2026-12-18T15:17:14Z'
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
- [x] #1 Storybook runs locally and renders components using the platform theme.
- [x] #2 Register the official addon-mcp and expose the component manifest. After enabling the MCP server in the project configuration, Codex can find a component and retrieve its documentation.
- [x] #3 The app and games run without the Storybook server.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Ran Storybook on localhost:6006, verified the enabled connector with codex mcp get storybook and called docs-list and docs-show directly via MCP to inspect igroteka-button. This running Codex session has no hot-loaded Storybook tools.

Verified production builds and fixture execution with Storybook stopped. The local MCP endpoint answered docs-list and docs-show. Bun reported a transitive Valibot peer warning during initial installation.
<!-- SECTION:NOTES:END -->
