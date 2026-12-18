---
id: GAM-033
title: Package the game night services with Docker Compose
status: Done
assignee: []
created_date: '2026-12-18T15:49:50Z'
updated_date: '2026-12-18T15:57:30Z'
labels: []
milestone: m-7
dependencies: []
ordinal: 31000
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Start production web, API and persistent private PostgreSQL with migrations from a clean build.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Built the shared image and started a clean Compose project. Five migrations succeeded, only loopback application ports were published, and the PostgreSQL volume survived recreation.
<!-- SECTION:NOTES:END -->
