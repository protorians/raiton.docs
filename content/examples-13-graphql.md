---
title: "13 · GraphQL"
description: "API GraphQL isolée : contrats TypeBox, queries, mutations, validation des arguments, SDL et endpoint HTTP."
section: exemples
order: 23
since: "6.19"
---

API GraphQL isolée : contrats TypeBox, queries, mutations, validation des
arguments, SDL et endpoint HTTP. Le routeur REST n'est pas modifié.

:::note{title="Exemple source"}
[`13-graphql`](https://github.com/protorians/raiton-examples/tree/main/examples/13-graphql)
· port **5723** · préfixe `/api`
:::

## Lancer

```bash
bun run dev:graphql
```

- Endpoint : `POST http://localhost:5723/api/graphql`
- GraphiQL : `GET http://localhost:5723/api/graphql` en développement
- Introspection : auto en développement

## Schéma

`source/library/library.contract.ts` définit les schémas TypeBox titrés `Book`,
`Author` et `CreateBookInput`. Le titre devient le nom du type GraphQL ; les
mêmes schémas valident les arguments et les entrées.

| Opération | Type | Arguments | Résultat |
| --- | --- | --- | --- |
| `books(search?, limit = 10)` | query | recherche + limite | `[Book]!` |
| `book(id)` | query | identifiant UUID | `Book` |
| `author(id)` | query | identifiant UUID | `Author` |
| `createBook(input)` | mutation | `CreateBookInput!` | `Book` |

```bash
curl -s http://localhost:5723/api/graphql \
  -H 'content-type: application/json' \
  -d '{"query":"{ books(limit: 2) { id title year } }"}'

curl -s http://localhost:5723/api/graphql \
  -H 'content-type: application/json' \
  -d '{"query":"mutation { createBook(input: {title: \"New Book\", year: 2024, authorId: \"11111111-1111-4111-8111-111111111111\"}) { id title } }"}'
```

Une mutation envoyée en `GET` est refusée avec `405` et
`GRAPHQL_MUTATION_VIA_GET`.

## Resolver

```ts
@Resolver("Library")
export class LibraryResolver {
  constructor(@Inject(LibraryService) private readonly library: LibraryService) {}

  @Query("books", {
    result: t.array(bookSchema),
    description: "Liste les livres, avec recherche et limite optionnelles",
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

## Points clés

- `@Resolver`, `@Query`, `@Mutation`, `@Arg` enregistrent déclarativement le
  schéma et les handlers.
- Les contrats TypeBox titrés produisent la validation runtime, les types
  TypeScript et les noms SDL.
- `@Arg` avec `required: false` et `defaultValue` gère les arguments optionnels.
- Le `LibraryService` est injecté dans le resolver.
- `graphql.enabled` active un plugin isolé : routes POST/GET, GraphiQL et
  introspection pilotés par l'environnement.
- Les limites (`depth`, `complexity`, `aliases`, `timeoutMs`) sont déclarées
  dans la configuration.

:::note{title="Note bêta"}
Dans `raiton@6.19.0-beta.39`, `defineType()` enregistre le type puis écrase sa
déclaration SDL par son seul nom. L'exemple utilise donc des schémas TypeBox
titrés directement référencés par les opérations.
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

Les tests utilisent `createGraphQLHarness` (parser, registre et exécuteur réels,
sans HTTP) et une `Application` en mémoire : query avec variables, limite,
mutation, validation, SDL et refus d'une mutation en GET.

## Voir aussi

- [API GraphQL](/docs/graphql)
- [Contrats schema-first](/docs/contracts)
