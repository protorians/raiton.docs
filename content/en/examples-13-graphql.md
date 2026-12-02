---
title: "13 · GraphQL"
description: "Isolated GraphQL API: TypeBox contracts, queries, mutations, argument validation, SDL and an HTTP endpoint."
section: exemples
order: 23
since: "6.19"
---

An isolated GraphQL API: TypeBox contracts, queries, mutations, argument
validation, SDL and an HTTP endpoint. The REST router is untouched.

:::note{title="Source example"}
[`13-graphql`](https://github.com/protorians/raiton-examples/tree/main/examples/13-graphql)
· port **5723** · prefix `/api`
:::

## Run

```bash
bun run dev:graphql
```

- Endpoint: `POST http://localhost:5723/api/graphql`
- GraphiQL: `GET http://localhost:5723/api/graphql` in development
- Introspection: automatic in development

## Schema

`source/library/library.contract.ts` defines titled TypeBox schemas `Book`,
`Author` and `CreateBookInput`. The title becomes the GraphQL type name; the
same schemas validate arguments and inputs.

| Operation | Type | Arguments | Result |
| --- | --- | --- | --- |
| `books(search?, limit = 10)` | query | search + limit | `[Book]!` |
| `book(id)` | query | UUID identifier | `Book` |
| `author(id)` | query | UUID identifier | `Author` |
| `createBook(input)` | mutation | `CreateBookInput!` | `Book` |

```bash
curl -s http://localhost:5723/api/graphql \
  -H 'content-type: application/json' \
  -d '{"query":"{ books(limit: 2) { id title year } }"}'

curl -s http://localhost:5723/api/graphql \
  -H 'content-type: application/json' \
  -d '{"query":"mutation { createBook(input: {title: \"New Book\", year: 2024, authorId: \"11111111-1111-4111-8111-111111111111\"}) { id title } }"}'
```

A mutation sent over `GET` is rejected with `405` and
`GRAPHQL_MUTATION_VIA_GET`.

## Resolver

```ts
@Resolver("Library")
export class LibraryResolver {
  constructor(@Inject(LibraryService) private readonly library: LibraryService) {}

  @Query("books", {
    result: t.array(bookSchema),
    description: "List books, with optional search and limit",
  })
  books(
    @Arg("search", t.optional(t.string()), { required: false }) search?: string,
    @Arg("limit", t.optional(t.integer({ minimum: 1, maximum: 50 })), {
      required: false,
      defaultValue: 10,
    }) limit?: number,
  ) {
    return this.library.list(search, limit)
  }

  @Mutation("createBook", { result: bookSchema })
  createBook(@Arg("input", createBookSchema) input: CreateBook) {
    return this.library.create(input)
  }
}
```

## Key points

- `@Resolver`, `@Query`, `@Mutation`, `@Arg` declaratively register the schema
  and handlers.
- Titled TypeBox contracts produce runtime validation, TypeScript types and SDL
  names.
- `@Arg` with `required: false` and `defaultValue` handles optional arguments.
- `LibraryService` is injected into the resolver.
- `graphql.enabled` activates an isolated plugin: POST/GET routes, GraphiQL and
  introspection driven by the environment.
- Limits (`depth`, `complexity`, `aliases`, `timeoutMs`) are declared in the
  configuration.

:::note{title="Beta note"}
In `raiton@6.19.0-beta.39`, `defineType()` registers the type and then
overwrites its SDL declaration with its bare name. The example therefore uses
titled TypeBox schemas referenced directly by the operations.
:::

## Configuration

```ts
graphql: {
  enabled: true,
  path: "/graphql",
  graphiql: "auto",
  introspection: "auto",
  limits: { depth: 10, complexity: 1_000, aliases: 50, timeoutMs: 5_000 },
  subscriptions: { enabled: false, transports: ["sse"] },
}
```

## CLI

```bash
bun raiton graphql schema
bun raiton graphql schema --json
bun raiton graphql operations --json
bun raiton graphql check --baseline .raiton/manifest.json --json
```

## Tests

```bash
bun run test
```

Tests use `createGraphQLHarness` (real parser, registry and executor, without
HTTP) and an in-memory `Application`: queries with variables, limit, mutation,
validation, SDL and rejection of a mutation over GET.

## See also

- [GraphQL API](/docs/graphql)
- [Schema-first contracts](/docs/contracts)
