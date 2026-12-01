---
title: "Release notes 6.18"
description: "Built-in updates, release channels and compatibility audit in Raiton 6.18."
section: versions
order: 70
since: "6.0"
---

## 6.18.1-beta.38

**December 1, 2026** · `v6.18.1-beta.38` · [Compare on GitHub](https://github.com/protorians/raiton/compare/v6.18.0-beta.37...v6.18.1-beta.38)

Release and test fix around the `update` command.

- The release workflow now ignores a push that does not bump the package
  version.
- `update` tests derive the current version from `package.json` instead of
  hardcoding it.

No API changes.

## 6.18.0-beta.37

**December 1, 2026** · `v6.18.0-beta.37` · [Compare on GitHub](https://github.com/protorians/raiton/compare/v6.17.0-beta.36...v6.18.0-beta.37)

Version 6.18 makes the CLI self-updating. `raiton update` reads GitHub releases,
selects the right channel, installs the target version and audits project
compatibility.

### Release channels

- Three channels: `alpha`, `beta` and `stable` (`main` alias).
- The current channel is inferred from the installed version: an `-alpha.N`
  suffix targets `alpha`, `-beta.N` or `-rc.N` targets `beta`, and a bare
  version targets `stable`.
- `--channel` forces a channel; `RAITON_CHANNEL`, `RAITON_UPDATE_CHANNEL` and
  `RAITON_RELEASE_CHANNEL` do the same from the environment.
- A pre-release is never offered to a stable project, even when its tag has no
  suffix.

### `update` command

- `raiton update check` checks the current channel without installing.
- `raiton update` installs the latest release on the channel, then audits.
- `raiton update audit` audits the installed version without updating.
- `upgrade` alias; `apply`, `check` and `audit` actions.

| Option | Effect |
|---|---|
| `--channel <channel>` | Force `alpha`, `beta` or `main`/`stable` |
| `--release <version>` | Target a specific release, pre-releases accepted |
| `--manager <manager>` | Force `bun`, `npm`, `pnpm`, `yarn` or `deno` |
| `--dry-run` | Print the release and command without running them |
| `--force` | Reinstall even when the version is current |
| `--yes` | Accept a potentially breaking update without prompting |
| `--no-exact` | Let the package manager keep its dependency range |
| `--no-audit` | Skip the compatibility audit after installation |
| `--cached` / `--refresh` | Use the cache or force a GitHub lookup |
| `--timeout <ms>` | Bound the GitHub call and the `doctor` run |
| `--json` / `--quiet` | Machine output or silence for the notifier |

- The package manager is detected from `packageManager`, lock files, then the
  runtime; `--manager` and `RAITON_PACKAGE_MANAGER` win.
- A major bump, a `0.x` minor bump or a *Breaking Changes* section in the
  GitHub notes triggers a confirmation (`--yes` in non-interactive mode).
- `--json` emits a single document; compatibility errors use exit code `4`.

### Compatibility audit

- Checks the version actually installed in `node_modules`, non-optional
  `peerDependencies` and the current runtime `engines`.
- Runs the freshly installed CLI `doctor --json` and aggregates errors,
  warnings and information.
- Stable audit codes: `PACKAGE_MISSING`, `RAITON_NOT_DECLARED`,
  `RAITON_NOT_INSTALLED`, `RAITON_VERSION_MISMATCH`, `RUNTIME_UNSUPPORTED`,
  `PEER_DEPENDENCY_MISSING`.
- An install failure returns `UPDATE_INSTALL_FAILED`; a missing manager returns
  `PACKAGE_MANAGER_MISSING`.

### Passive reminder

- After an interactive command, the CLI reads a local cache and prints one line
  to `stderr` when a newer release exists.
- The cache lives for 6 hours by default and a detached refresh avoids blocking
  the current command.
- The reminder is disabled for `--json`, `--help`, `--version`, `update`,
  `version`, in CI and when `stderr` is not a TTY.
- `RAITON_NO_UPDATE_CHECK=1` or `NO_UPDATE_NOTIFIER=1` disable it;
  `RAITON_UPDATE_REFRESH=1` prevents the background process recursion.

```bash
RAITON_NO_UPDATE_CHECK=1 bun raiton dev
```

### Cache and environment

| Variable | Role |
|---|---|
| `RAITON_NO_UPDATE_CHECK` | Disable the passive reminder |
| `NO_UPDATE_NOTIFIER` | Disable alias |
| `RAITON_UPDATE_REFRESH` | Prevent recursive refresh |
| `RAITON_UPDATE_CACHE_FILE` | Relocate `update-check.json` |
| `RAITON_UPDATE_CHECK_TTL_MS` | Cache lifetime (6 h by default) |
| `RAITON_CACHE_DIR` / `XDG_CACHE_HOME` | Cache root |
| `RAITON_UPDATE_API_URL` | GitHub API mirror or proxy |
| `RAITON_REPO` | Alternative GitHub repository |
| `GITHUB_TOKEN` / `GH_TOKEN` | Raise the GitHub API limit |
| `RAITON_PACKAGE_MANAGER` | Force the package manager |

By default, the cache lives in `~/.cache/raiton/update-check.json` (or
`$XDG_CACHE_HOME/raiton/update-check.json`).

### Migration from 6.17

No breaking changes. `raiton update` is an additive command.

1. Run `raiton update check --json` to inspect the current channel and release.
2. Use `--dry-run` before the first `raiton update`.
3. In CI, keep `RAITON_NO_UPDATE_CHECK=1` to avoid the passive reminder.
4. If your project is stable, do not force `--channel alpha` or `beta`.


## History

| Version | Key point |
|---|---|
| 6.18 | Built-in updates, release channels and compatibility audit |
| 6.17 | Passport authentication, GraphQL, BullMQ queues and CQRS |
| 6.16 | Decorated plugins, ecosystem debug and ORM declaration |
| 6.15 | Project CLI commands |
| 6.14 | ORM kits |
| 6.13 | Event runtime, MCP HTTP and NDJSON CLI |
| 6.12 | Artifact bridge |
| 6.11 | AI-assisted runtime debug |
| 6.10 | Performance, benchmarks, and consolidation |
| 6.9 | Contracts, manifest, MCP stdio, observability, CLI |
| 6.8 | Scheduler and queues |
| 6.7 | HTTP cache and ETag |
| 6.6 | Health checks, CSRF, DI artifacts |

See [all versions](/docs/versioning).
