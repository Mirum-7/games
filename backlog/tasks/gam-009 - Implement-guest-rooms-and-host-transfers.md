---
id: GAM-009
title: Implement guest rooms and host transfers
status: Backlog
assignee: []
created_date: '2026-12-18T12:56:29Z'
updated_date: '2026-12-18T13:58:38Z'
labels:
  - platform
milestone: m-2
dependencies:
  - GAM-008
ordinal: 9000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Handle temporary disconnections separately from voluntary departures with a host transfer.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 After all host devices have been offline for three minutes, only one member can claim the role even under concurrent requests.
- [ ] #2 An environment variable enables a shared room creation password. When configured, the server rejects missing or invalid passwords for every creation path. Existing room invitations and codes work without it. With the variable unset, creation is open.
- [ ] #3 Admit up to 12 distinct players, including waiting players. Concurrent joins cannot claim the same last seat. Existing players may reconnect at capacity and shared displays take no seat.
<!-- AC:END -->
