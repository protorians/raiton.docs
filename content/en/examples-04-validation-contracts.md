---
title: "04 · Validation & contracts"
description: "Schema-first validation with TypeBox, input and output contracts, OpenAPI examples and stable errors."
section: exemples
order: 14
since: "6.19"
---

**Schema-first** validation with the TypeBox facade from `raiton/contracts`. The
same schema produces the TypeScript type, runtime validation, OpenAPI
documentation and invocable examples.

:::note{title="Source example"}
[`04-validation-contracts`](https://github.com/protorians/raiton-examples/tree/main/examples/04-validation-contracts)
· port **5714** · prefix `/api`
:::

## Run

```bash
bun run dev:contracts
```

## Routes

| Method | Path | Input contract | Output contract |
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

# Rejected before the handler
curl -i -X POST http://localhost:5714/api/users \
  -H 'content-type: application/json' \
  -d '{"email":"invalid","name":"A"}'
```

## Controller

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

## Key points

- `t.object`, `t.string({format: "email"})`, `t.integer({minimum: 18})`,
  `t.union`, `t.array` and `t.optional`.
- `Infer<typeof Schema>` derives TypeScript types.
- `@Input(schema)` validates the body; `@Input({params, body})` validates
  multiple parts with prefixed paths (`params.id`).
- `@Output(schema)` documents and verifies the output.
- `@Example(...)` publishes an example usable by `bun raiton verify`.
- `validateContract` tests a schema without HTTP.

## Stable error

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

## Useful commands

```bash
bun run test
bun run verify            # uses the declared @Example entries
bun raiton openapi export --out openapi.json
```

## See also

- [Schema-first contracts](/docs/contracts)
- [Validation and DTOs](/docs/validation)
- [OpenAPI](/docs/openapi)
- [Error codes](/docs/errors)
