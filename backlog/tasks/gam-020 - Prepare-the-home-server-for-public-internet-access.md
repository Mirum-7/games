---
id: GAM-020
title: Prepare the home server for public internet access
status: Backlog
assignee: []
created_date: '2026-12-18T12:56:29Z'
updated_date: '2026-12-18T15:49:56Z'
labels:
  - infrastructure
milestone: m-7
dependencies:
  - GAM-019
  - GAM-034
  - GAM-035
ordinal: 20000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Host the first release on a home server with a public IP address and a domain. Allow migration to a cloud server without application code changes.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Verify migrations, HTTPS, WebSocket connectivity and match recovery after a restart in a test environment.
- [ ] #2 The website, HTTPS API and WSS are accessible externally. Keep the database, Storybook, Backlog.md, MCP and development tools private.
- [ ] #3 Document domain settings, secrets, backups and restoration for server migration.
- [ ] #4 Document how to enable and disable the room creation password without committing secrets.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Use Docker and the existing Nginx Proxy Manager. Keep deployment guidance to the application boundary: web and API upstreams, WebSocket support, configuration and persistent data. No additional proxy or host administration. Keep the application portable to a cloud host.

Verify API throttling behind the actual reverse proxy, including shared IPs, pairing polls and concurrent guest arrivals. Do not trust unverified forwarding headers.

Local packaging, recovery rehearsal and documentation are tracked separately in GAM-033 through GAM-035. Verify these instructions against the actual host before closing.
<!-- SECTION:NOTES:END -->
