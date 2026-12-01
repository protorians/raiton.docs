---
title: "GraphQL API"
description: "Expose a GraphQL API with TypeBox schemas, decorated resolvers, security limits, stable errors and SSE subscriptions."
section: fonctionnalites
order: 41
since: "6.17"
---

GraphQL is an isolated, **opt-in** plugin. Disabled, it mounts no route and
loads neither schema nor introspection. Enabled, it adds a GraphQL endpoint next
to the REST router without modifying existing contracts, routes or manifest.

## Configuration

```ts
// raiton.config.ts
export default {
  rootDir: "./source",
  graphql: {
    enabled: true,
    path: "/graphql",
    graphiql: "auto",      // development only
    introspection: "auto", // disabled in production by default
    maxBodyBytes: 1_048_576,
    timeoutMs: 5_000,
    limits: {
      depth: 10,
      complexity: 1_000,
      aliases: 50,
      documentBytes: 65_536,
      variableBytes: 65_536,
      timeoutMs: 5_000,
      rateLimitPerMinute: 0,
    },
    subscriptions: {
      enabled: false,
      transports: ["sse"],
      maxConnections: 100,
      heartbeatMs: 0,
    },
    context: {
      users: "UsersService", // resolved from the DI container
    },
  },
}
```

| Option | Default | Role |
|---|---|---|
| `graphql.enabled` | `false` | Mounts the endpoint and loads resolvers |
| `graphql.path` | `/graphql` | HTTP path (must start with `/`) |
| `graphql.graphiql` | `auto` | GraphiQL UI in development |
| `graphql.introspection` | `auto` | Introspection in development |
| `graphql.maxBodyBytes` | `1048576` | Maximum request body size |
| `graphql.limits.depth` | `10` | Maximum selection depth |
| `graphql.limits.complexity` | `1000` | Maximum field count |
| `graphql.limits.aliases` | `50` | Maximum alias count |
| `graphql.limits.documentBytes` | `65536` | Maximum document size |
| `graphql.limits.variableBytes` | `65536` | Maximum variables size |
| `graphql.limits.rateLimitPerMinute` | `0` | Limit per identity (`0` disables) |
| `graphql.subscriptions.enabled` | `false` | Enables subscriptions |
| `graphql.subscriptions.transports` | `["sse"]` | Advertised transports (`sse`, `websocket` when available) |

`auto` enables the feature in development (`develop`, HMR or
`NODE_ENV=development`) and disables it in production.

## Declare types

Schemas come from TypeBox. `defineType()` registers a named type and exposes it
in the SDL:

```ts
import { t } from "raiton/contracts"
import { defineType } from "raiton/graphql"

export const User = defineType("User", t.object({
  id: t.string(),
  email: t.string().email(),
  name: t.string(),
}))

export const CreateUserInput = defineType("CreateUserInput", t.object({
  email: t.string().email(),
  name: t.string().min(2),
}), "input")
```

## Declare a resolver

```ts
import { t } from "raiton/contracts"
import {
  Arg,
  GqlContext,
  GqlCurrentUser,
  Mutation,
  Query,
  Resolver,
} from "raiton/graphql"

@Resolver("User")
export class UsersResolver {
  constructor(private readonly users: UsersService) {}

  @Query("user", { result: User })
  @Arg("id", t.string())
  async user(@Arg("id") id: string) {
    return this.users.findById(id)
  }

  @Mutation("createUser", { result: User, roles: ["admin"] })
  @Arg("input", CreateUserInput)
  async create(@Arg("input") input: { email: string; name: string }, @GqlContext() ctx) {
    return this.users.create(input)
  }
}
```

| Decorator | Target | Role |
|---|---|---|
| `@Resolver(typeName?)` | Class | Declares an injectable singleton resolver |
| `@Query(name, options?)` | Method | Read operation |
| `@Mutation(name, options?)` | Method | Write operation |
| `@Subscription(name, options?)` | Method | `AsyncIterable` stream |
| `@Arg(name, schema, options?)` | Parameter or method | Declares and binds an argument |
| `@GqlContext()` | Parameter | Injects the GraphQL context |
| `@GqlCurrentUser()` | Parameter | Injects the authenticated principal |
| `defineType(name, schema, kind?)` | Function | Registers a named type |

`@Query` / `@Mutation` / `@Subscription` options accept `description`,
`result`, `args`, `roles` and `scopes`.

