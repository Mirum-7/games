---
id: GAM-032
title: Distinguish automatically assigned avatars in the same room
status: Done
assignee: []
created_date: '2026-12-18T15:30:51Z'
updated_date: '2026-12-18T15:57:30Z'
labels: []
dependencies: []
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Two players in a browser test received visually identical faces and colors. Explore reducing collisions without manual selection or changing an existing avatar when players join or leave.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Assign distinct faces and color combinations without changing existing avatars on roster updates.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Verified 48 distinct renders, 12 concurrent seats and four browser profiles. Slots remain attached to members. After 24 entries the palette repeats with a numbered marker. Legacy UUIDs retain their original rendering and can resemble new faces in existing rooms.
<!-- SECTION:NOTES:END -->
