---
title: "07 · Auth module"
description: "@raiton/auth module: identity, durable sessions, multi-tenant organizations, RBAC and the in-memory adapter."
section: exemples
order: 17
since: "6.19"
---

Integration of the **`@raiton/auth`** module: identity, durable sessions,
multi-tenant organizations and RBAC access control, mounted by the Raiton
package bridge.

:::note{title="Source example"}
[`07-auth-module`](https://github.com/protorians/raiton-examples/tree/main/examples/07-auth-module)
· port **5717** · prefix `/api`
:::

## Prepare the environment

```bash
cp .env.example .env
bun install
bun run dev:auth-module
```

The `AUTH_ACCESS_TOKEN_SECRET` secret (at least 32 characters) signs the
module's access tokens. Without it, `AuthPlugin` refuses to start.

## What gets mounted

`source/main.ts` mounts no module controller. The `@raiton/auth` `package.json`
declares:

```json
"raiton": {
  "artifacts": "./source/artifacts.ts"
}
```

The Raiton bridge discovers that artifact and mounts:

- `AuthPlugin` (idempotent): core, `local` / `jwt` / `api-key` verifiers,
  events and health check;
- the module REST controllers: `auth`, `organizations`, `access-control`,
  preferences, federation and privacy;
- the maintenance scheduler and queue processors.

Enabled capabilities are declared in `raiton-auth.config.json`:

```json
{
  "mode": "multi",
  "capabilities": ["identity", "organizations", "access-control"]
}
```

## Main routes

| Method | Path | Policy |
| --- | --- | --- |
| `GET` | `/api/auth/health` | Public |
| `POST` | `/api/auth/sign-up` | Public |
| `POST` | `/api/auth/sign-in` | Public |
| `POST` | `/api/auth/refresh` | Public |
| `GET` | `/api/auth/me` | JWT |
| `GET` | `/api/auth/sessions` | JWT |
| `POST` | `/api/auth/logout` | JWT |
| `GET` | `/api/organizations` | JWT |
| `GET` | `/api/organizations/current` | JWT + `@Tenant()` |
| `GET` | `/api/organizations/current/members` | JWT + `@Tenant()` + `@Can("member", "read")` |
| `GET` | `/api/access-control/me/permissions` | JWT + `@Tenant()` |
| `GET` | `/api/workspace/context` | JWT + `@Tenant()` |
| `GET` | `/api/workspace/members` | JWT + `@Tenant()` + `@Can("member", "read")` |

## Demo walkthrough

```bash
EMAIL="ada-$(date +%s)@example.com"

# 1. Sign up (creates the root organization in multi mode)
curl -X POST http://localhost:5717/api/auth/sign-up \
  -H 'content-type: application/json' \
  -d "{\"email\":\"$EMAIL\",\"password\":\"Password1\"}"

# 2. Sign in: retrieve accessToken and refreshToken
curl -X POST http://localhost:5717/api/auth/sign-in \
  -H 'content-type: application/json' \
  -d "{\"identifier\":\"$EMAIL\",\"password\":\"Password1\"}"

TOKEN="…"   # accessToken returned by sign-in

# 3. Profile, sessions, current organization and permissions
curl -H "authorization: Bearer $TOKEN" http://localhost:5717/api/auth/me
curl -H "authorization: Bearer $TOKEN" http://localhost:5717/api/organizations/current
curl -H "authorization: Bearer $TOKEN" http://localhost:5717/api/access-control/me/permissions
```

An unknown `x-organization-id` (or one the user does not belong to) returns
`403 AUTH_TENANT_FORBIDDEN`. The tenant is always re-checked server-side.

## Application controller

```ts
@Controllable("/workspace")
@Authenticate("jwt")
export class WorkspaceController {
  @Get("/context")
  @Tenant()
  context(
    @CurrentUser() principal: AuthPrincipal | null,
    @AuthContext() auth: BusinessAuthContext | null,
    @TenantContext() tenant: any,
  ) {
    return { principal, tenant, scope: auth?.scope ?? null }
  }

  @Get("/members")
  @Tenant()
  @Can("member", "read")
  members(@AuthContext() auth: BusinessAuthContext | null) {
    return { organizationId: auth?.tenant?.id ?? null, allowed: true }
  }
}
```

## Module CLI

```ts
export default defineCli({
  packages: ["@raiton/auth"],
})
```

```bash
bun raiton auth capabilities list
bun raiton auth capabilities select --apply
bun raiton auth doctor
bun raiton auth org list
```

With the in-memory adapter, `auth doctor` returns `degraded`: runtime checks
pass, but there is no persistence manifest and queues stay disabled
(`fallback: "sync"`). This is expected for an example.

## Notes

- The module is consumed **locally** (`file:` pointing at the neighboring
  `raiton-auth` repository) to test before the npm release. Once `@raiton/auth`
  is published, replace the dependency with `"^0.1.0"` and run `bun install`.
- `bun raiton build` remains blocked while the module is consumed as TypeScript
  from `node_modules` (esbuild does not apply `experimentalDecorators` to those
  files). `dev` and `test` work.

## Tests

```bash
bun run test:auth-module
```

Tests create an in-memory core, register the module verifiers in `AuthManager`,
compile the controllers and verify public health, `401`, sign-up/sign-in,
profile, sessions, current organization, tenant context, RBAC permissions,
foreign tenant refusal and invalid tokens.

## See also

- [Artifact bridge](/docs/artifact-bridge)
- [Passport authentication](/docs/authentication)
- [Configuration](/docs/configuration)
