---
title: "Release notes 6.10"
description: "Performance, benchmarks and consolidation in Raiton 6.10."
section: versions
order: 70
since: "6.0"
---

## 6.10.0-beta.28

**November 27, 2026** · `v6.10.0-beta.28` · [Compare on GitHub](https://github.com/protorians/raiton/compare/v6.9.1-beta.27...v6.10.0-beta.28)

Version 6.10 consolidates the gains of 6.9 and focuses on performance.

### Performance

- Optimized routing, HTTP pipeline and startup.
- Benchmarks added for routing, the pipeline and startup.
- Benchmark budgets calibrated on shared runners.
- Non-regression tests to watch performance.

### Consolidation

- Schema-first contracts, manifest, MCP stdio, observability and CLI shipped in
  the same release.
- No API change compared to 6.9.

### Migration from 6.9

No breaking changes. Update the `raiton` package and the CLI; the rest of the
application code remains compatible.

## History

| Version | Key point |
|---|---|
| 6.10 | Performance, benchmarks, and consolidation |
| 6.9 | Contracts, manifest, MCP stdio, observability, CLI |
| 6.8 | Scheduler and queues |
| 6.7 | HTTP cache and ETag |
| 6.6 | Health checks, CSRF, DI artifacts |

See [all versions](/docs/versioning).
