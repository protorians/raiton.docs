---
title: "02 · Routing"
description: "Paramètres d'URL, query string, corps de requête, méthodes HTTP, statuts et routes manuelles."
section: exemples
order: 12
since: "6.19"
---

Tour d'horizon du routeur Raiton : paramètres d'URL, query string, corps de
requête, méthodes HTTP, statuts et routes manuelles.

:::note{title="Exemple source"}
[`02-routing`](https://github.com/protorians/raiton-examples/tree/main/examples/02-routing)
· port **5712** · préfixe `/api`
:::

## Lancer

```bash
bun run dev:routing
```

## Routes

| Méthode | Chemin | Description |
| --- | --- | --- |
| `GET` | `/api/catalog?page=1&limit=10` | Liste paginée |
| `GET` | `/api/catalog/:id` | Détail ou `404 ARTICLE_NOT_FOUND` |
| `POST` | `/api/catalog` | Création, réponse `201` |
| `PATCH` | `/api/catalog/:id` | Mise à jour partielle |
| `DELETE` | `/api/catalog/:id` | Suppression, réponse `204` |
| `GET` | `/api/time` | Route manuelle |
| `GET` | `/api/echo/:id?lang=fr` | Contexte brut (params + query) |

```bash
curl 'http://localhost:5712/api/catalog?page=2&limit=2'
curl http://localhost:5712/api/catalog/4
curl -X POST http://localhost:5712/api/catalog \
  -H 'content-type: application/json' \
  -d '{"title":"Station d’accueil","category":"connectique"}'
curl -i -X DELETE http://localhost:5712/api/catalog/2
```

## Contrôleur

```ts
@Controllable("/catalog")
export class CatalogController {
  @Get("/")
  list(@Query("page") page?: string, @Query("limit") limit?: string) {
    // pagination en mémoire
  }

  @Post("/")
  create(@Body() body: CreateItemBody) {
    if (!body?.title?.trim()) {
      throw new HttpException("Le titre est obligatoire", 400, "TITLE_REQUIRED")
    }
    return { statusCode: HttpStatus.CREATED, data: item }
  }
}
```

## Points clés

- `@Param`, `@Query` et `@Body` pour lire les entrées.
- `HttpException` avec un code métier (`ARTICLE_NOT_FOUND`) et le statut HTTP
  réel.
- Un objet retourné avec `statusCode: 201` ou `204` pilote le statut de la
  réponse.
- `app.get(...)` et accès direct à `context.params` / `context.req.query`.
- Une instance de contrôleur par application ; l'état est en mémoire.

## Tests

```bash
bun run test
```

Les tests créent une `Application` neuve par scénario : ils ne dépendent ni du
port ni de l'ordre d'exécution.

## Voir aussi

- [Routage et contrôleurs](/docs/routing)
- [Paramètres et contexte](/docs/parameters)
- [Réponses et erreurs](/docs/responses)
- [Tests](/docs/testing)
