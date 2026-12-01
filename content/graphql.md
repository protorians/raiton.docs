---
title: "API GraphQL"
description: "Exposer une API GraphQL avec des schémas TypeBox, des resolvers décorés, des limites de sécurité, des erreurs stables et des abonnements SSE."
section: fonctionnalites
order: 41
since: "6.17"
---

GraphQL est un plugin isolé, **opt-in**. Désactivé, il ne monte aucune route, ne
charge ni schéma ni introspection. Activé, il ajoute un endpoint GraphQL à côté
du routeur REST sans modifier les contrats, les routes ni le manifeste existant.

## Configuration

```ts
// raiton.config.ts
export default {
  rootDir: "./source",
  graphql: {
    enabled: true,
    path: "/graphql",
    graphiql: "auto",      // développement uniquement
    introspection: "auto", // désactivée en production par défaut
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
      users: "UsersService", // résolu depuis le conteneur DI
    },
  },
}
```

| Option | Défaut | Rôle |
|---|---|---|
| `graphql.enabled` | `false` | Monte l'endpoint et charge les resolvers |
| `graphql.path` | `/graphql` | Chemin HTTP (doit commencer par `/`) |
| `graphql.graphiql` | `auto` | Interface GraphiQL en développement |
| `graphql.introspection` | `auto` | Introspection en développement |
| `graphql.maxBodyBytes` | `1048576` | Taille maximale du corps |
| `graphql.limits.depth` | `10` | Profondeur maximale de sélection |
| `graphql.limits.complexity` | `1000` | Nombre maximal de champs |
| `graphql.limits.aliases` | `50` | Nombre maximal d'alias |
| `graphql.limits.documentBytes` | `65536` | Taille maximale du document |
| `graphql.limits.variableBytes` | `65536` | Taille maximale des variables |
| `graphql.limits.rateLimitPerMinute` | `0` | Limite par identité (`0` désactive) |
| `graphql.subscriptions.enabled` | `false` | Active les abonnements |
| `graphql.subscriptions.transports` | `["sse"]` | Transports annoncés (`sse`, `websocket` si disponible) |

`auto` active la fonctionnalité en développement (`develop`, HMR ou
`NODE_ENV=development`) et la désactive en production.

## Déclarer les types

Les schémas viennent de TypeBox. `defineType()` enregistre un type nommé et
l'expose dans le SDL :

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

## Déclarer un resolver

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

| Décorateur | Cible | Rôle |
|---|---|---|
| `@Resolver(typeName?)` | Classe | Déclare un resolver singleton injectable |
| `@Query(name, options?)` | Méthode | Opération de lecture |
| `@Mutation(name, options?)` | Méthode | Opération d'écriture |
| `@Subscription(name, options?)` | Méthode | Flux `AsyncIterable` |
| `@Arg(name, schema, options?)` | Paramètre ou méthode | Déclare et lie un argument |
| `@GqlContext()` | Paramètre | Injecte le contexte GraphQL |
| `@GqlCurrentUser()` | Paramètre | Injecte le principal authentifié |
| `defineType(name, schema, kind?)` | Fonction | Enregistre un type nommé |

Les options de `@Query` / `@Mutation` / `@Subscription` acceptent
`description`, `result`, `args`, `roles` et `scopes`.

Le fichier `*.resolver.ts` est découvert par le scan. Les resolvers sont des
singletons DI : ils reçoivent leurs services par constructeur.

## Exécution HTTP

L'endpoint accepte `GET`, `POST` et `OPTIONS` :

- `POST` avec un corps JSON `{ query, operationName?, variables? }` ;
- `GET` avec `?query=…&operationName=…&variables=…` ;
- `GET` sans query sert GraphiQL lorsque `graphiql` est actif ;
- une mutation envoyée en `GET` est refusée avec `GRAPHQL_MUTATION_VIA_GET`
  (405).

```bash
curl -X POST http://localhost:5711/graphql \
  -H 'content-type: application/json' \
  -d '{"query":"{ user(id: \"u1\") { id email } }"}'
```

