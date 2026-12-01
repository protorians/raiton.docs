---
title: "Develop, build, start"
description: "Use dev, build and start, understand HMR, reloaded artifacts and production behavior."
section: cli
order: 43
since: "6.0"
---

The local cycle relies on three commands: `dev`, `build` and `start`. All three
accept `--json` to emit NDJSON lifecycle events on `stdout`.

## `dev`

```bash
bun raiton dev
```

- starts the server;
- enables HMR;
- watches the source folder recursively;
- reloads controllers, services, middlewares, hooks, sockets, MCP, jobs, plugins,
  resolvers, processors and CQRS handlers;
- displays the local and LAN URLs.

```text
[HMR] activated
[INFO] Local access: http://localhost:5711/api
[INFO] LAN access: http://192.168.1.42:5711/api
```

Reloaded artifacts are determined by their suffix. A file without a known
suffix is not hot-reloaded, unless it is declared in an
[artifact bridge](/docs/artifact-bridge): the bridge and its entries are then
watched (Bun and Deno) or restored on controlled restart (Node.js).

## `build`

```bash
bun raiton build
bun raiton build --develop   # includes debug stacks
bun raiton build --bootstrap # boot without compiling
```

`build` checks the types and then compiles the bootstrapper with esbuild to
`.raiton/server/main.mjs`. On Node.js, `start` uses this compiled file; on Bun
and Deno, the TypeScript bootstrapper keeps running directly.

When an [artifact bridge](/docs/artifact-bridge) is present, `build` also
compiles it to `.raiton/server/artifacts.bridge.mjs` on Node.js.

The build's typecheck **reports** errors without always blocking. For a strict
guarantee, run `tsc --noEmit` in your CI.

## `start`

```bash
bun raiton start
bun raiton start --worker   # event runtime without HTTP
bun raiton start --events   # alias for --worker
```

- no HMR;
- optimal performance;
- uses the previous build;
- compiles missing artifacts and starts the scheduler after listening;
- starts configured observability.

In worker mode, no HTTP server is opened: the event runtime reports ready,
drains in-flight handlers on `SIGINT`/`SIGTERM`, then shuts down. See
[Event runtime](/docs/events).

On Node.js:

```bash
node build/bin/index.mjs start
# or
node .raiton/server/main.mjs
```

## Lifecycle events

With `--json`, `dev`, `build` and `start` reserve `stdout` for NDJSON documents
and redirect logs to `stderr`:

```bash
bun raiton dev --json
bun raiton build --json
bun raiton start --json
```

| Event | Command | Content |
|---|---|---|
| `starting` | `build`, `start` | mode, bootstrap |
| `spawned` | `dev` | child process pid |
| `ready` | `dev`, `build --develop`, `start` | URL or worker mode |
| `built` | `build` | output and bootstrapper |
| `child-exit` | `dev` | exit code and signal |

Errors remain structured with a `code`, a `hint` and a `docsUrl`, and exit
codes are stable.

## npm scripts

```json
{
  "scripts": {
    "dev": "bun raiton dev",
    "build": "bun raiton build",
    "start": "bun raiton start",
    "test": "bun test"
  }
}
```

## Development mode vs production mode

| Aspect | `dev` | `start` |
|---|---|---|
| HMR | Yes | No |
| Error stacks | Yes | No |
| `/__dev` page | Yes | No |
| Output validation | Yes (`auto`) | No |
| Scheduler | Yes | Yes |
| Event runtime | Yes | Yes (or worker) |
| Observability | Depending on config | Depending on config |

## HMR in detail

The watcher observes `rootDir` and dispatches an `hmr:artifact` signal for each
modified file. The framework:

1. re-imports the module;
2. updates the constructor in the container;
3. recompiles the affected routes or jobs;
4. keeps the other instances.

Middlewares and hooks are replaced cleanly; modified controllers are recompiled
without restarting the process. `*.plugin.ts` files go through the `hmr:plugin`
channel: the container is updated then new plugins are mounted. Queue processors
restart their worker and CQRS handlers are re-registered atomically; a second
handler for the same contract is rejected.

## Troubleshooting

| Problem | Solution |
|---|---|
| HMR reloads nothing | Check the file suffix |
| Port already in use | Change `port` or kill the process |
| `start` fails after a change | Run `build` again |
| Incomplete Node build | Check `.raiton/server/main.mjs` |

## See also

- [CLI: inspect](/docs/cli-inspect)
- [Runtimes](/docs/runtimes)
- [Deployment](/docs/deployment)
