---
title: "Updating Raiton"
description: "Check and install an update from GitHub releases with raiton update: alpha, beta and stable channels, compatibility audit, cache and passive reminder."
section: cli
order: 49
since: "6.18"
---

Since 6.18, the CLI can update itself. `raiton update` reads the releases
published on GitHub, selects the latest version on the current channel, installs
it with the project package manager and verifies that the project remains
compatible.

```bash
bun raiton update check          # what does my channel offer?
bun raiton update --dry-run      # what is the install plan?
bun raiton update                # install, then audit
bun raiton update audit --json   # audit without installing
```

The command never runs automatically: the passive reminder only prints one
line.

## Release channels

Raiton publishes one GitHub release per channel:

| Channel | Versions | Audience |
|---|---|---|
| `stable` (`main`) | `X.Y.Z` | Production |
| `beta` | `X.Y.Z-beta.N`, `-rc.N` | Preview |
| `alpha` | `X.Y.Z-alpha.N` | Advanced development |

The current channel is **inferred from the installed version**:

- `6.18.1-beta.38` → `beta`;
- `6.19.0-alpha.2` → `alpha`;
- `6.18.1` → `stable`.

A pre-release is never offered to a stable project, even when its tag has no
suffix. To switch channels:

```bash
bun raiton update --channel beta
bun raiton update check --channel main --json
```

`RAITON_CHANNEL`, `RAITON_UPDATE_CHANNEL` and `RAITON_RELEASE_CHANNEL` do the
same without an option.

## Commands

### `update check`

Prints the channel, current version, latest release and a message. Changes
nothing.

```bash
bun raiton update check
bun raiton update check --channel beta --json
bun raiton update check --cached     # read the cache without calling GitHub
bun raiton update check --refresh    # force a GitHub lookup
```

### `update`

Installs the latest release on the channel, then runs the compatibility audit.
The `upgrade` alias is accepted.

```bash
bun raiton update
bun raiton update --release 6.17.0-beta.36
bun raiton update --dry-run
bun raiton update --no-audit
```

### `update audit`

Audits the installed version without installing anything.

```bash
bun raiton update audit
bun raiton update audit --json
```

## Options

| Option | Effect |
|---|---|
| `--channel <channel>` | Force `alpha`, `beta` or `main`/`stable` |
| `--release <version>` | Target a specific release, pre-releases accepted |
| `--manager <manager>` | Force `bun`, `npm`, `pnpm`, `yarn` or `deno` |
| `--dry-run` | Print the release and command without running them |
| `--force` | Reinstall even when the current version is up to date |
| `--yes` | Accept the update without confirmation |
| `--no-exact` | Let the manager keep its dependency range |
| `--no-audit` | Skip the post-install audit |
| `--cached` | Use the cached result |
| `--refresh` | Force the GitHub API lookup |
| `--timeout <ms>` | Bound the GitHub call and the `doctor` run |
| `--json` | Emit a single JSON document on `stdout` |
| `--quiet` | Suppress human output (notifier) |

## Package manager

The manager is detected in this order:

1. `RAITON_PACKAGE_MANAGER` or `--manager`;
2. the `packageManager` field in `package.json`;
3. lock files (`bun.lock`, `pnpm-lock.yaml`, `yarn.lock`, `package-lock.json`,
   `deno.lock`);
4. the current runtime (`deno`, `bun`, otherwise `npm`).

The package is reinstalled with an **exact** version by default (`--exact`,
`--save-exact`). `--no-exact` restores the manager's usual range. The
`devDependencies` placement is preserved.

## Breaking updates

An update is flagged as potentially breaking when:

- the **major** number increases;
- the project is on `0.x` and the **minor** number increases;
- or the GitHub release notes contain a *Breaking Changes* section.

Since 6.19, the CLI asks for confirmation for **every** update in a terminal,
with a stronger warning and a default "no" answer when the update is breaking.
Declining returns the `cancelled` status without installing anything.

In non-interactive mode or with `--json`, a breaking update requires `--yes`;
otherwise the command fails with `BREAKING_UPDATE_CONFIRMATION_REQUIRED`. A
non-breaking update is applied directly.

## Compatibility audit

After installation, the audit checks:

| Check | Detail |
|---|---|
| Installed version | `node_modules/raiton/package.json` |
| `peerDependencies` | Required dependencies that are not declared |
| `engines` | Current Bun, Node or Deno version |
| `doctor` | Runs the `doctor` of the freshly installed CLI |

`doctor` runs with `--json` from the freshly installed package, then the
diagnostics are aggregated (errors, warnings, information).