The `*.resolver.ts` file is discovered by the scan. Resolvers are DI
singletons: they receive services through their constructor.

## HTTP execution

The endpoint accepts `GET`, `POST` and `OPTIONS`:

- `POST` with a JSON body `{ query, operationName?, variables? }`;
- `GET` with `?query=…&operationName=…&variables=…`;
- `GET` without a query serves GraphiQL when `graphiql` is enabled;
- a mutation sent over `GET` is rejected with `GRAPHQL_MUTATION_VIA_GET` (405).

```bash
curl -X POST http://localhost:5711/graphql \
  -H 'content-type: application/json' \
  -d '{"query":"{ user(id: \"u1\") { id email } }"}'
```

The result follows the standard GraphQL shape: `data`, `errors`, `extensions`.
Each error carries `extensions.code`, `statusCode` and optionally `details` and
`path`.

## Authentication

[Authentication](/docs/authentication) guards apply to resolvers and
operations:

```ts
@Resolver("User")
@Authenticate("jwt")
export class UsersResolver {
  @Mutation("deleteUser")
  @Roles("admin")
  remove(@Arg("id") id: string) {}
}
```

`UNAUTHENTICATED` and `FORBIDDEN` are mapped to `extensions.code`. The principal
is available through `@GqlCurrentUser()` and `ctx.principal`.

## Limits and security

Limits are checked **before** resolvers run:

- selection depth;
- complexity (field count);
- alias count;
- document and variables size;
- operation timeout;
- rate limit per identity.

A violation produces `GRAPHQL_LIMIT_EXCEEDED` or `GRAPHQL_RATE_LIMITED` without
executing a resolver. Mutations are only accepted over `POST`.

## Subscriptions

```ts
@Resolver("Event")
export class EventsResolver {
  @Subscription("events", { result: EventType })
  events(): AsyncIterable<EventType> {
    return this.bus.stream()
  }
}
```

A `@Subscription` resolver must return an `AsyncIterable`. The SSE transport is
exposed when the request sends `Accept: text/event-stream`. A WebSocket
transport is advertised only when it is actually available on the runtime;
`GRAPHQL_CAPABILITIES` publishes that matrix in the manifest.

## SDL, manifest and CLI

The GraphQL registry produces the SDL, a stable hash, the type list and the
operations. The manifest exposes the `graphql` section: `sdl`, `hash`,
`operations`, `resolvers`, `subscriptions`, `capabilities` and `enabled`.

```bash
bun raiton graphql schema --json
bun raiton graphql schema --out schema.graphql --json
bun raiton graphql operations --json
bun raiton graphql check --baseline .raiton/manifest.json --json
bun raiton graphql check   # prompts for the baseline in a terminal
```

Since 6.19, `graphql check` without `--baseline` prompts for the reference file,
and `graphql schema --out` confirms before overwriting an existing SDL.
`graphql schema --force` writes directly without confirmation.
`graphql check` compares the current hash with a baseline manifest or SDL and
returns exit code `4` when the schema changed. HMR rebuilds the schema then
swaps it atomically.

## Testing

```ts
import { describe, expect, it } from "bun:test"
import { createGraphQLHarness } from "raiton/graphql"

describe("GraphQL", () => {
  it("resolves a query", async () => {
    const harness = createGraphQLHarness({ resolvers: [UsersResolver] })

    const result = await harness.execute(`{ user(id: "u1") { id } }`)
    expect(result.errors).toBeUndefined()

    harness.reset()
  })
})
```

The harness exercises the parser, registry and executor in memory, without an
HTTP server or an external GraphQL client.

## Error codes

| Code | Status |
|---|---|
| `GRAPHQL_PARSE_ERROR` | 400 |
| `GRAPHQL_VALIDATION_ERROR` | 400 |
| `GRAPHQL_OPERATION_NOT_FOUND` | 400 |
| `GRAPHQL_MUTATION_VIA_GET` | 405 |
| `GRAPHQL_LIMIT_EXCEEDED` | 400 |
| `GRAPHQL_TIMEOUT` | 504 |
| `GRAPHQL_RATE_LIMITED` | 429 |
| `GRAPHQL_INTROSPECTION_DISABLED` | 400 |

See [Error codes](/docs/errors).

## See also

- [Contracts](/docs/contracts)
- [Authentication](/docs/authentication)
- [Manifest](/docs/manifest)
- [GraphQL CLI](/docs/cli)
- [Error codes](/docs/errors)
