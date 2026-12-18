---
id: GAM-006
title: Set up the monorepo and automated checks
status: Done
assignee: []
created_date: '2026-12-18T12:56:29Z'
updated_date: '2026-12-18T14:10:35Z'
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
- [x] #1 A clean environment supports reproducible builds, linting, type checks, and test runs. Automated checks enforce import boundaries.
- [x] #2 Pin Lefthook in the Bun workspace and install the repository hooks on a clean checkout. Validate Conventional Commit headers without Commitlint. Keep local checks fast.
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Configured Bun workspaces, Next.js with Tailwind and shadcn aliases, Elysia health endpoint, Prisma PostgreSQL client generation and pinned Lefthook. Verified a frozen install in a clean Git copy, both hooks with invalid input, a valid header, lint and import checks, type checks, seven tests, both production builds and the placeholder in Chrome. Independent review confirmed the explicit node_modules import fix. GAM-012 tracks SDK re-export coverage.
<!-- SECTION:FINAL_SUMMARY:END -->
