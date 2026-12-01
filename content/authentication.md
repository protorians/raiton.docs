---
title: "Authentification Passport"
description: "Protéger une API avec des stratégies JWT, bearer, API key, local, OAuth2/OIDC ou session, des rôles, des scopes et des guards compatibles Passport."
section: fonctionnalites
order: 40
since: "6.17"
---

L'authentification est **opt-in**. Sans `auth.enabled`, aucune stratégie n'est
chargée, aucune session n'est créée et aucune route n'est protégée
implicitement. Raiton s'appuie sur des stratégies compatibles Passport, mais
n'embarque pas Passport : les dépendances optionnelles ne sont importées que
lorsqu'une stratégie les utilise.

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
        verify: "ApiKeyVerifier", // token injectable
      },
    },
    session: {
      enabled: false,
      store: "memory", // "redis" en production
      cookie: { name: "raiton.sid", secretEnv: "AUTH_SESSION_SECRET", sameSite: "lax" },
      rotate: true,
      csrf: true,
    },
    roles: { source: "roles", match: "exact" },
    scopes: { source: "scopes", separator: " ", match: "exact" },
  },
}
```

| Option | Défaut | Rôle |
|---|---|---|
| `auth.enabled` | `false` | Active les stratégies et l'application des politiques |
| `auth.defaultStrategy` | — | Stratégie utilisée quand une route n'en déclare pas |
| `auth.challenge` | `bearer` | En-tête `WWW-Authenticate` par défaut (`bearer`, `basic`, `none`) |
| `auth.strategies` | `{}` | Stratégies nommées, essayées dans l'ordre de déclaration |
| `auth.roles.source` | `roles` | Champ du principal contenant les rôles |
| `auth.scopes.source` | `scopes` | Champ du principal contenant les scopes |
| `auth.session.enabled` | `false` | Active les sessions serveur et le cookie signé |
| `auth.session.rotate` | `true` | Fait tourner l'identifiant de session |
| `auth.session.csrf` | `true` | Associe un jeton CSRF à la session |
| `auth.session.storeToken` | — | Token DI du store de session personnalisé |
| `auth.passwordVerifier` | — | Token DI du vérificateur de mot de passe `local` |
| `auth.realm` | — | Realm annoncé dans les challenges et OpenAPI |

Les secrets sont toujours lus depuis l'environnement (`secretEnv`,
`jwksUrlEnv`, `clientIdEnv`, `clientSecretEnv`). Une stratégie inconnue, non
installée ou sans vérificateur fait échouer le démarrage avec un code stable
(`STRATEGY_INVALID`).

## Stratégies intégrées

| Type | Extraction | Vérification |
|---|---|---|
| `jwt` | `Authorization: Bearer` | Secret (`secretEnv`) ou JWKS (`jwksUrl` / `jwksUrlEnv`), issuer, audience, algorithmes |
| `bearer` | `Authorization: Bearer` | Vérificateur injectable ou fonction `verify` |
| `api-key` | En-tête (`x-api-key` par défaut) ou query | Vérificateur injectable ou liste `keys` en développement |
| `local` | Champs `username` / `password` du corps | Vérificateur de mot de passe injectable |
| `oauth2` / `oidc` | Redirection OAuth2/OIDC | `verify`, URLs d'autorisation, de token et d'userinfo |
| `session` | Cookie signé | Enregistrée automatiquement par `auth.session` |

Une stratégie personnalisée peut être déclarée avec `@AuthStrategy()` :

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

Le fichier `*.auth-strategy.ts` est découvert par le scan. Une stratégie
redéclarée remplace l'ancienne au HMR, sans doublon.

## Protéger une route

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

| Décorateur | Cible | Effet |
|---|---|---|
| `@Authenticate(strategy)` | Classe ou méthode | Exige une ou plusieurs stratégies |
| `@Authenticate({ strategies, optional, schemes, realm })` | Classe ou méthode | Politique détaillée |
| `@AuthGuard(...)` | Classe ou méthode | Alias de `@Authenticate` |
| `@Public()` | Classe ou méthode | Rend la route publique, même dans un contrôleur protégé |
| `@Roles(...roles)` | Classe ou méthode | Exige des rôles (authentification implicite) |
| `@Scopes(...scopes)` | Classe ou méthode | Exige des scopes (authentification implicite) |
| `@CurrentUser()` | Paramètre | Injecte le principal ou `null` |

Une requête sans credential reçoit `401 UNAUTHENTICATED` avec un en-tête
`WWW-Authenticate`. Un principal authentifié sans le rôle ou le scope requis
reçoit `403 FORBIDDEN`. `optional: true` autorise les requêtes anonymes tout en
exposant le principal quand il existe.

## Sessions et CSRF

```ts
auth: {
  enabled: true,
  strategies: { jwt: { type: "jwt", secretEnv: "AUTH_JWT_SECRET" } },
  session: {
    enabled: true,
    store: "memory", // "redis" en production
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

Le cookie est signé, `HttpOnly` et `Secure` en production. Après un logout,
l'ancien cookie est rejeté. La rotation d'identifiant invalide l'ancien id. Les
requêtes mutantes vérifient le jeton CSRF lorsque `csrf` est actif.

`logout(context)` est exporté par `raiton/auth` pour effacer la session côté
serveur ; l'application l'appelle typiquement depuis `POST /logout`.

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

`state` et PKCE sont générés, conservés puis vérifiés au callback. Un `state`
absent, expiré ou rejoué est rejeté avec `OAUTH_STATE_INVALID`.

## Rôles, scopes et OpenAPI

Les politiques `@Authenticate`, `@Roles` et `@Scopes` sont publiées dans
OpenAPI sous forme de schemes de sécurité (`bearerAuth`, `apiKey`,
`basicAuth`, `oauth2`, `openIdConnect`, `cookieAuth`) et d'exigences par
opération. Une route `@Public()` ne reçoit aucune exigence.

Le manifeste expose la section `auth` : stratégies, routes protégées, rôles,
scopes, schemes et variables d'environnement. Voir
[Manifeste](/docs/manifest).

## CLI

```bash
bun raiton auth strategies --json
bun raiton auth routes --json
bun raiton auth check --json
```

`auth check` valide la stratégie par défaut et les stratégies référencées par
les routes, puis renvoie un code de diagnostic `4` en cas d'erreur. Les logs, le
manifeste et les réponses publiques n'exposent jamais `Authorization`, `Cookie`,
un token ou un mot de passe.

## Codes d'erreur

| Code | Statut |
|---|---|
| `UNAUTHENTICATED` | 401 |
| `SESSION_EXPIRED` | 401 |
| `AUTH_STORE_UNAVAILABLE` | 401 |
| `OAUTH_STATE_INVALID` | 401 |
| `STRATEGY_INVALID` | 500 |
| `FORBIDDEN` | 403 |

Voir [Codes d'erreur](/docs/errors).

## Tester

```ts
import { describe, expect, it } from "bun:test"
import { createAuthHarness } from "raiton/auth"

describe("authentification", () => {
  it("rejette une requête anonyme", async () => {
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

Le harnais exerce le vrai `AuthManager` et les vraies sessions, sans serveur ni
fournisseur externe.

## Règles de sécurité

- `auth.enabled = false` ne protège aucune route et n'ouvre aucune connexion.
- `@Public()` est le seul moyen d'exposer une route dans un contrôleur protégé.
- Une route sans décorateur n'hérite jamais d'une protection implicite.
- Les comparaisons de secrets et de jetons sont faites en temps constant.
- Les erreurs ne révèlent jamais si un principal existe.

## Voir aussi

- [Sécurité](/docs/security)
- [Configuration](/docs/configuration)
- [Décorateurs](/docs/decorators)
- [Manifeste](/docs/manifest)
- [Codes d'erreur](/docs/errors)
