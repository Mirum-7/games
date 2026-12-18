---
id: GAM-012
title: Define the public contract for game packages
status: Done
assignee: []
created_date: '2026-12-18T12:56:29Z'
updated_date: '2026-12-18T15:17:13Z'
labels:
  - sdk
milestone: m-3
dependencies:
  - GAM-006
ordinal: 12000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Specify server and client entry points, lifecycle, state projections, and versioning.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 A sample module connects through the registry without importing platform code or Prisma.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
When defining SDK entry points, verify that server consumers cannot pull in React through a shared re-export. Extend the workspace boundary checks for the chosen SDK layout.

Verified registry, version checks, client provider, shared manifest, server-only imports and production builds. Two independent M3 reviews covered SDK and runtime behavior.
<!-- SECTION:NOTES:END -->
