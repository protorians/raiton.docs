---
title: "Passport authentication"
description: "Protect an API with JWT, bearer, API key, local, OAuth2/OIDC or session strategies, roles, scopes and Passport-compatible guards."
section: fonctionnalites
order: 40
since: "6.17"
---

Authentication is **opt-in**. Without `auth.enabled`, no strategy is loaded, no
session is created and no route is protected implicitly. Raiton builds on
Passport-compatible strategies but does not bundle Passport: optional
dependencies are imported only when a strategy uses them.

## Configuration

```ts
// raiton.config.ts
export default {
  rootDir: "./source",
  auth: {
    enabled: true,
    defaultStrategy: "jwt",
    strategies: {
      jwt: {
        type: "jwt",
        jwksUrlEnv: "AUTH_JWKS_URL",
        issuer: "https://issuer.example.com",
        audience: "api",
        algorithms: ["RS256"],
      },
      "api-key": {
        type: "api-key",
        header: "x-api-key",
        verify: "ApiKeyVerifier", // injectable token
      },
    },
    session: {
      enabled: false,
      store: "memory", // "redis" in production
      cookie: { name: "raiton.sid", secretEnv: "AUTH_SESSION_SECRET", sameSite: "lax" },
      rotate: true,
      csrf: true,
    },
    roles: { source: "roles", match: "exact" },
    scopes: { source: "scopes", separator: " ", match: "exact" },
  },
}
```

| Option | Default | Role |
|---|---|---|
| `auth.enabled` | `false` | Enables strategies and policy enforcement |
| `auth.defaultStrategy` | — | Strategy used when a route declares none |
| `auth.challenge` | `bearer` | Default `WWW-Authenticate` header (`bearer`, `basic`, `none`) |
| `auth.strategies` | `{}` | Named strategies, tried in declaration order |
| `auth.roles.source` | `roles` | Principal field holding roles |
| `auth.scopes.source` | `scopes` | Principal field holding scopes |
| `auth.session.enabled` | `false` | Enables server sessions and the signed cookie |
| `auth.session.rotate` | `true` | Rotates the session identifier |
| `auth.session.csrf` | `true` | Pairs a CSRF token with the session |
| `auth.session.storeToken` | — | DI token of a custom session store |
| `auth.passwordVerifier` | — | DI token of the `local` password verifier |
| `auth.realm` | — | Realm advertised in challenges and OpenAPI |

Secrets are always read from the environment (`secretEnv`, `jwksUrlEnv`,
`clientIdEnv`, `clientSecretEnv`). An unknown strategy, a missing optional
dependency or a strategy without a verifier fails startup with a stable code
(`STRATEGY_INVALID`).

## Built-in strategies

| Type | Extraction | Verification |
|---|---|---|
| `jwt` | `Authorization: Bearer` | Secret (`secretEnv`) or JWKS (`jwksUrl` / `jwksUrlEnv`), issuer, audience, algorithms |
| `bearer` | `Authorization: Bearer` | Injectable verifier or `verify` function |
| `api-key` | Header (`x-api-key` by default) or query | Injectable verifier or a development-only `keys` list |
| `local` | Body `username` / `password` fields | Injectable password verifier |
| `oauth2` / `oidc` | OAuth2/OIDC redirect | `verify`, authorization, token and userinfo URLs |
| `session` | Signed cookie | Registered automatically by `auth.session` |

A custom strategy can be declared with `@AuthStrategy()`:

```ts
import { AuthStrategy } from "raiton/auth"

@AuthStrategy("partner", "custom", { header: "x-partner-token" })
export class PartnerStrategy {
  async verify(token: string) {
    const partner = await this.partners.findByToken(token)
    return partner ? { id: partner.id, roles: partner.roles } : false
  }
}
```

The `*.auth-strategy.ts` file is discovered by the scan. A redeclared strategy
replaces the previous one on HMR, without duplication.

## Protect a route

```ts
import { Controllable, Get, Post } from "raiton/framework"
import { Authenticate, CurrentUser, Public, Roles, Scopes } from "raiton/auth"

@Controllable("/users")
@Authenticate("jwt")
export class UsersController {
  @Get("/me")
  me(@CurrentUser() user: { id: string }) {
    return user
  }

  @Get("/health")
  @Public()
  health() {
    return { ok: true }
  }

  @Get("/admin")
  @Roles("admin")
  @Scopes("users:write")
  adminOnly() {}
}
```

| Decorator | Target | Effect |
|---|---|---|
| `@Authenticate(strategy)` | Class or method | Requires one or more strategies |
| `@Authenticate({ strategies, optional, schemes, realm })` | Class or method | Detailed policy |
| `@AuthGuard(...)` | Class or method | Alias of `@Authenticate` |
| `@Public()` | Class or method | Makes the route public, even inside a protected controller |
| `@Roles(...roles)` | Class or method | Requires roles (authentication implied) |
| `@Scopes(...scopes)` | Class or method | Requires scopes (authentication implied) |
| `@CurrentUser()` | Parameter | Injects the principal or `null` |