| Code | Severity | Meaning |
|---|---|---|
| `PACKAGE_MISSING` | error | `package.json` not found |
| `RAITON_NOT_DECLARED` | error | `raiton` is not a declared dependency |
| `RAITON_NOT_INSTALLED` | error | package missing from `node_modules` |
| `RAITON_VERSION_MISMATCH` | warning | installed version differs from the target |
| `RUNTIME_UNSUPPORTED` | error | runtime outside the `engines` range |
| `PEER_DEPENDENCY_MISSING` | warning | required peer not declared |

When the audit reports errors, the output status becomes `updated-with-errors`
and the exit code is `4`. Install failures use `UPDATE_INSTALL_FAILED`; a
missing manager uses `PACKAGE_MANAGER_MISSING`.

## Passive reminder

After an interactive command, the CLI may print to `stderr`:

```text
[raiton] Update available on beta: 6.19.0-beta.39 (current 6.18.1-beta.38)
[raiton] Run `raiton update` to install it, or `raiton update check` for details.
```

The reminder:

- never prints to `stdout`, so it does not break `--json`;
- is skipped for `--help`, `--version`, `update`, `version`, when `CI` is `1`,
  `true` or `yes`, and when `stderr` is not a TTY;
- reads a local cache valid for **6 hours**;
- schedules a detached refresh so it never blocks the current command.

To disable it:

```bash
RAITON_NO_UPDATE_CHECK=1 bun raiton dev
```

`NO_UPDATE_NOTIFIER=1` is an alias. `RAITON_UPDATE_REFRESH=1` prevents the
background process from restarting in a loop.

## Cache and environment

| Variable | Role |
|---|---|
| `RAITON_NO_UPDATE_CHECK` | Disable the passive reminder |
| `NO_UPDATE_NOTIFIER` | Disable alias |
| `RAITON_UPDATE_REFRESH` | Prevent recursive refresh |
| `RAITON_UPDATE_CACHE_FILE` | Relocate `update-check.json` |
| `RAITON_UPDATE_CHECK_TTL_MS` | Cache lifetime (6 h by default) |
| `RAITON_CACHE_DIR` | Cache root |
| `XDG_CACHE_HOME` | Cache root per the XDG spec |
| `RAITON_UPDATE_API_URL` | GitHub API mirror or proxy |
| `RAITON_REPO` | Alternative GitHub repository |
| `GITHUB_TOKEN` / `GH_TOKEN` | Raise the GitHub API limit |
| `RAITON_PACKAGE_MANAGER` | Force the package manager |
| `RAITON_NO_INTERACTIVE` | Disable the interactive confirmation |
| `RAITON_CHANNEL` | Force the channel |
| `RAITON_UPDATE_CHANNEL` | Channel alias |
| `RAITON_RELEASE_CHANNEL` | Channel alias |

By default, the cache is written to
`~/.cache/raiton/update-check.json` (or
`$XDG_CACHE_HOME/raiton/update-check.json`). The directory may be read-only:
the reminder is then simply disabled.

## JSON output

`--json` returns a single document:

```json
{
  "schemaVersion": "1.0.0",
  "status": "update-available",
  "channel": "beta",
  "currentVersion": "6.18.1-beta.38",
  "targetVersion": "6.19.0-beta.39",
  "installedVersion": "6.18.1-beta.38",
  "updateAvailable": true,
  "breaking": false,
  "fromCache": false,
  "release": {
    "version": "6.19.0-beta.39",
    "tagName": "v6.19.0-beta.39",
    "url": "https://github.com/protorians/raiton/releases/…",
    "prerelease": true,
    "breaking": false
  },
  "install": null,
  "message": "Update available: 6.18.1-beta.38 -> 6.19.0-beta.39"
}
```

Possible statuses: `update-available`, `up-to-date`, `no-release`, `dry-run`,
`updated`, `updated-with-errors`, `cancelled`.

## Troubleshooting

| Symptom | Likely cause | Action |
|---|---|---|
| `UPDATE_RATE_LIMITED` | GitHub limit reached | Retry later or set `GITHUB_TOKEN` |
| `UPDATE_TIMEOUT` | Slow network | `--timeout 20000` or retry |
| `RELEASE_NOT_FOUND` | Version unavailable | `raiton update check`, then fix `--release` |
| `PACKAGE_MANAGER_MISSING` | Manager not installed | `--manager npm` or install the tool |
| `RAITON_NOT_DECLARED` | Dependency missing | Add `raiton` to the project |
| `RUNTIME_UNSUPPORTED` | Runtime too old | Upgrade Bun, Node or Deno |

## See also

- [CLI overview](/docs/cli)
- [Versioning policy](/docs/versioning)
- [Release notes](/docs/releases)
- [Diagnose a project](/docs/cli-inspect)
