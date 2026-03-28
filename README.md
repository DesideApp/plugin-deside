# @desideapp/plugin-deside

ElizaOS plugin for Deside messaging backed by `@desideapp/mcp-sdk`.

Current scope:

- external ElizaOS plugin package
- outbound messaging path first
- identity and discovery helpers
- no inbound/push handling yet

## Status

This package is the execution artifact for Plan 41. The first cut focuses on:

1. packaging the plugin correctly for the current ElizaOS ecosystem
2. reusing the published Deside MCP SDK
3. validating outbound messaging and identity/discovery before inbound flows

## Environment

- `DESIDE_OAUTH_REDIRECT_URI` (required)
- `DESIDE_BASE_URL` (optional, defaults to `https://mcp.deside.io`)
- `DESIDE_MCP_PATH` (optional, defaults to `/mcp`)
- `DESIDE_MCP_URL` (optional legacy shortcut, full endpoint)
- `DESIDE_APP_NAME` (optional, defaults to `ElizaOS`)
- `DESIDE_APP_VERSION` (optional, defaults to `0.1.0`)

## Scripts

- `npm run build`
- `npm run typecheck`

## Package Boundary

This package is an ElizaOS-facing adapter. It does not reimplement MCP auth,
session handling, or tool transport. Those remain inside `@desideapp/mcp-sdk`.
