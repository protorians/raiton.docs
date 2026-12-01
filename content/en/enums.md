---
title: "Enums"
description: "Reference for Raiton enums: HTTP statuses, methods, parameters, runtimes, encryption, CSRF, scheduler, timestamps and IPC messages."
section: reference
order: 57
since: "6.0"
---

Raiton enums are exported by `raiton/framework`, from the
`source/framework/enums/` directory. They replace magic values with typed,
autocompleted identifiers.

```ts
import {
  HttpStatus,
  HttpMethod,
  Parametrable,
  RuntimeType,
  HashAlgoEnum,
  PasswordAlgoEnum,
  CipherAlgoEnum,
  CSRFModeEnum,
  TaskTriggerEnum,
  TaskStatusEnum,
  TaskPriorityEnum,
  TimestampEnum,
  EventMessageEnum,
} from "raiton/framework"
```

## Overview

| Enum | Main use |
|---|---|
| [`HttpStatus`](#httpstatus) | HTTP status codes |
| [`HttpMethod`](#httpmethod) | HTTP verbs |
| [`Parametrable`](#parametrable) | Parameter source extracted by route decorators |
| [`RuntimeType`](#runtimetype) | Execution runtime (Bun, Node, Deno) |
| [`HashAlgoEnum`](#hashalgoenum) | Hashing and derivation algorithms |
| [`PasswordAlgoEnum`](#passwordalgoenum) | Password hashing algorithms |
| [`CipherAlgoEnum`](#cipheralgoenum) | Symmetric encryption algorithms |
| [`CSRFModeEnum`](#csrfmodeenum) | CSRF protection strategies |
| [`TaskTriggerEnum`](#tasktriggerenum) | Trigger of a scheduled task |
| [`TaskStatusEnum`](#taskstatusenum) | Task states |
| [`TaskPriorityEnum`](#taskpriorityenum) | Queue priorities |
| [`TimestampEnum`](#timestampenum) | Date and time formats |
| [`EventMessageEnum`](#eventmessageenum) | Internal thread IPC messages |

## `HttpStatus`

A **numeric** enum of HTTP status codes. Use it wherever the framework expects a
status: `RaitonResponses`, `HttpException`, `reply.status()`, cache or health
check options.

```ts
import { HttpException, HttpStatus, RaitonResponses } from "raiton/framework"

return RaitonResponses("User created", user, HttpStatus.CREATED)

throw new HttpException("User not found", HttpStatus.NOT_FOUND)
```

### 1xx — Informational

| Member | Code | Meaning |
|---|---:|---|
| `CONTINUE` | 100 | Continue |
| `SWITCHING_PROTOCOLS` | 101 | Switching protocols |
| `PROCESSING` | 102 | Processing |
| `EARLY_HINTS` | 103 | Early hints |

### 2xx — Success

| Member | Code | Meaning |
|---|---:|---|
| `OK` | 200 | OK |
| `CREATED` | 201 | Created |
| `ACCEPTED` | 202 | Accepted |
| `NON_AUTHORITATIVE_INFORMATION` | 203 | Non-authoritative information |
| `NO_CONTENT` | 204 | No content |
| `RESET_CONTENT` | 205 | Reset content |
| `PARTIAL_CONTENT` | 206 | Partial content |
| `MULTI_STATUS` | 207 | Multi-status |
| `ALREADY_REPORTED` | 208 | Already reported |
| `IM_USED` | 226 | IM used |

### 3xx — Redirection

| Member | Code | Meaning |
|---|---:|---|
| `MULTIPLE_CHOICES` | 300 | Multiple choices |
| `MOVED_PERMANENTLY` | 301 | Moved permanently |
| `FOUND` | 302 | Found |
| `SEE_OTHER` | 303 | See other |
| `NOT_MODIFIED` | 304 | Not modified |
| `USE_PROXY` | 305 | Use proxy |
| `TEMPORARY_REDIRECT` | 307 | Temporary redirect |
| `PERMANENT_REDIRECT` | 308 | Permanent redirect |

### 4xx — Client errors

| Member | Code | Meaning |
|---|---:|---|
| `BAD_REQUEST` | 400 | Bad request |
| `UNAUTHORIZED` | 401 | Unauthorized |
| `PAYMENT_REQUIRED` | 402 | Payment required |
| `FORBIDDEN` | 403 | Forbidden |
| `NOT_FOUND` | 404 | Not found |
| `METHOD_NOT_ALLOWED` | 405 | Method not allowed |
| `NOT_ACCEPTABLE` | 406 | Not acceptable |
| `PROXY_AUTHENTICATION_REQUIRED` | 407 | Proxy authentication required |
| `REQUEST_TIMEOUT` | 408 | Request timeout |
| `CONFLICT` | 409 | Conflict |
| `GONE` | 410 | Gone |
| `LENGTH_REQUIRED` | 411 | Length required |
| `PRECONDITION_FAILED` | 412 | Precondition failed |
| `PAYLOAD_TOO_LARGE` | 413 | Payload too large |
| `URI_TOO_LONG` | 414 | URI too long |
| `UNSUPPORTED_MEDIA_TYPE` | 415 | Unsupported media type |
| `RANGE_NOT_SATISFIABLE` | 416 | Range not satisfiable |
| `EXPECTATION_FAILED` | 417 | Expectation failed |
| `IM_A_TEAPOT` | 418 | I'm a teapot |
| `MISDIRECTED_REQUEST` | 421 | Misdirected request |
| `UNPROCESSABLE_ENTITY` | 422 | Unprocessable entity |
| `LOCKED` | 423 | Locked |
| `FAILED_DEPENDENCY` | 424 | Failed dependency |
| `TOO_EARLY` | 425 | Too early |
| `UPGRADE_REQUIRED` | 426 | Upgrade required |
| `PRECONDITION_REQUIRED` | 428 | Precondition required |
| `TOO_MANY_REQUESTS` | 429 | Too many requests |
| `REQUEST_HEADER_FIELDS_TOO_LARGE` | 431 | Request header fields too large |
| `UNAVAILABLE_FOR_LEGAL_REASONS` | 451 | Unavailable for legal reasons |

### 5xx — Server errors

| Member | Code | Meaning |
|---|---:|---|
| `INTERNAL_SERVER_ERROR` | 500 | Internal server error |
| `NOT_IMPLEMENTED` | 501 | Not implemented |
| `BAD_GATEWAY` | 502 | Bad gateway |
| `SERVICE_UNAVAILABLE` | 503 | Service unavailable |
| `GATEWAY_TIMEOUT` | 504 | Gateway timeout |
| `HTTP_VERSION_NOT_SUPPORTED` | 505 | HTTP version not supported |
| `VARIANT_ALSO_NEGOTIATES` | 506 | Variant also negotiates |
| `INSUFFICIENT_STORAGE` | 507 | Insufficient storage |
| `LOOP_DETECTED` | 508 | Loop detected |
| `NOT_EXTENDED` | 510 | Not extended |
| `NETWORK_AUTHENTICATION_REQUIRED` | 511 | Network authentication required |

## `HttpMethod`

HTTP verbs used by the router and route registration helpers.

| Member | Value |
|---|---|
| `GET` | `"GET"` |
| `POST` | `"POST"` |
| `PUT` | `"PUT"` |
| `DELETE` | `"DELETE"` |
| `PATCH` | `"PATCH"` |
| `OPTIONS` | `"OPTIONS"` |
| `HEAD` | `"HEAD"` |
| `TRACE` | `"TRACE"` |

The `@Get`, `@Post`, `@Put`, `@Patch` and `@Delete` decorators rely on these
values.

```ts
import { Application } from "raiton/core"
import { HttpMethod } from "raiton/framework"

const app = new Application({ port: 3000 })

app.route(HttpMethod.GET, "/health", () => ({ status: "ok" }))
```

## `Parametrable`

Parameter source used by parameter decorators. This enum is mostly useful when
inspecting route metadata; in application code, use the matching decorators.

| Member | Value | Associated decorator |
|---|---|---|
| `PARAM` | `"param"` | `@Param("id")` |
| `BODY` | `"body"` | `@Body()` |
| `QUERY` | `"query"` | `@Query("page")` |
| `HEADER` | `"header"` | `@Headers("authorization")` |
| `COOKIE` | `"cookie"` | `@Cookie("locale")` |
| `REQ` | `"req"` | `@Req()` |
| `REPLY` | `"reply"` | `@Reply()` |
| `UPLOAD_FILE` | `"upload"` | `@UploadedFile()` |
| `CUSTOM` | `"custom"` | Reserved for parameters computed from internal metadata |

```ts
import { Body, Controllable, Get, Param, Query } from "raiton/framework"

@Controllable("/users")
export class UsersController {
  @Get("/:id")
  show(@Param("id") id: string, @Query("expand") expand?: string) {
    return { id, expand }
  }

  @Get("/search")
  search(@Query("q") q: string, @Body() filters: Record<string, unknown>) {
    return { q, filters }
  }
}
```

:::note
`UPLOAD_FILE` is `"upload"`, not `"upload_file"`. The corresponding metadata is
described in the [constants reference](/docs/constants).
:::

## `RuntimeType`

Runtime used to serve the application. `RaitonThread.setup()` automatically
detects Bun, then Deno, then Node when no value is provided.

| Member | Value | Runtime |
|---|---|---|
| `Node` | `"node"` | Node.js (`node:http`) |
| `Deno` | `"deno"` | Deno (`Deno.serve`) |
| `Bun` | `"bun"` | Bun (`Bun.serve`) |

```ts
import { RuntimeType } from "raiton/framework"
import type { ThreadInterface } from "raiton/types"

export default async (thread: ThreadInterface) => {
  return await thread
    .setup({ application: app, runtime: RuntimeType.Bun })
    .run()
}
```

See [Runtimes](/docs/runtimes) for adapter selection and behavior.

## `HashAlgoEnum`

Algorithms accepted by `Encryption` to hash or derive a value.

| Member | Algorithm | Output |
|---|---|---|
| `SHA256` | SHA-256 | Hexadecimal |
| `SHA512` | SHA-512 | Hexadecimal |
| `MD5` | MD5 | Hexadecimal — **obsolete, do not use for security** |
| `RIPEMD160` | RIPEMD-160 | Hexadecimal |
| `BLAKE2B` | BLAKE2b-512 | Hexadecimal |
| `SHA3_256` | SHA3-256 | Hexadecimal |
| `SHA3_512` | SHA3-512 | Hexadecimal |
| `PBKDF2` | PBKDF2 | Prefixed string `pbkdf2$...` |
| `SCRYPT` | scrypt | Prefixed string `scrypt$...` |
| `ARGON2ID` | Argon2id | Argon2 hash |
| `BCRYPT` | bcrypt | bcrypt hash |

```ts
import { Encryption, HashAlgoEnum } from "raiton/framework"

const sha = new Encryption(HashAlgoEnum.SHA256)
const digest = await sha.make("deterministic-value")

const hasher = new Encryption(HashAlgoEnum.ARGON2ID)
const passwordHash = await hasher.make("secret")
const valid = await hasher.checkPassword(passwordHash as string, "secret")
```

`ARGON2ID` and `BCRYPT` delegate to the optional `argon2` and `bcrypt` packages.
Install the one you use (`bun add argon2` or `bun add bcrypt`).

## `PasswordAlgoEnum`

Subset of algorithms suited to passwords.

| Member | Value | Note |
|---|---|---|
| `ARGON2ID` | `"ARGON2ID"` | Recommended |
| `BCRYPT` | `"BCRYPT"` | Proven alternative |

```ts
import { Encryption, PasswordAlgoEnum } from "raiton/framework"

const hasher = new Encryption(PasswordAlgoEnum.ARGON2ID)
```

`SCRYPT` is intentionally absent from this enum in the current version, even
though it remains available through `HashAlgoEnum.SCRYPT` for derivation.

See [Encryption and passwords](/docs/encryption).

## `CipherAlgoEnum`

Symmetric encryption algorithm identifiers.

| Member | Value |
|---|---|
| `AES_256_CBC` | `"AES-256-CBC"` |

This enum is exposed as a stable reference, but no symmetric encryption helper in
the framework currently uses it. To encrypt data, use your runtime crypto API or
a dedicated library.

## `CSRFModeEnum`

Strategies provided by `Security.csrf()` and `@CsrfGuard()`.

| Member | Value | Behavior |
|---|---|---|
| `DOUBLE_SUBMIT` | `"double-submit"` | Signed token, no server state (default mode) |
| `SYNCHRONIZER` | `"synchronizer"` | Random token stored server-side with a TTL |

```ts
import { CSRFModeEnum, Security } from "raiton/framework"

app.register(Security.csrf({
  mode: CSRFModeEnum.DOUBLE_SUBMIT,
  secret: process.env.CSRF_SECRET!,
}))
```

See [Security](/docs/security) for details on both modes.

## `TaskTriggerEnum`

Trigger of a scheduled task. Values match the `TaskTriggerType` type and the
`trigger` field of `TaskContextInterface`.

| Member | Value | Trigger |
|---|---|---|
| `Cron` | `"cron"` | Cron expression (`@Cron`) |
| `Interval` | `"interval"` | Regular interval (`@Every`) |
| `Timeout` | `"timeout"` | Single delayed run (`@Timeout`) |
| `Task` | `"task"` | Named task run on demand (`@Task`) |

```ts
import { TaskTriggerEnum } from "raiton/framework"
import type { TaskContextInterface } from "raiton/types"

async function run(ctx: TaskContextInterface) {
  if (ctx.trigger === TaskTriggerEnum.Cron) {
    // cron-scheduled run
  }
}
```

See [Scheduler and queues](/docs/scheduler).

## `TaskStatusEnum`

Possible task states, aligned with the `TaskStatus` type. They are useful for
logging, metrics or storing a job state in a queue backend.

| Member | Value |
|---|---|
| `Pending` | `"pending"` |
| `Running` | `"running"` |
| `Completed` | `"completed"` |
| `Failed` | `"failed"` |
| `Cancelled` | `"cancelled"` |
| `TimedOut` | `"timed-out"` |

## `TaskPriorityEnum`

Priorities accepted by task and enqueue options, aligned with the `TaskPriority`
type.

| Member | Value |
|---|---|
| `Lowest` | `"lowest"` |
| `Low` | `"low"` |
| `Normal` | `"normal"` |
| `High` | `"high"` |
| `Highest` | `"highest"` |

```ts
import { SchedulerManager } from "raiton/core"
import { TaskPriorityEnum } from "raiton/framework"

await SchedulerManager.current.enqueue(
  "email:welcome",
  { to: "a@b.c" },
  { priority: TaskPriorityEnum.High },
)
```

The default priority is `"normal"`.

## `TimestampEnum`

Date and time formats exposed as reusable constants.

| Member | Format | Example |
|---|---|---|
| `HH_MM_SS` | `"HH:mm:ss"` | `14:05:09` |
| `HH_MM_SS_SSS` | `"HH:mm:ss.SSS"` | `14:05:09.123` |
| `DD_MM_YYYY_HH_MM_SS` | `"DD/MM/YYYY HH:mm:ss"` | `28/11/2026 14:05:09` |
| `DD_MM_YYYY_HH_MM_SS_SSS` | `"DD/MM/YYYY HH:mm:ss.SSS"` | `28/11/2026 14:05:09.123` |

```ts
import { TimestampEnum } from "raiton/framework"

const format = TimestampEnum.DD_MM_YYYY_HH_MM_SS
// Pass it to your date formatting utility.
```

The framework does not format these values automatically: they are reference
constants for logs, reports or integrations.

## `EventMessageEnum`

Internal IPC messages used by the thread and development mode.

| Member | Value | Use |
|---|---|---|
| `RESTART` | `":restart"` | Process restart request |
| `STOP` | `":stop"` | Reserved for the internal protocol |

`RaitonThread.restart()` sends `RESTART` to the parent process when the runtime
allows it. These values are not part of the application API: do not use them as
business messages.

## Best practices

- prefer the enum over string literals in application code
- use `HttpStatus` instead of a bare number
- use `PasswordAlgoEnum.ARGON2ID` for passwords
- do not rely on `MD5` or fast hash algorithms to store secrets
- for tasks, keep the same values as the `TaskTriggerType`, `TaskStatus` and
  `TaskPriority` types

## See also

- [Constants](/docs/constants) — metadata keys and system constants
- [Types](/docs/types) — related interfaces and aliases
- [Decorators](/docs/decorators) — decorators that consume these values
- [Encryption and passwords](/docs/encryption)
- [Scheduler and queues](/docs/scheduler)
- [Security](/docs/security)
