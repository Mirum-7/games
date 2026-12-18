---
id: GAM-008
title: Implement permissions and device pairing
status: Backlog
assignee: []
created_date: '2026-12-18T12:56:29Z'
updated_date: '2026-12-18T13:56:12Z'
labels:
  - permissions
milestone: m-2
dependencies:
  - GAM-007
ordinal: 8000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Link the host’s phone and shared display using a one-time code and explicit confirmation.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Reusing the pairing code fails. The shared display receives no private data and cannot vote.
- [ ] #2 Only the phone confirmed by the initiating host can pair. Competing scans and a host transfer before confirmation cannot authorize another phone.
<!-- AC:END -->
