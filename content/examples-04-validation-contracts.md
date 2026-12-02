---
title: "04 · Validation & contrats"
description: "Validation schema-first avec TypeBox, contrats d'entrée et de sortie, exemples OpenAPI et erreurs stables."
section: exemples
order: 14
since: "6.19"
---

Validation **schema-first** avec la façade TypeBox de `raiton/contracts`. Le même
schéma produit le type TypeScript, la validation runtime, la documentation
OpenAPI et les exemples invocables.

:::note{title="Exemple source"}
[`04-validation-contracts`](https://github.com/protorians/raiton-examples/tree/main/examples/04-validation-contracts)
· port **5714** · préfixe `/api`
:::

## Lancer

```bash
bun run dev:contracts
```

## Routes

| Méthode | Chemin | Contrat d'entrée | Contrat de sortie |
| --- | --- | --- | --- |
| `GET` | `/api/users` | — | `User[]` |
| `GET` | `/api/users/:id` | `params.id` UUID | `User` |
| `POST` | `/api/users` | `CreateUserSchema` | `User` (`201`) |
| `PATCH` | `/api/users/:id` | `params.id` + `UpdateUserSchema` | `User` |

```bash
curl http://localhost:5714/api/users

curl -X POST http://localhost:5714/api/users \
  -H 'content-type: application/json' \
  -d '{"email":"grace@example.com","name":"Grace Hopper","age":30}'

# Requête refusée avant le handler
curl -i -X POST http://localhost:5714/api/users \
  -H 'content-type: application/json' \
  -d '{"email":"invalide","name":"A"}'
```

## Contrôleur

```ts
@Controllable("/users")
export class UsersController {
  @Post("/")
  @Input(CreateUserSchema)
  @Output(UserSchema)
  @Example({
    name: "create",
    body: { email: "grace@example.com", name: "Grace Hopper", age: 30 },
    expectedStatus: 201,
  })
  create(@Body() input: CreateUser) {
    return { statusCode: HttpStatus.CREATED, data: user }
  }
}
```

## Points clés

- `t.object`, `t.string({format: "email"})`, `t.integer({minimum: 18})`,
  `t.union`, `t.array` et `t.optional`.
- `Infer<typeof Schema>` déduit les types TypeScript.
- `@Input(schema)` valide le corps ; `@Input({params, body})` valide plusieurs
  parties avec des chemins préfixés (`params.id`).
- `@Output(schema)` documente et vérifie la sortie.
- `@Example(...)` publie un exemple utilisable par `bun raiton verify`.
- `validateContract` teste un schéma sans passer par HTTP.

## Erreur stable

```json
{
  "error": true,
  "code": "VALIDATION_ERROR",
  "message": "Invalid request",
  "statusCode": 400,
  "details": [
    { "path": "email", "code": "invalid_format", "message": "…" }
  ]
}
```

## Commandes utiles

```bash
bun run test
bun run verify            # utilise les @Example déclarés
bun raiton openapi export --out openapi.json
```

## Voir aussi

- [Contrats schema-first](/docs/contracts)
- [Validation et DTO](/docs/validation)
- [OpenAPI](/docs/openapi)
- [Codes d'erreur](/docs/errors)
