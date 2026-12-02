---
title: "01 · Hello world"
description: "Le plus petit projet Raiton utile : une Application, un contrôleur découvert automatiquement et une route déclarée manuellement."
section: exemples
order: 11
since: "6.19"
---

Le plus petit projet Raiton utile : une `Application`, un contrôleur découvert
automatiquement et une route déclarée manuellement.

:::note{title="Exemple source"}
[`01-hello-world`](https://github.com/protorians/raiton-examples/tree/main/examples/01-hello-world)
· port **5711** · préfixe `/api`
:::

## Lancer

```bash
bun install            # depuis la racine du dépôt
bun run dev:hello      # depuis la racine
```

Le serveur écoute sur `http://localhost:5711`, préfixe global `/api`.

## Routes

| Méthode | Chemin | Description |
| --- | --- | --- |
| `GET` | `/api/hello` | Message de bienvenue |
| `GET` | `/api/hello/:name` | Message personnalisé avec un paramètre d'URL |
| `GET` | `/api/ping` | Route manuelle `app.get(...)` |
| `GET` | `/api/docs` | Documentation OpenAPI (développement) |

```bash
curl http://localhost:5711/api/hello
curl http://localhost:5711/api/hello/Ada
curl http://localhost:5711/api/ping
```

## Contrôleur

```ts
@Controllable("/hello")
export class HelloController {
  @Get("/")
  @Output(GreetingSchema)
  index(): Greeting {
    return { message: "Hello from Raiton" }
  }

  @Get("/:name")
  @Output(GreetingSchema)
  greet(@Param("name") name: string): Greeting {
    return { message: `Hello, ${name} !`, name }
  }
}
```

## Points clés

- `source/main.ts` crée l'`Application`, enregistre OpenAPI et relie
  l'application au `ThreadInterface`.
- `@Controllable("/hello")` préfixe les routes du contrôleur.
- `@Get`, `@Param` et `@Output` déclarent la route et son contrat de sortie.
- `source/routes.ts` montre une route simple sans contrôleur.
- Le test d'intégration passe par `Application.handle`, sans ouvrir de port.

## Commandes utiles

```bash
bun run test
bun raiton routes
bun raiton inspect --json
bun raiton doctor
```

## Voir aussi

- [Routage et contrôleurs](/docs/routing)
- [Application et cycle de vie](/docs/application)
- [OpenAPI](/docs/openapi)
- [Tests](/docs/testing)
