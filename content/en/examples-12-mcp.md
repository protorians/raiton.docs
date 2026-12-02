---
title: "12 · MCP"
description: "Model Context Protocol server over Streamable HTTP: tools, prompts, resources, scopes, destructive hiding and audit."
section: exemples
order: 22
since: "6.19"
---

A **Model Context Protocol** server over Streamable HTTP: tools, prompts,
resources, scopes, destructive tool hiding and audit.

:::note{title="Source example"}
[`12-mcp`](https://github.com/protorians/raiton-examples/tree/main/examples/12-mcp)
· port **5722** · prefix `/api`
:::

## Run

```bash
bun run dev:mcp
```

MCP endpoint: `POST http://localhost:5722/api/mcp` (and `GET` for the session
handshake). `source/mcp/catalog.mcp.ts` is a `*.mcp.ts` artifact: the scanner
registers it and adds the POST/GET routes automatically.

## Exposed elements

| Type | Name | Detail |
| --- | --- | --- |
| Tool | `search_products` | Search by name/id, `readOnlyHint` annotations |
| Tool | `get_product` | Product detail |
| Tool | `add_stock` | `catalog:write` scope, `idempotentHint` |
| Tool | `delete_product` | **Destructive**, hidden by default |
| Prompt | `product-brief` | Product brief for an agent |
| Resource | `catalog://summary` | Products, units and stock value |
| Template | `product://{id}` | Read a product by identifier |

## MCP server

```ts
@McpServer({
  name: "catalog",
  version: "1.0.0",
  path: "/mcp",
  description: "Demo product catalog",
})
export class CatalogMcpServer {
  constructor(@Inject(CatalogService) private readonly catalog: CatalogService) {}

  @McpTool({
    name: "search_products",
    description: "Search products by name or identifier",
    annotations: { readOnlyHint: true },
  })
  searchProducts(
    @McpArg({ name: "query", metatype: String, required: true }) query: string,
    @McpArg({ name: "limit", metatype: Number }) limit?: number,
  ) {
    const items = this.catalog.search(query, limit ?? 5)
    return { items, count: items.length }
  }

  @McpTool({ name: "add_stock", scopes: ["catalog:write"] })
  addStock(
    @McpArg({ name: "id", metatype: String, required: true }) id: string,
    @McpArg({ name: "amount", metatype: Number, required: true }) amount: number,
  ) {
    return this.catalog.addStock(id, amount)
  }
}
```

## Protocol

The endpoint speaks JSON-RPC 2.0:

```bash
# Initialization
curl -s http://localhost:5722/api/mcp \
  -H 'content-type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2024-11-05"}}'

# Tool list
curl -s http://localhost:5722/api/mcp \
  -H 'content-type: application/json' \
  -d '{"jsonrpc":"2.0","id":2,"method":"tools/list"}'

# Scoped tool call
curl -s http://localhost:5722/api/mcp \
  -H 'content-type: application/json' \
  -H 'x-mcp-scopes: catalog:write' \
  -H 'x-mcp-actor: demo-agent' \
  -d '{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"add_stock","arguments":{"id":"p-keyboard","amount":3}}}'
```

A successful call returns `content` (JSON text) and `structuredContent` (an
object an agent can use). A business or validation error returns
`isError: true` with a stable code (`MCP_INVALID_ARGUMENTS`, `MCP_FORBIDDEN`,
`MCP_RATE_LIMITED`, `MCP_OUTPUT_VALIDATION_ERROR`).

## Key points

- `@McpServer`, `@McpTool`, `@McpPrompt`, `@McpResource`,
  `@McpResourceTemplate` and `@McpArg` declare the server and its elements.
- **Destructive default-deny**: `delete_product` carries
  `annotations.destructiveHint: true`. It does not appear in `tools/list` and
  `tools/call` returns `Tool not found` until `mcp.exposeDestructive` is
  enabled.
- **Scopes**: `add_stock` requires `catalog:write`, read from `x-mcp-scopes`
  (HTTP) or the stdio context. Without the scope, the call returns
  `MCP_FORBIDDEN`.
- **Validation**: `@McpArg` builds the JSON argument schema; required arguments
  are rejected before execution.
- **Rate limit**: `mcp.rateLimitPerMinute` bounds calls per tool.
- **Audit**: every call writes an `[mcp:audit]` entry to stderr without exposing
  secrets.

## CLI

```bash
bun raiton mcp list
bun raiton mcp inspect catalog
bun raiton mcp test catalog.search_products --args '{"query":"keyboard"}'
bun raiton mcp serve catalog --stdio
bun raiton mcp serve catalog --http --port 5722 --token demo
bun raiton mcp conformance catalog --json
```

## Tests

```bash
bun run test
```

Tests mount `mcpPlugin({path: "/mcp", enableGet: true})` on an in-memory
`Application` and cover initialization, `tools/list` with destructive hiding,
calls, scopes, prompts, resources, templates and the `GET` handshake.

## See also

- [MCP (Model Context Protocol)](/docs/mcp)
- [Build an MCP server](/docs/mcp-guide)
- [MCP and agent documentation](/docs/cli-mcp)
