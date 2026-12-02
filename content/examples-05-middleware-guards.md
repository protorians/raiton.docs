---
title: "05 · Middleware & guards"
description: "Middleware global, middleware de contrôleur, guard nommé et état partagé dans context.state."
section: exemples
order: 15
since: "6.19"
---

Intercepter les requêtes, partager un état dans `context.state`, protéger un
contrôleur avec un middleware et une route avec un guard nommé.

:::note{title="Exemple source"}
[`05-middleware-guards`](https://github.com/protorians/raiton-examples/tree/main/examples/05-middleware-guards)
· port **5715** · préfixe `/api`
:::

## Lancer

```bash
bun run dev:middleware
```

## Routes

| Méthode | Chemin | Protection |
| --- | --- | --- |
| `GET` | `/api/public` | Aucune (middleware global uniquement) |
| `GET` | `/api/admin/profile` | `Authorization: Bearer …` |
| `GET` | `/api/admin/dashboard` | Token + rôle `admin` |

```bash
# Route publique, avec en-têtes x-request-id / x-response-time
curl -i http://localhost:5715/api/public

# Sans token → 401 UNAUTHORIZED
curl -i http://localhost:5715/api/admin/profile

# Membre → 200, mais dashboard → 403
curl -H 'authorization: Bearer demo' http://localhost:5715/api/admin/profile
curl -i -H 'authorization: Bearer demo' http://localhost:5715/api/admin/dashboard

# Administrateur → 200
curl -H 'authorization: Bearer demo' \
     -H 'x-user-role: admin' \
     http://localhost:5715/api/admin/dashboard
```

## Contrôleur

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
    return { message: "Bienvenue dans le tableau de bord", user: request.user }
  }
}
```

## Points clés

- `app.use(requestContext)` : middleware global qui écrit dans
  `context.state` puis ajoute des en-têtes après `await next()`.
- `@Middleware(demoAuth)` sur un contrôleur protège toutes ses routes.
- `@createGuardDecoration({name, handler})` sur une méthode : le handler
  renvoie `true` pour autoriser. Un refus lève une `HttpException`
  (`403 FORBIDDEN`) et arrête la chaîne.
- `context.state` transporte l'utilisateur résolu entre middleware, guard et
  handler.
- `registerGlobalMiddleware(app)` est partagé entre `main.ts` et les tests.

## Tests

```bash
bun run test
```

Les tests couvrent le parcours public, l'absence de token (`401`), le membre
authentifié (`200`), puis le guard administrateur (`403` / `200`).

## Voir aussi

- [Middleware et guards](/docs/middleware)
- [Réponses et erreurs](/docs/responses)
- [Tests](/docs/testing)