A request without credentials receives `401 UNAUTHENTICATED` with a
`WWW-Authenticate` header. An authenticated principal without the required role
or scope receives `403 FORBIDDEN`. `optional: true` allows anonymous requests
while still exposing the principal when present.

## Sessions and CSRF

```ts
auth: {
  enabled: true,
  strategies: { jwt: { type: "jwt", secretEnv: "AUTH_JWT_SECRET" } },
  session: {
    enabled: true,
    store: "memory", // "redis" in production
    ttlSec: 86_400,
    cookie: {
      name: "raiton.sid",
      secretEnv: "AUTH_SESSION_SECRET",
      httpOnly: true,
      secure: "auto",
      sameSite: "lax",
    },
    rotate: true,
    rotateEverySec: 3_600,
    csrf: true,
    csrfHeader: "x-csrf-token",
    csrfCookie: "raiton.csrf",
  },
}
```

The cookie is signed, `HttpOnly` and `Secure` in production. After logout, the
previous cookie is rejected. Identifier rotation invalidates the previous id.
Mutating requests validate the CSRF token when `csrf` is enabled.

`logout(context)` is exported by `raiton/auth` to clear the server session; the
application typically calls it from `POST /logout`.

## OAuth2 / OIDC

```ts
auth: {
  enabled: true,
  strategies: {
    oidc: {
      type: "oidc",
      authorizationUrl: "https://issuer.example.com/authorize",
      tokenUrl: "https://issuer.example.com/token",
      userInfoUrl: "https://issuer.example.com/userinfo",
      clientIdEnv: "OIDC_CLIENT_ID",
      clientSecretEnv: "OIDC_CLIENT_SECRET",
      redirectUrl: "https://app.example.com/auth/callback",
      pkce: true,
      scopes: ["openid", "profile", "email"],
      verify: "OidcVerifier",
    },
  },
}
```

`state` and PKCE are generated, stored and verified on the callback. A missing,
expired or replayed `state` is rejected with `OAUTH_STATE_INVALID`.

## Roles, scopes and OpenAPI

`@Authenticate`, `@Roles` and `@Scopes` policies are published to OpenAPI as
security schemes (`bearerAuth`, `apiKey`, `basicAuth`, `oauth2`,
`openIdConnect`, `cookieAuth`) and per-operation requirements. A `@Public()`
route receives no requirement.

The manifest exposes the `auth` section: strategies, protected routes, roles,
scopes, schemes and environment variables. See [Manifest](/docs/manifest).

## CLI

```bash
bun raiton auth strategies --json
bun raiton auth routes --json
bun raiton auth check --json
```

`auth check` validates the default strategy and the strategies referenced by
routes, then returns diagnostic exit code `4` on error. Logs, the manifest and
public responses never expose `Authorization`, `Cookie`, a token or a password.

## Error codes

| Code | Status |
|---|---|
| `UNAUTHENTICATED` | 401 |
| `SESSION_EXPIRED` | 401 |
| `AUTH_STORE_UNAVAILABLE` | 401 |
| `OAUTH_STATE_INVALID` | 401 |
| `STRATEGY_INVALID` | 500 |
| `FORBIDDEN` | 403 |

See [Error codes](/docs/errors).

## Testing

```ts
import { describe, expect, it } from "bun:test"
import { createAuthHarness } from "raiton/auth"

describe("authentication", () => {
  it("rejects an anonymous request", async () => {
    const harness = await createAuthHarness({
      config: { defaultStrategy: "api-key" },
      strategies: [
        {
          name: "api-key",
          type: "api-key",
          enabled: true,
          extract: () => undefined,
          challenge: () => "ApiKey",
          authenticate: async () => ({ success: false, reason: "missing" }),
        },
      ],
    })

    const result = await harness.authenticate({ strategies: ["api-key"] })
    expect(result.decision).toBe("failed")

    await harness.reset()
  })
})
```

The harness exercises the real `AuthManager` and sessions, without a server or
an external identity provider.

## Security rules

- `auth.enabled = false` protects no route and opens no connection.
- `@Public()` is the only way to expose a route inside a protected controller.
- A route without a decorator never inherits implicit protection.
- Secret and token comparisons are constant-time.
- Errors never reveal whether a principal exists.

## See also

- [Security](/docs/security)
- [Configuration](/docs/configuration)
- [Decorators](/docs/decorators)
- [Manifest](/docs/manifest)
- [Error codes](/docs/errors)
