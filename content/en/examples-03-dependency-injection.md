---
title: "03 · Dependency injection"
description: "Thin controller, business service, in-memory repository and audit service: a complete injection chain with singletons and lifecycle hooks."
section: exemples
order: 13
since: "6.19"
---

Thin controller, business service, in-memory repository and audit service: a
complete injection chain with singletons and lifecycle hooks.

:::note{title="Source example"}
[`03-dependency-injection`](https://github.com/protorians/raiton-examples/tree/main/examples/03-dependency-injection)
· port **5713** · prefix `/api`
:::

## Run

```bash
bun run dev:di
```

## Routes

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/tasks` | List tasks |
| `GET` | `/api/tasks/:id` | Detail or `404 TASK_NOT_FOUND` |
| `POST` | `/api/tasks` | Create (`201`) |
| `PATCH` | `/api/tasks/:id` | Partial update |
| `DELETE` | `/api/tasks/:id` | Delete (`204`) |
| `GET` | `/api/audit` | Latest recorded actions |

```bash
curl -X POST http://localhost:5713/api/tasks \
  -H 'content-type: application/json' \
  -d '{"title":"Write an example"}'
curl http://localhost:5713/api/tasks
curl http://localhost:5713/api/audit
```

## Controller

```ts
@Controllable("/tasks")
export class TasksController {
  constructor(@Inject(TasksService) private readonly tasks: TasksService) {}

  @Get("/")
  list() {
    return this.tasks.list()
  }

  @Get("/:id")
  getOne(@Param("id") id: string) {
    return this.translate(() => this.tasks.get(id))
  }
}
```

## Key points

- `@Injectable(SINGLETON)` on the repository, service and audit service.
- `@Inject(...)` in constructors (`TasksService`, `TasksController`).
- A complete chain: controller → service → repository + audit.
- The service throws a business error (`TaskNotFoundError`); the controller
  translates it into an `HttpException` with a stable code (`TASK_NOT_FOUND`).
- `onInit`, `onMount` and `onUnmount` hooks are executed by the container.
- `Injection` (`raiton/core`) resolves and inspects instances.

## Tests

```bash
bun run test
```

Tests resolve the singleton, check its identity, its mount state and the full
HTTP path. The repository is cleared before each test.

## See also

- [Dependency injection](/docs/injection)
- [Application and lifecycle](/docs/application)
- [Testing](/docs/testing)
