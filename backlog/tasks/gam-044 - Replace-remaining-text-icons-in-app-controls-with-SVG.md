---
id: GAM-044
title: Replace remaining text icons in app controls with SVG
status: Done
assignee: []
created_date: '2026-12-18T16:39:24Z'
updated_date: '2026-12-18T16:40:13Z'
labels: []
dependencies: []
ordinal: 40000
---

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Audit the web app, games and UI kit for icon glyphs. Replace the create and close icons while preserving labels, punctuation, numeric signs and behavior.
<!-- AC:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Replaced the create-room plus and shared modal close glyph with decorative SVG. Verified accessible names, icon clicks, keyboard dismissal and close target alignment in Chromium and WebKit at 320, 390 and 883 px. Independent review passed and bun run check passed with 47 tests.
<!-- SECTION:FINAL_SUMMARY:END -->
