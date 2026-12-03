---
title: "CLI overview"
description: "Install and use the Raiton CLI: commands, output conventions, exit codes and project commands."
section: cli
order: 40
since: "6.0"
---

The Raiton CLI covers onboarding, code generation, development,
diagnostics, contracts and AI tooling.

```bash
bun raiton --help
bun raiton --version
```

## Commands

| Command | Role |
|---|---|
| [`new`](/docs/cli-new) | Create a project |
| [`generate`](/docs/cli-generate) | Generate an artifact |
| [`generate orm:<orm>`](/docs/orm) | Generate an ORM kit |
| [`dev`](/docs/cli-dev) | Develop with HMR |
| [`build`](/docs/cli-dev) | Compile the project |
| [`start`](/docs/cli-dev) | Start in production |
| [`routes`](/docs/cli-inspect) | List routes |
| [`inspect`](/docs/cli-inspect) | Emit the manifest |
| [`why`](/docs/cli-inspect) | Explain a route |
| [`doctor`](/docs/cli-inspect) | Diagnose the project |
| [`artifact`](/docs/cli-inspect) | List artifacts |
| [`module`](/docs/modules#cli) | List and inspect modules |
| [`agent`](/docs/agents#cli) | List and inspect AI agents |
| [`vault`](/docs/vault#cli) | Diagnose the vault and its keys |
| [`kit`](/docs/kits#cli) | List kits and generate a scaffold |
| [`hooks`](/docs/hooks#cli-and-diagnostics) | List and check hooks |
| [`call`](/docs/cli-debug) | Invoke a route with validation |
| [`requests`](/docs/cli-debug) | List journaled requests |
| [`explain`](/docs/cli-debug) | Explain a failure |
| [`verify`](/docs/cli-debug) | Verify contracts end to end |
| [`openapi export`](/docs/cli-openapi) | Export OpenAPI |
| [`client`](/docs/cli-openapi) | Generate a typed client |
| [`contract check/snapshot`](/docs/cli-openapi) | Check for breaks |
| [`mcp`](/docs/cli-mcp) | MCP tools |
| [`mcp debug`](/docs/cli-mcp) | Serve the debug MCP |
| [`events`](/docs/cli-events) | Inspect, publish and operate events |
| [`auth`](/docs/authentication#cli) | Inspect strategies and protected routes |
| [`graphql`](/docs/graphql#sdl-manifest-and-cli) | GraphQL SDL, operations and compatibility |
| [`queue`](/docs/queues#cli) | Inspect and operate Bull/BullMQ queues |
| [`cqrs`](/docs/cqrs#manifest-and-cli) | Inspect commands, queries and handlers |
| [`docs agents`](/docs/cli-mcp) | Generate `llms.txt`, `AGENTS.md`, … |
| [`update`](/docs/cli-update) | Check, install and audit an update |
| [project commands](/docs/cli-commands) | Extend the CLI in `.raiton/cli` |
| [interactive mode](/docs/cli-interactive) | Prompts, confirmations and animations |

:::note
The `new`, `generate`, `inspect`, `why`, `doctor`, `openapi`, `client`,
`contract`, `mcp` and `docs agents` commands were generalized in **6.9**. The
`call`, `requests`, `explain`, `verify` and `mcp debug` commands arrive in
**6.11**. `events` and standalone MCP HTTP transports arrive in **6.13**. The
`orm:<orm>` generators arrive in **6.14**, custom commands in **6.15**,
`auth`, `graphql`, `queue` and `cqrs` in **6.17**, `update` in **6.18**, then
the interactive mode and animations in **6.19**. The `module`, `agent`,
`vault`, `kit` and `hooks` commands arrive in **6.20**. In earlier versions,
the CLI focuses on `dev`, `build`, `start` and `artifact`.
:::

## Authentication, GraphQL, queues and CQRS

These four command families inspect and operate the opt-in surfaces. They accept
`--json`, return stable exit codes and never print secrets.

```bash
bun raiton auth strategies --json
bun raiton auth routes --json
bun raiton auth check --json

bun raiton graphql schema --out schema.graphql --json
bun raiton graphql operations --json
bun raiton graphql check --baseline .raiton/manifest.json --json

bun raiton queue list --json
bun raiton queue counts emails --json
bun raiton queue work --json

bun raiton cqrs list --json
bun raiton cqrs graph --json
bun raiton cqrs check --json
```

Destructive queue commands (`remove`, `drain`) ask for confirmation; in
non-interactive mode they require `--yes`. See
[Authentication](/docs/authentication), [GraphQL](/docs/graphql),
[Job queues](/docs/queues) and [CQRS](/docs/cqrs).

## Updating Raiton

Since 6.18, the CLI updates itself from GitHub releases:

```bash
bun raiton update check --json   # release available on the current channel
bun raiton update --dry-run      # install plan and command
bun raiton update                # install, then audit compatibility
bun raiton update audit --json   # audit only
```

See [`raiton update`](/docs/cli-update) for channels, audit, cache and
environment variables.

## Conventions

### JSON output

Every machine command accepts `--json` and writes **a single JSON document** to
`stdout`. Logs and warnings go to `stderr`, which lets you parse
the output without filtering.

Long-running commands (`dev`, `build`, `start`) also reserve `stdout` for
**NDJSON** lifecycle events: `starting`, `spawned`, `ready`, `built` and
`child-exit`.

```bash
bun raiton inspect --json | jq '.routes | length'
bun raiton routes --json > routes.json
bun raiton start --json # one JSON line per event
```

### Exit codes

| Code | Meaning |
|---|---|
| `0` | Success |
| `1` | Usage error |
| `2` | Missing prerequisite |
| `3` | File conflict |
| `4` | Diagnostic failure |

### Errors

JSON errors expose:

```json
{
  "code": "MISSING_RUNTIME",
  "message": "Bun is required for this command",
  "hint": "Install Bun or use the Node CLI",
  "docsUrl": "https://…",
  "location": { "file": "…", "line": 0 }
}
```

### Interactive mode and automation

In a terminal, the CLI prompts for missing arguments and asks for confirmation
before destructive actions and overwrites. Interactive mode requires `stdin`
and `stdout` attached to a TTY.

Prompts are disabled with `--json`, `--yes`, `CI=true`,
`RAITON_NO_INTERACTIVE=1` or `RAITON_NO_TTY=1`. Spinners are disabled with
`RAITON_NO_SPINNER=1`. In CI, use `--json` or `--yes` and check the plan with
`--dry-run`.

See [Interactive mode and animations](/docs/cli-interactive) for the list of
guided commands, confirmations and error codes.

## Runtimes

```bash
# Bun
bun raiton dev
bun raiton build
bun raiton start

# Node.js (CLI précompilée)
node build/bin/index.mjs dev
node build/bin/index.mjs start

# Deno
deno task dev
deno task start
```

## Project commands

Extend the CLI with versioned commands in
`.raiton/cli/commands/*.command.ts`:

```ts
// .raiton/cli/commands/seed.command.ts
import { RaitonCommand } from "raiton/core"

export default class SeedCommand extends RaitonCommand {
  public readonly name = "seed"
  public readonly description = "Seed the database"

  public register(): void {
    this.cli.command(this.name).action(() => this.run())
  }

  private async run(): Promise<void> {
    console.log("Seeding…")
  }
}
```

`raiton generate command seed` produces this skeleton. npm packages can also
provide commands through `main.console.ts`. See
[Custom commands](/docs/cli-commands).

## Debugging the CLI

```bash
bun raiton doctor --json
bun raiton inspect --check
DEBUG=raiton:* bun raiton dev
```

## See also

- [Create a project](/docs/cli-new)
- [Generate code](/docs/cli-generate)
- [Inspect](/docs/cli-inspect)
- [Debug a request](/docs/cli-debug)
- [Command events](/docs/cli-events)
- [Authentication](/docs/authentication)
- [GraphQL](/docs/graphql)
- [Job queues](/docs/queues)
- [CQRS](/docs/cqrs)
- [Update Raiton](/docs/cli-update)
- [Custom commands](/docs/cli-commands)
- [Interactive mode and animations](/docs/cli-interactive)
