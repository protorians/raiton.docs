---
title: "06 · Auth JWT"
description: "JWT HS256 authentication, roles, scopes, a public route and an optional route with the current principal."
section: exemples
order: 16
since: "6.19"
---

**Opt-in** authentication with a JWT HS256 strategy, roles, scopes, a public
route and an optional route.

:::note{title="Source example"}
[`06-auth-jwt`](https://github.com/protorians/raiton-examples/tree/main/examples/06-auth-jwt)
· port **5716** · prefix `/api`
:::

## Prepare the environment

```bash
cp .env.example .env
bun run dev:auth
```

The secret is read from `AUTH_JWT_SECRET` (see `raiton.config.ts`). In
production, use an identity provider and prefer RS256/JWKS.

## Generate a demo token

```bash
bun run token           # member
bun run token admin     # administrator, reports:read scope
```

## Routes

| Method | Path | Policy |
| --- | --- | --- |
| `GET` | `/api/auth/public` | Public (`@Public`) |
| `GET` | `/api/auth/me` | JWT required |
| `GET` | `/api/auth/admin` | JWT + `admin` role |
| `GET` | `/api/auth/reports` | JWT + `reports:read` scope |
| `GET` | `/api/auth/optional` | Optional JWT |

```bash
TOKEN=$(bun run token)
ADMIN=$(bun run token admin)

curl http://localhost:5716/api/auth/public
curl -i http://localhost:5716/api/auth/me

curl -H "authorization: Bearer $TOKEN" http://localhost:5716/api/auth/me
curl -i -H "authorization: Bearer $TOKEN" http://localhost:5716/api/auth/admin

curl -H "authorization: Bearer $ADMIN" http://localhost:5716/api/auth/admin
curl -H "authorization: Bearer $ADMIN" http://localhost:5716/api/auth/reports
```

## Controller

```ts
@Controllable("/auth")
@Authenticate("jwt")
export class AuthController {
  @Get("/me")
  me(@CurrentUser() user: AuthPrincipal) {
    return this.view(user)
  }

  @Get("/admin")
  @Roles("admin")
  admin(@CurrentUser() user: AuthPrincipal) {
    return { message: "Administrators only", user: this.view(user) }
  }

  @Get("/public")
  @Public()
  public() {
    return { message: "This route requires no token" }
  }

  @Get("/optional")
  @Authenticate({ strategies: ["jwt"], optional: true })
  optional(@CurrentUser() user: AuthPrincipal | null) {
    return { authenticated: Boolean(user), user: user ? this.view(user) : null }
  }
}
```

## Key points

- `auth.enabled` and `auth.strategies.jwt` in `raiton.config.ts`, with secrets
  read from the environment.
- `@Authenticate("jwt")` on the controller protects every route.
- `@Public()` excludes a route from a protected controller.
- `@Roles("admin")` and `@Scopes("reports:read")` handle authorization.
- `@CurrentUser()` injects the authenticated principal.
- `@Authenticate({strategies: ["jwt"], optional: true})` allows anonymous
  access.
- Responses carry `WWW-Authenticate` and the stable `UNAUTHENTICATED` /
  `FORBIDDEN` codes.

## Tests

```bash
bun run test
```

Tests configure `AuthManager` and the JWT strategy in memory: no server or
external provider is required.

## See also

- [Passport authentication](/docs/authentication)
- [Configuration](/docs/configuration)
- [Error codes](/docs/errors)
