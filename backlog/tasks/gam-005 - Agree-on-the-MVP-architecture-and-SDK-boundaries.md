---
id: GAM-005
title: Agree on the MVP architecture and SDK boundaries
status: Review
assignee: []
created_date: '2026-12-18T12:56:28Z'
updated_date: '2026-12-18T13:58:53Z'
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

Design ready for user review at docs/superpowers/specs/2026-12-18-mvp-design.md. Independent builder and security checks found no remaining major blockers after clarifying pairing approval, stale assignments and transaction ownership. The M0 simplicity review recommends a single test fixture and timestamp-based elapsed time in Words. No new infrastructure needed. The user approved a 12-player cap including waiting players, excluding shared displays. Replay keeps the same room and standings. A new room starts at zero. Implementation requires explicit approval.
<!-- SECTION:NOTES:END -->
