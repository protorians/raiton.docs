---
title: "06 · Auth JWT"
description: "Authentification JWT HS256, rôles, scopes, route publique et route optionnelle avec le principal courant."
section: exemples
order: 16
since: "6.19"
---

Authentification **opt-in** avec une stratégie JWT HS256, des rôles, des scopes,
une route publique et une route optionnelle.

:::note{title="Exemple source"}
[`06-auth-jwt`](https://github.com/protorians/raiton-examples/tree/main/examples/06-auth-jwt)
· port **5716** · préfixe `/api`
:::

## Préparer l'environnement

```bash
cp .env.example .env
bun run dev:auth
```

Le secret est lu depuis `AUTH_JWT_SECRET` (voir `raiton.config.ts`). En
production, utilisez un fournisseur d'identité et privilégiez RS256/JWKS.

## Générer un token de démonstration

```bash
bun run token           # membre
bun run token admin     # administrateur, scope reports:read
```

## Routes

| Méthode | Chemin | Politique |
| --- | --- | --- |
| `GET` | `/api/auth/public` | Publique (`@Public`) |
| `GET` | `/api/auth/me` | JWT obligatoire |
| `GET` | `/api/auth/admin` | JWT + rôle `admin` |
| `GET` | `/api/auth/reports` | JWT + scope `reports:read` |
| `GET` | `/api/auth/optional` | JWT optionnel |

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

## Contrôleur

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
    return { message: "Réservé aux administrateurs", user: this.view(user) }
  }

  @Get("/public")
  @Public()
  public() {
    return { message: "Cette route ne demande aucun token" }
  }

  @Get("/optional")
  @Authenticate({ strategies: ["jwt"], optional: true })
  optional(@CurrentUser() user: AuthPrincipal | null) {
    return { authenticated: Boolean(user), user: user ? this.view(user) : null }
  }
}
```

## Points clés

- `auth.enabled` et `auth.strategies.jwt` dans `raiton.config.ts`, avec les
  secrets lus depuis l'environnement.
- `@Authenticate("jwt")` sur le contrôleur protège toutes les routes.
- `@Public()` exclut une route d'un contrôleur protégé.
- `@Roles("admin")` et `@Scopes("reports:read")` gèrent l'autorisation.
- `@CurrentUser()` injecte le principal authentifié.
- `@Authenticate({strategies: ["jwt"], optional: true})` autorise l'anonymat.
- Les réponses portent `WWW-Authenticate` et les codes stables
  `UNAUTHENTICATED` / `FORBIDDEN`.

## Tests

```bash
bun run test
```

Les tests configurent `AuthManager` et la stratégie JWT en mémoire : aucun
serveur ni fournisseur externe n'est nécessaire.

## Voir aussi

- [Authentification Passport](/docs/authentication)
- [Configuration](/docs/configuration)
- [Codes d'erreur](/docs/errors)
