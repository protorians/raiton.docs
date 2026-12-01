---
title: "ORM and persistence"
description: "Generate a Prisma, Drizzle, TypeORM, Kysely or Sequelize integration kit with a provider, generic repository and transactional service."
section: fonctionnalites
order: 39
since: "6.14"
---

Raiton does not ship an embedded ORM: the framework stays agnostic and delegates
persistence to the tool chosen by the application. To avoid rewriting the same
wiring, the CLI generates an integration kit ready to adapt.

## Declare the project ORM

`raiton.config.ts` can carry the persistence choice so the CLI, manifest and
project tools share the same value:

```typescript
export default {
  rootDir: "./source",
  orm: "prisma",
}
```

The detailed form also documents the directory and connection driver:

```typescript
export default {
  rootDir: "./source",
  orm: {
    type: "prisma",
    directory: "source/database",
    token: "prisma",
    connectionStringEnv: "DATABASE_URL",
  },
}
```

`RaitonConfig.getOrm()` returns the resolved configuration (`type`,
`directory`, `token`, `connectionStringEnv`) with defaults. An unknown ORM, an
object without `type` or an absolute/out-of-project directory blocks startup.
The framework does not load the ORM for you: generation stays explicit with
`raiton generate orm:<orm> <directory>`.

## Generate a kit

```bash
bun raiton generate orm:prisma source/database
bun raiton generate orm:drizzle source/database
bun raiton generate orm:typeorm source/database
bun raiton generate orm:kysely source/database
bun raiton generate orm:sequelize source/database
```

The second argument is a **relative directory path** in the project. It cannot
be absolute, climb with `..` or leave the project root.

| Option | Effect |
|---|---|
| `--dry-run` | Print the file plan without writing |
| `--force` | Explicitly overwrite existing files |
| `--json` | Emit a single JSON document on `stdout` |

```bash
bun raiton generate orm:prisma source/database --dry-run
bun raiton generate orm:prisma source/database --force
bun raiton generate orm:drizzle source/database --json
```

## Generated files

For `raiton generate orm:prisma source/database`:

```text
source/database/
├── prisma.provider.ts     # connection registered in the container
├── prisma.repository.ts   # generic repository to extend per model
├── prisma.service.ts      # client, ping and transaction helper
└── index.ts               # re-exports
```

The `index.ts` file lets you import the whole kit:

```ts
import { PrismaProvider, PrismaRepository, PrismaService } from "../database"
```

When `rootDir` is configured, a path starting with `source/` is moved under the
effective root, like other Raiton generators.

## Supported ORMs

| Generator | Package to install | Generated connection |
|---|---|---|
| `orm:prisma` | `@prisma/client` | `PrismaClient` under the `prisma` token |
| `orm:drizzle` | `drizzle-orm`, `drizzle-kit` | Bun SQL driver under the `drizzle` token |
| `orm:typeorm` | `typeorm`, SQL driver | `DataSource` under the `typeorm` token |
| `orm:kysely` | `kysely`, `pg` | PostgreSQL `Kysely` under the `kysely` token |
| `orm:sequelize` | `sequelize`, SQL driver | `Sequelize` under the `sequelize` token |

The generated Drizzle provider targets Bun (`bun:sql`). For Node.js, replace the
driver with `drizzle-orm/node-postgres` or another driver while keeping the
`drizzle` token.

## Use the kit

Each kit exposes three pieces:

1. **Provider** — a singleton connection registered in the Raiton container.
2. **Repository** — a generic abstract class (`DelegateRepository`) with
   `list`, `find`, `create`, `update`, `remove` and `count`.
3. **Service** — client access, `ping()` for health checks and a transaction
   helper.

### Prisma

```ts
import { Injectable } from "raiton/framework"
import type { User } from "@prisma/client"
import { PrismaProvider, PrismaRepository } from "../database"

@Injectable()
export class UsersRepository extends PrismaRepository<User> {
  protected readonly delegate = this.prisma.user

  constructor(private readonly prisma: PrismaProvider) {
    super()
  }
}
```

### Drizzle

```ts
import { Injectable } from "raiton/framework"
import { users } from "../schema"
import { DrizzleProvider, DrizzleRepository } from "../database"

@Injectable()
export class UsersRepository extends DrizzleRepository<typeof users, User> {
  protected readonly database = this.drizzle.database
  protected readonly table = users

  constructor(private readonly drizzle: DrizzleProvider) {
    super()
  }
}
```

### TypeORM

```ts
import { Injectable } from "raiton/framework"
import { User } from "../entities/user.entity"
import { TypeOrmProvider, TypeOrmRepository } from "../database"

@Injectable()
export class UsersRepository extends TypeOrmRepository<User> {
  protected readonly dataSource = this.provider.dataSource
  protected readonly entity = User

  constructor(private readonly provider: TypeOrmProvider) {
    super()
  }
}
```

### Kysely

```ts
import { Injectable } from "raiton/framework"
import type { DatabaseSchema } from "../database"
import { KyselyProvider, KyselyRepository } from "../database"

@Injectable()
export class UsersRepository extends KyselyRepository<DatabaseSchema, "users"> {
  protected readonly database = this.provider.database
  protected readonly table = "users" as const

  constructor(private readonly provider: KyselyProvider) {
    super()
  }
}
```

### Sequelize

```ts
import { Injectable } from "raiton/framework"
import { User } from "../models/user.model"
import { SequelizeRepository } from "../database"

@Injectable()
export class UsersRepository extends SequelizeRepository<User> {
  protected readonly entity = User
}
```

## Transactions and health checks

Generated services expose a transaction and a connection check:

```ts
import { Inject, Injectable } from "raiton/framework"
import { PrismaService } from "../database"

@Injectable()
export class UsersService {
  constructor(@Inject(PrismaService) private readonly database: PrismaService) {}

  createUser(data: { name: string }) {
    return this.database.transaction(async (tx) => {
      return tx.user.create({ data })
    })
  }
}
```

Wire `ping()` into health checks:

```ts
import { HealthCheckManager, Injection } from "raiton/framework"
import { PrismaService } from "./database"

const database = Injection.resolve(PrismaService)

HealthCheckManager.configure({
  checks: [
    {
      name: "database",
      check: async () => {
        await database.ping()
        return { status: "healthy" as const }
      },
    },
  ],
})
```

The kit integrates with [events](/docs/events-reliability): the
`OutboxStoreInterface` adapter is written in the same transaction as the
business data.

## What the generator does not do

- it creates no models, entities or migrations: those remain ORM-specific;
- it does not generate a concrete repository per domain, only the base class to
  extend;
- it does not add an outbox adapter: the SQL/ORM implementation is yours;
- it installs no dependency and does not modify `package.json`.

## See also

- [`raiton generate`](/docs/cli-generate)
- [Dependency injection](/docs/injection)
- [Health checks](/docs/health-checks)
- [Event reliability](/docs/events-reliability)
