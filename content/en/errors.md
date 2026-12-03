---
title: "Error codes"
description: "Stable catalog of error codes, payload format, production behavior and client-side handling."
section: reference
order: 58
since: "6.9"
---

Raiton exposes a **stable** error catalog. A published code no longer changes;
new codes are additive.

## Format

```json
{
  "error": true,
  "schemaVersion": "1.0.0",
  "code": "VALIDATION_ERROR",
  "statusCode": 400,
  "message": "Invalid request",
  "hint": "Fix the listed fields and retry; the handler was not executed.",
  "details": [],
  "requestId": "req_…",
  "docsUrl": "https://…"
}
```

| Field | Present | Role |
|---|---|---|
| `error` | Always | `true` for an error |
| `schemaVersion` | Always | Payload version |
| `code` | Always | Stable code |
| `statusCode` | Always | HTTP status |
| `message` | Always | Readable message |
| `hint` | Always | Suggested corrective action |
| `details` | Depends on the code | Validation details |
| `requestId` | If correlation | Request identifier |
| `docsUrl` | Always | Documentation for the code |
| `location` | Development | Source location |
| `stack` | Development | Redacted stack trace |

In production, no stack trace or internal location is returned.

## Catalog

| Code | Status | Message |
|---|---|---|
| `BAD_REQUEST` | 400 | Bad request |
| `VALIDATION_ERROR` | 400 | Invalid request |
| `UNAUTHORIZED` | 401 | Unauthorized |
| `FORBIDDEN` | 403 | Forbidden |
| `NOT_FOUND` | 404 | Not found |
| `METHOD_NOT_ALLOWED` | 405 | Method not allowed |
| `CONFLICT` | 409 | Conflict |
| `RATE_LIMITED` | 429 | Too many requests |
| `INTERNAL_SERVER_ERROR` | 500 | Internal server error |
| `OUTPUT_VALIDATION_ERROR` | 500 | Response does not match its contract |
| `SERVICE_UNAVAILABLE` | 503 | Service unavailable |
| `CONFIGURATION_ERROR` | 500 | Invalid application configuration |
| `UNAUTHENTICATED` | 401 | Authentication required |
| `SESSION_EXPIRED` | 401 | Session expired |
| `AUTH_STORE_UNAVAILABLE` | 401 | Authentication store unavailable |
| `OAUTH_STATE_INVALID` | 401 | Invalid OAuth state |
| `STRATEGY_INVALID` | 500 | Invalid authentication strategy |
| `GRAPHQL_PARSE_ERROR` | 400 | Invalid GraphQL document |
| `GRAPHQL_VALIDATION_ERROR` | 400 | Invalid GraphQL operation |
| `GRAPHQL_OPERATION_NOT_FOUND` | 400 | GraphQL operation not found |
| `GRAPHQL_MUTATION_VIA_GET` | 405 | Mutation over GET |
| `GRAPHQL_LIMIT_EXCEEDED` | 400 | GraphQL limit exceeded |
| `GRAPHQL_TIMEOUT` | 504 | GraphQL operation timed out |
| `GRAPHQL_RATE_LIMITED` | 429 | Too many GraphQL operations |
| `GRAPHQL_INTROSPECTION_DISABLED` | 400 | GraphQL introspection disabled |
| `QUEUE_UNAVAILABLE` | 503 | Job queue unavailable |
| `JOB_PAYLOAD_INVALID` | 400 | Invalid job payload |
| `PROCESSOR_CONFLICT` | 500 | Duplicate queue processor |
| `JOB_NOT_FOUND` | 404 | Job not found |
| `COMMAND_HANDLER_NOT_FOUND` | 500 | Command handler not found |
| `DUPLICATE_COMMAND_HANDLER` | 500 | Duplicate command handler |
| `COMMAND_VALIDATION_ERROR` | 400 | Invalid command payload |
| `QUERY_HANDLER_NOT_FOUND` | 500 | Query handler not found |
| `DUPLICATE_QUERY_HANDLER` | 500 | Duplicate query handler |
| `QUERY_VALIDATION_ERROR` | 400 | Invalid query payload |
| `CQRS_DEPTH_EXCEEDED` | 500 | CQRS dispatch depth exceeded |
| `CQRS_TIMEOUT` | 504 | CQRS operation timed out |
| `CQRS_DISPATCH_FORBIDDEN` | 500 | Command dispatch forbidden from query |
| `CQRS_IDEMPOTENCY_CONFLICT` | 409 | Operation already processed |

## Validation errors

```json
{
  "error": true,
  "code": "VALIDATION_ERROR",
  "message": "Invalid request",
  "statusCode": 400,
  "details": [
    {
      "path": "email",
      "code": "invalid_format",
      "message": "Expected string to match 'email' format"
    }
  ]
}
```

- `path` is relative to the body, or prefixed (`query.page`, `params.id`).
- `code` describes the type of failure.
- The handler is never executed.

## Enriched errors

In development, each error additionally contains the `hint`, a `location` (file
and line) and the stack trace. Contract details carry the expected and received
values:

```json
{
  "error": true,
  "code": "VALIDATION_ERROR",
  "statusCode": 400,
  "message": "Invalid request",
  "hint": "Fix the listed fields and retry; the handler was not executed.",
  "requestId": "req_9f2c…",
  "details": [
    {
      "path": "email",
      "code": "invalid_format",
      "expected": "email",
      "received": "not-an-email",
      "location": "source/dtos/create-user.dto.ts:12"
    }
  ]
}
```

