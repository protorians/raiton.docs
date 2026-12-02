---
title: "07 · Auth module"
description: "Module @raiton/auth : identité, sessions durables, organisations multi-tenant, RBAC et adaptateur mémoire."
section: exemples
order: 17
since: "6.19"
---

Intégration du module **`@raiton/auth`** : identité, sessions durables,
organisations multi-tenant et contrôle d'accès RBAC, montés par le pont de
package Raiton.

:::note{title="Exemple source"}
[`07-auth-module`](https://github.com/protorians/raiton-examples/tree/main/examples/07-auth-module)
· port **5717** · préfixe `/api`
:::

## Préparer l'environnement

```bash
cp .env.example .env
bun install
bun run dev:auth-module
```

Le secret `AUTH_ACCESS_TOKEN_SECRET` (32 caractères minimum) signe les access
tokens du module. Sans lui, `AuthPlugin` refuse de démarrer.

## Ce qui est monté

`source/main.ts` ne monte aucun contrôleur du module. Le `package.json` de
`@raiton/auth` déclare :

```json
"raiton": {
  "artifacts": "./source/artifacts.ts"
}
```

Le bridge Raiton découvre cet artefact et monte :

- `AuthPlugin` (idempotent) : noyau, vérificateurs `local` / `jwt` / `api-key`,
  événements et health-check ;
- les contrôleurs REST du module : `auth`, `organizations`, `access-control`,
  préférences, fédération et vie privée ;
- le scheduler de maintenance et les processeurs de files.

Les capacités actives sont déclarées dans `raiton-auth.config.json` :

```json
{
  "mode": "multi",
  "capabilities": ["identity", "organizations", "access-control"]
}
```

## Routes principales

| Méthode | Chemin | Politique |
| --- | --- | --- |
| `GET` | `/api/auth/health` | Publique |
| `POST` | `/api/auth/sign-up` | Publique |
| `POST` | `/api/auth/sign-in` | Publique |
| `POST` | `/api/auth/refresh` | Publique |
| `GET` | `/api/auth/me` | JWT |
| `GET` | `/api/auth/sessions` | JWT |
| `POST` | `/api/auth/logout` | JWT |
| `GET` | `/api/organizations` | JWT |
| `GET` | `/api/organizations/current` | JWT + `@Tenant()` |
| `GET` | `/api/organizations/current/members` | JWT + `@Tenant()` + `@Can("member", "read")` |
| `GET` | `/api/access-control/me/permissions` | JWT + `@Tenant()` |
| `GET` | `/api/workspace/context` | JWT + `@Tenant()` |
| `GET` | `/api/workspace/members` | JWT + `@Tenant()` + `@Can("member", "read")` |

## Parcours de démonstration

```bash
EMAIL="ada-$(date +%s)@example.com"

# 1. Inscription (crée l'organisation racine en mode multi)
curl -X POST http://localhost:5717/api/auth/sign-up \
  -H 'content-type: application/json' \
  -d "{\"email\":\"$EMAIL\",\"password\":\"Password1\"}"

# 2. Connexion : récupérer accessToken et refreshToken
curl -X POST http://localhost:5717/api/auth/sign-in \
  -H 'content-type: application/json' \
  -d "{\"identifier\":\"$EMAIL\",\"password\":\"Password1\"}"

TOKEN="…"   # accessToken renvoyé par sign-in

# 3. Profil, sessions, organisation courante et permissions
curl -H "authorization: Bearer $TOKEN" http://localhost:5717/api/auth/me
curl -H "authorization: Bearer $TOKEN" http://localhost:5717/api/organizations/current
curl -H "authorization: Bearer $TOKEN" http://localhost:5717/api/access-control/me/permissions
```

Un `x-organization-id` inconnu (ou dont l'utilisateur n'est pas membre) renvoie
`403 AUTH_TENANT_FORBIDDEN`. Le tenant est toujours revérifié côté serveur.

## Contrôleur applicatif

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

## CLI du module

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

Avec l'adaptateur mémoire, `auth doctor` renvoie `degraded` : les vérifications
runtime passent, mais aucun manifeste de persistance n'existe et les files
restent désactivées (`fallback: "sync"`). C'est attendu pour un exemple.

## Notes

- Le module est consommé **en local** (`file:` vers le dépôt voisin
  `raiton-auth`) pour tester avant publication npm. Quand `@raiton/auth` sera
  publié, remplacez la dépendance par `"^0.1.0"` puis relancez `bun install`.
- `bun raiton build` reste bloqué tant que le module est consommé en TypeScript
  depuis `node_modules` (esbuild n'applique pas `experimentalDecorators` à ces
  fichiers). `dev` et `test` fonctionnent.

## Tests

```bash
bun run test:auth-module
```

Les tests créent un noyau mémoire, enregistrent les vérificateurs du module dans
`AuthManager`, compilent les contrôleurs et vérifient health public, `401`,
inscription/connexion, profil, sessions, organisation courante, contexte
tenant, permissions RBAC, refus d'un tenant étranger et jeton invalide.

## Voir aussi

- [Artifact bridge](/docs/artifact-bridge)
- [Authentification Passport](/docs/authentication)
- [Configuration](/docs/configuration)
