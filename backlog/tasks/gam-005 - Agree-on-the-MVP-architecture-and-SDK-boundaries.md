---
id: GAM-005
title: Agree on the MVP architecture and SDK boundaries
status: Backlog
assignee: []
created_date: '2026-12-18T12:56:28Z'
updated_date: '2026-12-18T13:44:03Z'
labels:
  - platform
milestone: m-0
dependencies:
  - GAM-001
  - GAM-002
  - GAM-004
  - GAM-021
  - GAM-023
ordinal: 5000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Consolidate agreed decisions and open questions into a specification.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Review module contracts, the data model, testing and deployment plans. Obtain approval before implementation.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
The first release includes the platform and Words. Use a test fixture to verify second-module registration without developing another game. Support both in-person play and remote groups using an external voice call. Use Docker behind the existing Nginx Proxy Manager. Host administration is out of scope. An optional deployment-wide password protects room creation only. Guests can still join by invitation or code.
<!-- SECTION:NOTES:END -->