`raiton explain <requestId>` rebuilds the full timeline from this information.
See [Runtime debug](/docs/debug).

## Output errors

`OUTPUT_VALIDATION_ERROR` only appears in development (`validation.responses`
set to `auto` or `true`). It indicates a response that does not match `@Output`.

## Authentication errors

`UNAUTHENTICATED`, `SESSION_EXPIRED`, `AUTH_STORE_UNAVAILABLE` and
`OAUTH_STATE_INVALID` never reveal whether a principal exists.
`STRATEGY_INVALID` is a configuration error: run `raiton auth check` to get the
faulty strategy and field. See [Authentication](/docs/authentication).

## GraphQL, queue and CQRS errors

`GRAPHQL_*` codes are returned in `errors[].extensions.code` with a `path` when
the error is partial. `QUEUE_*` and `JOB_*` codes come from workers and queue
commands. `COMMAND_*`, `QUERY_*` and `CQRS_*` codes come from the buses and
pipeline. See [GraphQL](/docs/graphql), [Job queues](/docs/queues) and
[CQRS](/docs/cqrs).

## Ecosystem errors (6.20)

Modules, agents, AI providers, vault and kits raise their own errors. They do
not go through the HTTP payload: catch them in the code that calls the relevant
API.

| Code | Source | Cause |
|---|---|---|
| `MODULE_INVALID` | Modules | Invalid definition or capability |
| `MODULE_DUPLICATE` | Modules | Module already registered |
| `MODULE_NOT_FOUND` | Modules | Unknown module |
| `MODULE_DEPENDENCY_MISSING` | Modules | Missing dependency or cycle |
| `MODULE_CAPABILITY_MISSING` | Modules | Unknown, undeclared or disabled capability |
| `MODULE_INSTALL_FAILED` | Modules | Adapter or `setup()` failure |
| `MODULE_NOT_INSTALLED` | Modules | Stopping a module that is not installed |
| `AGENT_NOT_FOUND` | Agents | Agent absent from the store |
| `AGENT_PROVIDER_MISSING` | Agents | No provider resolved |
| `AGENT_TOOL_NOT_FOUND` | Agents | Tool not found |
| `AGENT_MAX_STEPS` | Agents | No final answer after `maxSteps` |
| `AGENT_GUARDRAIL_BLOCKED` | Agents | Guardrail rejected the run or tool |
| `AGENT_RUN_FAILED` | Agents | Invalid definition |
| `AI_PROVIDER_NOT_FOUND` | AI | Requested provider not found |
| `AI_PROVIDER_INVALID` | AI | Provider without a name or `chat()` |
| `AI_REQUEST_FAILED` | AI | Provider call failure |
| `VAULT_KEY_NOT_FOUND` | Vault | Key or version not found |
| `VAULT_KEY_REVOKED` | Vault | Revoked key or destroyed key material |
| `VAULT_DECRYPT_FAILED` | Vault | Invalid tag, AAD or key |
| `VAULT_INVALID_ENVELOPE` | Vault | Missing or incompatible envelope |
| `VAULT_DISABLED` | Vault | Vault used while disabled |
| `KIT_INVALID` | Kits | Invalid definition or capability |
| `KIT_DUPLICATE` | Kits | Kit already registered |
| `KIT_NOT_FOUND` | Kits | Unknown kit |
| `KIT_INSTALL_FAILED` | Kits | `setup(context)` failure |
| `HOOK_TARGET_NOT_HOOKABLE` | Hooks | Target without `@Hookable` |
| `HOOK_TARGET_NOT_MOUNTED` | Hooks | Target not mounted by the scan or bridge |
| `HOOK_METHOD_UNKNOWN` | Hooks | Unknown target method |
| `HOOK_METHOD_UNSUPPORTED` | Hooks | Method kind cannot be hooked |
| `HOOK_HOOKABLE_METHOD_INVALID` | Hooks | Invalid method in `include` / `exclude` |
| `HOOK_DUPLICATE` | Hooks | Hook declared twice |
| `HOOK_PRIORITY_INVALID` | Hooks | Priority is not finite |
| `HOOK_AROUND_INVALID` | Hooks | `next` missing or called more than once |

These errors are raised by the `ModuleError`, `AgentError`, `AiError`,
`VaultError` and `KitError` classes exported by `raiton/framework`. Each exposes
`code`, a message and structured `details`.

See [Hooks](/docs/hooks#cli-and-diagnostics) for detailed diagnostics.

## MCP errors

The MCP transport uses JSON-RPC:

| Code | Meaning |
|---|---|
| `-32700` | Parse error |
| `-32600` | Invalid request |
| `-32601` | Method not found |
| `-32602` | Invalid params |
| `-32603` | Internal error |
| `-32002` | Server not initialized |

## Handle on the client side

```ts
if (!response.ok) {
  const body = await response.json()
  switch (body.code) {
    case "VALIDATION_ERROR":
      showFieldErrors(body.details)
      break
    case "RATE_LIMITED":
      retryAfter(response.headers.get("retry-after"))
      break
    default:
      report(body.requestId)
  }
}
```

The generated client exposes `statusCode`, `code`, `hint`, `details`, `docsUrl`
and `requestId` on `RaitonClientError`.

## Logs

- 5xx errors are logged with the stack trace on the server side.
- 4xx errors are not incidents.
- `requestId` lets you correlate a user complaint with the logs.
- Never log the full body of a request containing secrets.

## See also

- [Responses and errors](/docs/responses)
- [Validation](/docs/validation)
- [Observability](/docs/observability)
- [Runtime debug](/docs/debug)
