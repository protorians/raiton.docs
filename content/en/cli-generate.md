---
title: "raiton generate"
description: "Generate controllers, services, repositories, DTOs, MCP tools, events, subscribers, plugins, commands, tests, resources and ORM kits."
section: cli
order: 42
since: "6.9"
---

`raiton generate` creates an artifact in the project structure.

```bash
bun raiton generate <type> <name>
# or, guided in a terminal
bun raiton generate
```

| Type | Generated file |
|---|---|
| `controller` | `*.controller.ts` |
| `service` | `*.service.ts` |
| `repository` | `*.repository.ts` |
| `dto` | `*.dto.ts` |
| `mcp-tool` | `*.mcp.ts` |
| `event` | `*.event.ts` |
| `subscriber` | `*.subscriber.ts` |
| `plugin` | `*.plugin.ts` |
| `command` | `.raiton/cli/commands/*.command.ts` |
| `test` | `*.test.ts` |
| `resource` | Controller + service + repository + DTO + test |

ORM integration generators use a dedicated syntax:

```bash
bun raiton generate orm:<orm> <directory>
```

| Generator | Kit |
|---|---|
| `orm:prisma` | Prisma |
| `orm:drizzle` | Drizzle |
| `orm:typeorm` | TypeORM |
| `orm:kysely` | Kysely |
| `orm:sequelize` | Sequelize |

See [ORM and persistence](/docs/orm) for generated files and usage.

## Examples

```bash
bun raiton generate controller users
bun raiton generate service billing
bun raiton generate mcp-tool payments
bun raiton generate event user.created
bun raiton generate subscriber user-events
bun raiton generate plugin audit
bun raiton generate command seed
bun raiton generate resource invoices
bun raiton generate orm:prisma source/database
```

For `resource`, files are created in conventional directories:

```text
source/
├── controllers/invoices.controller.ts
├── services/invoices.service.ts
├── repositories/invoices.repository.ts
├── dtos/create-invoice.dto.ts
└── tests/invoices.test.ts
```

For `command`, the skeleton is versioned with the application:

```text
.raiton/cli/commands/seed.command.ts
```

For `event`, the TypeBox contract is created in `source/events/`; for
`subscriber`, the subscriber is created in `source/subscribers/`.

## Options

| Option | Role |
|---|---|
| `--dry-run` | Print the plan without writing |
| `--force` | Overwrite an existing file without confirmation |
| `--json` | Machine output |

```bash
bun raiton generate resource users --dry-run
bun raiton generate resource users --force
bun raiton generate orm:drizzle source/database --dry-run --json
```

The generator follows the configured `rootDir`: a path starting with `source/`
is moved under the effective root. An ORM generator rejects an absolute path or
one that leaves the project.

## Interactive mode

Since 6.19, `raiton generate` without a type offers the artifacts and
`orm:<orm>` generators, then prompts for:

- the artifact name;
- or the target directory for an ORM generator (defaults to
  `source/database`).

If files already exist, the CLI asks for confirmation before overwriting them;
`--force` writes directly and `--dry-run` prints the plan. When declined, no
file is written.

Prompts are disabled with `--json`, `--yes`, `CI=true`,
`RAITON_NO_INTERACTIVE=1` or `RAITON_NO_TTY=1`. See
[Interactive mode and animations](/docs/cli-interactive).

## What a generated controller contains

```ts
import { Controllable, Get } from "raiton/framework"

@Controllable("/users")
export class UsersController {
  @Get("/")
  list() {
    return []
  }
}
```

The generator adapts the prefix, class name and imports to the requested type.
It does not guess your business rules: generated code is a starting point, not a
complete implementation.

## In CI

```bash
bun raiton generate resource invoices --dry-run --json
```

Check the plan before writing to a shared repository.

## Best practices

- Generate when creating a domain, not for every field.
- Rename files before versioning them if the name does not match the domain.
- Complete the input and output contract immediately.
- Add the test before the business logic.
- Version generated CLI commands (`.raiton/cli/`).

## See also

- [Project structure](/docs/project-structure)
- [Contracts](/docs/contracts)
- [ORM and persistence](/docs/orm)
- [Custom commands](/docs/cli-commands)
- [Testing](/docs/testing)
