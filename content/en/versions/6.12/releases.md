---
title: "Release notes 6.12"
description: "Artifact bridge in Raiton 6.12."
section: versions
order: 70
since: "6.0"
---

## 6.12.0-beta.31

**November 27, 2026** · `v6.12.0-beta.31` · [Compare on GitHub](https://github.com/protorians/raiton/compare/v6.11.1-beta.30...v6.12.0-beta.31)

Version 6.12 adds the artifact bridge to mount non-conventional artifacts
without changing the existing scan.

### Artifact bridge

- Auto-discovered `artifacts.bridge.ts`, with metadata-based classification.
- Support for npm packages, non-conventional local files, middleware, hooks and
  plugin delegation.
- Direct-dependency discovery through `package.json#raiton.artifacts`.
- `scan`/`bridge` origin exposed in the manifest, `artifact`, `inspect`, `why`
  and `doctor`.
- Stable `BRIDGE_*` diagnostics and hot reload of the bridge.
- Dedicated Node.js compilation (`artifacts.bridge.mjs`).

### Migration from 6.11

No breaking changes. Without `artifacts.bridge.ts`, artifact scanning is
identical.

## 6.11.0-beta.29

**November 27, 2026** · `v6.11.0-beta.29` · [Compare on GitHub](https://github.com/protorians/raiton/compare/v6.10.0-beta.28...v6.11.0-beta.29)

Version 6.11 adds AI-assisted runtime debug: `call`, `requests`, `explain` and
`verify` commands, a bounded journal, a debug MCP server and enriched errors.
Opt-in surface, no breaking changes.

## History

| Version | Key point |
|---|---|
| 6.12 | Artifact bridge |
| 6.11 | AI-assisted runtime debug |
| 6.10 | Performance, benchmarks and consolidation |
| 6.9 | Contracts, manifest, MCP stdio, observability, CLI |

See [all versions](/docs/versioning).
