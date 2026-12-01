---
title: "Interactive mode and animations"
description: "Guide Raiton commands with prompts: missing arguments, route, queue and server selection, confirmations, spinners and a progress bar."
section: cli
order: 50
since: "6.19"
---

Since 6.19, the CLI prompts for missing information instead of failing
immediately. Interactive mode only activates when `stdin` **and** `stdout` are
attached to a TTY: scripts, pipes and CI keep a deterministic behavior.

Prompts are loaded lazily. When `inquirer` is available, the CLI uses its
keyboard-driven lists; otherwise a `readline` fallback prints a numbered list
and accepts the typed value.

## Guided commands

| Command | What can be prompted |
|---|---|
| `raiton new` | Project name, template (`api`, `minimal`, `mcp-agent`), runtime, dependency installation confirmation |
| `raiton generate` | Artifact type or `orm:<orm>` generator, name or target directory |
| `raiton call` | Mounted route, missing method or path, path parameters, non-idempotent replay confirmation |
| `raiton why` | Route to explain, missing method or path |
| `raiton explain` | Recent captured request, or request id |
| `raiton queue <action>` | Declared queue, job id for `retry` and `remove` |
| `raiton mcp inspect` | MCP server (automatically selected when there is only one) |
| `raiton mcp test` | Server, tool, required JSON arguments, confirmation when the tool is destructive |
| `raiton mcp serve` | Server and transport (`stdio` or `http`) |
| `raiton mcp conformance` | MCP server |
| `raiton events inspect` | Event contract |
| `raiton events publish` | JSON payload validated against the contract |
| `raiton events check` | Manifest baseline |
| `raiton contract check` | Contract baseline |
| `raiton contract snapshot` | Output file |
| `raiton graphql check` | Manifest or SDL baseline |

The relevant commands keep their optional arguments:

```bash
bun raiton new                      # prompts for name, template and runtime
bun raiton generate                 # prompts for type and name
bun raiton why                      # offers mounted routes
bun raiton queue inspect            # offers declared queues
bun raiton mcp test                 # offers a server and a tool
```

## Confirmations

### Destructive actions

An explicit confirmation is requested before:

- `queue remove` and `queue drain`;
- `events dlq purge`;
- `mcp test` of a tool marked `destructiveHint`.

For `queue remove`, `queue drain` and `events dlq purge`, non-interactive mode
requires `--yes`; without it the command returns `CONFIRMATION_REQUIRED` with
exit code `1`. `mcp test` has no `--yes` option: in non-interactive mode, no
confirmation is requested and the call remains subject to the server exposure
policy.

```bash
bun raiton queue remove emails 42
# ? Remove job 42 from queue emails? (y/N)

bun raiton queue remove emails 42 --yes   # automation
```

### File overwrites

Before overwriting an existing file, the CLI asks for confirmation for:

- `inspect --out`;
- `openapi export --out`;
- `client --out`;
- `contract snapshot --out`;
- `graphql schema --out`;
- `events asyncapi --out`;
- generators (`new`, `generate`, `generate orm:<orm>`).

`--force` writes directly without a question. `--dry-run` prints the plan
without writing and without asking for an overwrite confirmation. In
non-interactive mode, a conflict without `--force` returns `FILE_CONFLICT` with
exit code `3`.

## Cancellation

Declining a confirmation cancels the operation:

- no file is written;
- the command exits with code `0`;
- the `CANCELLED` error code is used when structured output supports it.

Cancellation is therefore not a script failure. To tell a cancellation from a
business success, use `--json` when the command supports it.

## Animations

Long tasks display a spinner on `stderr`: project inspection, network calls,
generation, diagnostics, MCP verification, event publication, queue connection,
updates, etc.

`raiton verify` displays a route-by-route progress bar when several routes are
verified in a terminal. Updates are throttled to avoid flooding the terminal.

Animations:

- never write to `stdout`;
- are disabled with `--json`;
- are disabled when `stderr` is not a TTY;
- are disabled by `RAITON_NO_SPINNER=1`;
- are flattened when a spinner is already active to avoid conflicts.

## Automation

Prompts are disabled by:

| Mechanism | Effect |
|---|---|
| `--json` | Machine output, no prompts, no animations |
| `--yes` | Accepts confirmations, no prompts |
| `CI=true` | Forces non-interactive mode |
| `RAITON_NO_INTERACTIVE=1` | Disables every prompt |
| `RAITON_NO_TTY=1` | Forces the no-prompt mode |

Animations are disabled separately with `RAITON_NO_SPINNER=1`.

```bash
# CI: no prompt, no spinner
CI=true RAITON_NO_SPINNER=1 bun raiton verify --json

# Wrapper with a fake TTY: force non-interactive mode
RAITON_NO_TTY=1 bun raiton generate resource invoices --yes
```

### Non-interactive errors

| Situation | Error code | Exit |
|---|---|---|
| Missing positional argument | `MISSING_ARGUMENT` | `1` |
| Missing required option | `MISSING_OPTION` | `1` |
| Queue or DLQ destructive action without `--yes` | `CONFIRMATION_REQUIRED` | `1` |
| Overwrite without `--force` | `FILE_CONFLICT` | `3` |
| No available choice | `PROMPT_UNAVAILABLE` | `1` |

## Best practices

- Always provide arguments in scripts: interactive mode is a development aid,
  not an automation contract.
- Use `--dry-run` before a generator or an export that may overwrite files.
- In CI, combine `--json` with `--yes` for confirmed actions.
- Disable spinners if your logs do not support ANSI sequences.
- Do not depend on the exact prompt wording: it may change between minor
  versions.

## See also

- [CLI overview](/docs/cli)
- [Create a project](/docs/cli-new)
- [Generate code](/docs/cli-generate)
- [Inspect](/docs/cli-inspect)
- [Debug](/docs/cli-debug)
- [MCP](/docs/cli-mcp)
- [Custom commands](/docs/cli-commands)
