---
title: "Release notes 6.11"
description: "AI-assisted runtime debug in Raiton 6.11."
section: versions
order: 70
since: "6.0"
---

## 6.11.1-beta.30

**November 27, 2026** · `v6.11.1-beta.30` · [Compare on GitHub](https://github.com/protorians/raiton/compare/v6.11.0-beta.29...v6.11.1-beta.30)

Documentation fix and preparation for 6.12. No API changes from 6.11.0.

## 6.11.0-beta.29

**November 27, 2026** · `v6.11.0-beta.29` · [Compare on GitHub](https://github.com/protorians/raiton/compare/v6.10.0-beta.28...v6.11.0-beta.29)

Version 6.11 adds AI-assisted runtime debug. The surface is opt-in and leaves
existing behavior untouched when disabled.

### Runtime debug

- `call`, `requests`, `explain` and `verify` commands, plus replay through
  `call --replay`.
- Bounded in-memory request journal with redaction, timeline, source location
  and HMR staleness detection.
- Debug MCP server (`raiton mcp debug`) over stdio and HTTP, with scopes, audit
  and the conformance suite.
- Enriched errors: `hint`, expected and received values, contract location.
- Route examples and error documentation published in the manifest and OpenAPI.
- Surfaces disabled by default in production, local binding and a constant-time
  compared token.

### Migration from 6.10

No breaking changes. Debug stays disabled in production unless `debug.enabled`
is true.

## History

| Version | Key point |
|---|---|
| 6.11 | AI-assisted runtime debug |
| 6.10 | Performance, benchmarks and consolidation |
| 6.9 | Contracts, manifest, MCP stdio, observability, CLI |
| 6.8 | Scheduler and queues |

See [all versions](/docs/versioning).
