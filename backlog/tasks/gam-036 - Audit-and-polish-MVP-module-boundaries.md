---
id: GAM-036
title: Audit and polish MVP module boundaries
status: Done
assignee: []
created_date: '2026-12-18T16:03:35Z'
updated_date: '2026-12-18T16:06:36Z'
labels: []
dependencies: []
ordinal: 34000
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Audit dependencies and duplication against the agreed architecture.
- [x] #2 Restrict game imports to registration and tests, including aliases and relative paths.
- [x] #3 Isolate game registration and preserve registry injection.
- [x] #4 Consolidate internal API types without changing transactions.
- [x] #5 Share web command and HTTP setup while preserving retry behavior.
- [x] #6 Verify checks, independent review and simplification review.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Audit found unrestricted game entry imports, registration embedded in match handling, shared command types owned by pairing and repeated Eden setup. No unused locals or parameters found by TypeScript across workspaces. Independent review identified two alias bypasses. Both reviewers verified the fixes. Separate simplification review found no unnecessary abstractions, dependencies or tests.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Isolated game registration and consolidated API actor types and web command creation. Preserved public contracts and user flows. bun run check passed with 44 tests and both builds after refreshing the Turbopack cache. bun run test:db passed 20 integration tests with isolated PostgreSQL.
<!-- SECTION:FINAL_SUMMARY:END -->