Le résultat suit la forme GraphQL standard : `data`, `errors`, `extensions`.
Chaque erreur porte `extensions.code`, `statusCode` et éventuellement `details`
et `path`.

## Authentification

Les guards de [l'authentification](/docs/authentication) s'appliquent aux
resolvers et opérations :

```ts
@Resolver("User")
@Authenticate("jwt")
export class UsersResolver {
  @Mutation("deleteUser")
  @Roles("admin")
  remove(@Arg("id") id: string) {}
}
```

`UNAUTHENTICATED` et `FORBIDDEN` sont mappés vers `extensions.code`. Le
principal est disponible via `@GqlCurrentUser()` et `ctx.principal`.

## Limites et sécurité

Les limites sont vérifiées **avant** l'exécution des resolvers :

- profondeur de sélection ;
- complexité (nombre de champs) ;
- nombre d'alias ;
- taille du document et des variables ;
- timeout d'opération ;
- rate limit par identité.

Une violation produit `GRAPHQL_LIMIT_EXCEEDED` ou `GRAPHQL_RATE_LIMITED`, sans
exécuter de resolver. Les mutations ne sont acceptées qu'en `POST`.

## Abonnements

```ts
@Resolver("Event")
export class EventsResolver {
  @Subscription("events", { result: EventType })
  events(): AsyncIterable<EventType> {
    return this.bus.stream()
  }
}
```

Un resolver `@Subscription` doit retourner un `AsyncIterable`. Le transport SSE
est exposé quand la requête envoie `Accept: text/event-stream`. Un transport
WebSocket n'est annoncé que s'il est réellement disponible sur le runtime ;
`GRAPHQL_CAPABILITIES` publie cette matrice dans le manifeste.

## SDL, manifeste et CLI

Le registre GraphQL produit le SDL, un hash stable, la liste des types et des
opérations. Le manifeste expose la section `graphql` : `sdl`, `hash`,
`operations`, `resolvers`, `subscriptions`, `capabilities` et `enabled`.

```bash
bun raiton graphql schema --json
bun raiton graphql schema --out schema.graphql --json
bun raiton graphql operations --json
bun raiton graphql check --baseline .raiton/manifest.json --json
bun raiton graphql check   # demande la baseline dans un terminal
```

Depuis la 6.19, `graphql check` sans `--baseline` demande le fichier de
référence, et `graphql schema --out` confirme avant d'écraser un SDL existant.
`graphql schema --force` écrit directement sans confirmation.
`graphql check` compare le hash courant à un manifeste ou un SDL de référence
et retourne le code `4` si le schéma a changé. Le rechargement HMR reconstruit le
schéma puis l'échange atomiquement.

## Tester

```ts
import { describe, expect, it } from "bun:test"
import { createGraphQLHarness } from "raiton/graphql"

describe("GraphQL", () => {
  it("résout une requête", async () => {
    const harness = createGraphQLHarness({ resolvers: [UsersResolver] })

    const result = await harness.execute(`{ user(id: "u1") { id } }`)
    expect(result.errors).toBeUndefined()

    harness.reset()
  })
})
```

Le harnais exerce le parseur, le registre et l'exécuteur en mémoire, sans
serveur HTTP ni client GraphQL externe.

## Codes d'erreur

| Code | Statut |
|---|---|
| `GRAPHQL_PARSE_ERROR` | 400 |
| `GRAPHQL_VALIDATION_ERROR` | 400 |
| `GRAPHQL_OPERATION_NOT_FOUND` | 400 |
| `GRAPHQL_MUTATION_VIA_GET` | 405 |
| `GRAPHQL_LIMIT_EXCEEDED` | 400 |
| `GRAPHQL_TIMEOUT` | 504 |
| `GRAPHQL_RATE_LIMITED` | 429 |
| `GRAPHQL_INTROSPECTION_DISABLED` | 400 |

Voir [Codes d'erreur](/docs/errors).

## Voir aussi

- [Contrats](/docs/contracts)
- [Authentification](/docs/authentication)
- [Manifeste](/docs/manifest)
- [CLI GraphQL](/docs/cli)
- [Codes d'erreur](/docs/errors)
