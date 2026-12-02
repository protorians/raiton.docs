---
title: "02 · Routing"
description: "URL parameters, query strings, request bodies, HTTP methods, status codes and manual routes."
section: exemples
order: 12
since: "6.19"
---

A tour of the Raiton router: URL parameters, query strings, request bodies,
HTTP methods, status codes and manual routes.

:::note{title="Source example"}
[`02-routing`](https://github.com/protorians/raiton-examples/tree/main/examples/02-routing)
· port **5712** · prefix `/api`
:::

## Run

```bash
bun run dev:routing
```

## Routes

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/catalog?page=1&limit=10` | Paginated list |
| `GET` | `/api/catalog/:id` | Detail or `404 ARTICLE_NOT_FOUND` |
| `POST` | `/api/catalog` | Create, `201` response |
| `PATCH` | `/api/catalog/:id` | Partial update |
| `DELETE` | `/api/catalog/:id` | Delete, `204` response |
| `GET` | `/api/time` | Manual route |
| `GET` | `/api/echo/:id?lang=fr` | Raw context (params + query) |

```bash
curl 'http://localhost:5712/api/catalog?page=2&limit=2'
curl http://localhost:5712/api/catalog/4
curl -X POST http://localhost:5712/api/catalog \
  -H 'content-type: application/json' \
  -d '{"title":"Docking station","category":"connectivity"}'
curl -i -X DELETE http://localhost:5712/api/catalog/2
```

## Controller

```ts
@Controllable("/catalog")
export class CatalogController {
  @Get("/")
  list(@Query("page") page?: string, @Query("limit") limit?: string) {
    // in-memory pagination
  }

  @Post("/")
  create(@Body() body: CreateItemBody) {
    if (!body?.title?.trim()) {
      throw new HttpException("Title is required", 400, "TITLE_REQUIRED")
    }
    return { statusCode: HttpStatus.CREATED, data: item }
  }
}
```

## Key points

- `@Param`, `@Query` and `@Body` read the request inputs.
- `HttpException` carries a business code (`ARTICLE_NOT_FOUND`) and the actual
  HTTP status.
- A returned object with `statusCode: 201` or `204` drives the response status.
- `app.get(...)` and direct access to `context.params` / `context.req.query`.
- One controller instance per application; state is in memory.

## Tests

```bash
bun run test
```

Tests create a fresh `Application` per scenario: they depend on neither the port
nor execution order.

## See also

- [Routing and controllers](/docs/routing)
- [Parameters and context](/docs/parameters)
- [Responses and errors](/docs/responses)
- [Testing](/docs/testing)
