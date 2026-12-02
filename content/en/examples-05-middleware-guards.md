---
title: "05 · Middleware & guards"
description: "Global middleware, controller middleware, a named guard and shared state in context.state."
section: exemples
order: 15
since: "6.19"
---

Intercept requests, share state through `context.state`, protect a controller
with middleware and a route with a named guard.

:::note{title="Source example"}
[`05-middleware-guards`](https://github.com/protorians/raiton-examples/tree/main/examples/05-middleware-guards)
· port **5715** · prefix `/api`
:::

## Run

```bash
bun run dev:middleware
```

## Routes

| Method | Path | Protection |
| --- | --- | --- |
| `GET` | `/api/public` | None (global middleware only) |
| `GET` | `/api/admin/profile` | `Authorization: Bearer …` |
| `GET` | `/api/admin/dashboard` | Token + `admin` role |

```bash
# Public route, with x-request-id / x-response-time headers
curl -i http://localhost:5715/api/public

# Without a token → 401 UNAUTHORIZED
curl -i http://localhost:5715/api/admin/profile

# Member → 200, but dashboard → 403
curl -H 'authorization: Bearer demo' http://localhost:5715/api/admin/profile
curl -i -H 'authorization: Bearer demo' http://localhost:5715/api/admin/dashboard

# Administrator → 200
curl -H 'authorization: Bearer demo' \
     -H 'x-user-role: admin' \
     http://localhost:5715/api/admin/dashboard
```

## Controller

```ts
@Controllable("/admin")
@Middleware(demoAuth)
export class AdminController {
  @Get("/profile")
  profile(@Req() request: any) {
    return { user: request.user }
  }

  @Get("/dashboard")
  @createGuardDecoration(adminOnly)
  dashboard(@Req() request: any) {
    return { message: "Welcome to the dashboard", user: request.user }
  }
}
```

## Key points

- `app.use(requestContext)`: a global middleware that writes to
  `context.state` and adds headers after `await next()`.
- `@Middleware(demoAuth)` on a controller protects all its routes.
- `@createGuardDecoration({name, handler})` on a method: the handler returns
  `true` to allow access. A refusal throws an `HttpException`
  (`403 FORBIDDEN`) and stops the chain.
- `context.state` carries the resolved user between middleware, guard and
  handler.
- `registerGlobalMiddleware(app)` is shared by `main.ts` and the tests.

## Tests

```bash
bun run test
```

Tests cover the public path, a missing token (`401`), an authenticated member
(`200`), then the administrator guard (`403` / `200`).

## See also

- [Middleware and guards](/docs/middleware)
- [Responses and errors](/docs/responses)
- [Testing](/docs/testing)
