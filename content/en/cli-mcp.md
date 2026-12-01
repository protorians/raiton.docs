---
title: "MCP and documentation for agents"
description: "List, inspect, test and serve MCP servers, and generate llms.txt, AGENTS.md and machine references."
section: cli
order: 46
since: "6.9"
---

The CLI exposes MCP servers for development and local agents.

Since 6.19, `inspect`, `test`, `serve` and `conformance` accept an optional
server: in a terminal, the CLI offers declared servers and automatically selects
the only available one. `mcp test` also offers the tool, required JSON arguments
and confirms destructive tools.

## `mcp list`

```bash
bun raiton mcp list
bun raiton mcp list --json
```

Lists the servers, their tools, prompts and resources.

## `mcp inspect`

```bash
bun raiton mcp inspect math
bun raiton mcp inspect math --json
bun raiton mcp inspect           # guided server selection
```

Displays the input/output schemas, the safety annotations, the scopes and the
exposure state (a destructive tool is hidden by default).

## `mcp test`

```bash
bun raiton mcp test math.add --args '{"a":2,"b":3}'
bun raiton mcp test add --args '{"a":2,"b":3}' --scopes payments:write
bun raiton mcp test             # guided server and tool selection
```

| Option | Role |
|---|---|
| `--args <json>` | Tool arguments |
| `--scopes <scopes>` | Comma-separated scopes |
| `--json` | Machine output |

The target accepts `<server>.<tool>` or `<tool>` when the name is unique.
Without `--args`, if the tool has required arguments, the CLI asks for a valid
JSON object. A tool marked destructive (`destructiveHint`) asks for confirmation
before the call; in non-interactive mode, no question is asked and the call is
subject to the server exposure policy.

## `mcp serve`

```bash
bun raiton mcp serve math --stdio
bun raiton mcp serve math --http --port 5711
bun raiton mcp serve math --http --port 5711 --token "$MCP_TOKEN"
```

Starts a standalone MCP server for clients that launch it as a subprocess or on
a dedicated port:

- `--stdio` — stdio transport (Claude Desktop, IDE, local agents);
- `--http` — standalone **Streamable HTTP** transport, with `--port` and an
  optional `--token`;
- without an option, the **stdio** transport is used.

In a terminal, `mcp serve` without `--stdio` or `--http` asks for the transport.
The server name is optional and offered when there is more than one. `--json`
is rejected for this long-running command: it cannot emit a single document.

The HTTP transport also remains available on the declared path (`/mcp`) inside
the application. Since **6.13**, `mcp serve` serves both transports without a
separate server.

### HTTP protocol

- `POST` accepts JSON-RPC 2.0, alone or batched;
- the response carries `mcp-session-id`;
- a notification alone returns `202 Accepted` with no body;
- an unknown protocol version returns `406`;
- `GET` opens the SSE stream for server notifications (basic support).

## `mcp conformance`

```bash
bun raiton mcp conformance
bun raiton mcp conformance math --json
bun raiton mcp conformance       # guided server selection
```

Runs the same suite over HTTP and stdio:

- `initialize`, `ping`;
- `tools/list`, `tools/call`;
- `prompts/list`, `prompts/get`;
- `resources/list`, `resources/read`;
- JSON-RPC errors and unknown tool.

Use it in CI to catch a protocol regression.

## `mcp debug`

```bash
bun raiton mcp debug --stdio
bun raiton mcp debug --http --port 5711 --token "$RAITON_DEBUG_TOKEN"
```

Serves the debug MCP server, which exposes routes, invocation, the journal,
request explanation, the manifest and diagnostics. Destructive tools such as
`requests.replay` are hidden by default, and calls are subject to the
`debug:read`, `debug:call`, `debug:replay` and `debug:admin` scopes.

See [Runtime debug](/docs/debug#debug-mcp-server).

## `docs agents`

```bash
bun raiton docs agents
bun raiton docs agents --out docs
bun raiton docs agents --check
```

Generates:

- `llms.txt` — short index for agents;
- `llms-full.txt` — complete documentation;
- `AGENTS.md` — instructions for agents;
- `CLAUDE.md` — Claude variant;
- the JSON schemas and the CLI references.

`--check` fails if the generated documentation is stale.

## Configuration

```ts
export default {
  mcp: {
    exposeDestructive: false,
    rateLimitPerMinute: 60,
  },
}
```

## In CI

```bash
bun raiton mcp conformance --json
bun raiton docs agents --check
```

## See also

- [MCP](/docs/mcp)
- [MCP guide](/docs/mcp-guide)
- [Manifest](/docs/manifest)
- [Runtime debug](/docs/debug)
