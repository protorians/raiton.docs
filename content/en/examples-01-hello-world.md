---
title: "01 · Hello world"
description: "The smallest useful Raiton project: an Application, an automatically discovered controller and a manually declared route."
section: exemples
order: 11
since: "6.19"
---

The smallest useful Raiton project: an `Application`, an automatically
discovered controller and a manually declared route.

:::note{title="Source example"}
[`01-hello-world`](https://github.com/protorians/raiton-examples/tree/main/examples/01-hello-world)
· port **5711** · prefix `/api`
:::

## Run

```bash
bun install            # from the repository root
bun run dev:hello      # from the repository root
```

The server listens on `http://localhost:5711`, with the global `/api` prefix.

## Routes

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/hello` | Welcome message |
| `GET` | `/api/hello/:name` | Personalized message with a URL parameter |
| `GET` | `/api/ping` | Manual `app.get(...)` route |
| `GET` | `/api/docs` | OpenAPI documentation (development) |

```bash
curl http://localhost:5711/api/hello
curl http://localhost:5711/api/hello/Ada
curl http://localhost:5711/api/ping
```

## Controller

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

## Key points

- `source/main.ts` creates the `Application`, registers OpenAPI and connects the
  application to the `ThreadInterface`.
- `@Controllable("/hello")` prefixes the controller routes.
- `@Get`, `@Param` and `@Output` declare the route and its output contract.
- `source/routes.ts` shows a simple route without a controller.
- The integration test goes through `Application.handle` without opening a
  port.

## Useful commands

```bash
bun run test
bun raiton routes
bun raiton inspect --json
bun raiton doctor
```

## See also

- [Routing and controllers](/docs/routing)
- [Application and lifecycle](/docs/application)
- [OpenAPI](/docs/openapi)
- [Testing](/docs/testing)
