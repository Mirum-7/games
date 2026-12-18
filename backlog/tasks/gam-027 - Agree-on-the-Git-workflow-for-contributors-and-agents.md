---
id: GAM-027
title: Agree on the Git workflow for contributors and agents
status: Done
assignee: []
created_date: '2026-12-18T13:44:04Z'
updated_date: '2026-12-18T14:53:55Z'
labels:
  - infrastructure
milestone: m-0
dependencies: []
ordinal: 27000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Keep local history readable and coordinate parallel work on one repository.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Define commit scope, task references, branching and when agents may commit or publish changes.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Approved workflow B. The primary agent manages task branches and verified local Conventional Commits. Merging into main and pushing each require user approval. Lefthook selected without Commitlint.

GAM-030 supersedes the original local merge approval rule. See AGENTS.md for the current Git workflow.
<!-- SECTION:NOTES:END -->
