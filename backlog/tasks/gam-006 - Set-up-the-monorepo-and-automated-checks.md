---
id: GAM-006
title: Set up the monorepo and automated checks
status: Backlog
assignee: []
created_date: '2026-12-18T12:56:29Z'
updated_date: '2026-12-18T13:47:09Z'
labels:
  - infrastructure
milestone: m-1
dependencies:
  - GAM-005
ordinal: 6000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Configure Bun Workspaces, Next.js, Elysia, Tailwind, shadcn, and Prisma.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 A clean environment supports reproducible builds, linting, type checks, and test runs. Automated checks enforce import boundaries.
- [ ] #2 Pin Lefthook in the Bun workspace and install the repository hooks on a clean checkout. Validate Conventional Commit headers without Commitlint. Keep local checks fast.
<!-- AC:END -->
