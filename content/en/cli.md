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
| [`docs agents`](/docs/cli-mcp) | Generate `llms.txt`, `AGENTS.md`, … |
| [project commands](/docs/cli-commands) | Extend the CLI in `.raiton/cli` |

:::note
The `new`, `generate`, `inspect`, `why`, `doctor`, `openapi`, `client`,
`contract`, `mcp` and `docs agents` commands were generalized in **6.9**. The
`call`, `requests`, `explain`, `verify` and `mcp debug` commands arrive in
**6.11**. `events` and standalone MCP HTTP transports arrive in **6.13**. The
`orm:<orm>` generators and custom commands arrive in **6.14**. In earlier
versions, the CLI focuses on `dev`, `build`, `start` and `artifact`.
:::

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

### Non-interactive mode

`new` and the generators accept `--yes`, `--dry-run` and `--force`. In CI,
always use `--yes` and check the plan with `--dry-run`.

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
provide commands through `main.cli.ts`. See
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
- [Custom commands](/docs/cli-commands)
