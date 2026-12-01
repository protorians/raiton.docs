---
title: "raiton events"
description: "Inspect, publish, tail and operate events: catalog, graph, tail, DLQ, check and AsyncAPI."
section: cli
order: 47
since: "6.13"
---

`raiton events` groups the [event runtime](/docs/events) commands. They load the
project like other inventory commands and do not start a persistent consumer.

Since 6.19, `events inspect` offers declared contracts, `events publish` prompts
for the payload when missing, `events check` prompts for the baseline and
`events asyncapi` confirms before overwriting a file. `events dlq purge` asks
for explicit confirmation.

```bash
bun raiton events --help
```

## `events list`

```bash
bun raiton events list
bun raiton events list --transport redis
bun raiton events list --json
```

Lists contracts, subscribers and transports. `--transport` filters subscribers
and transports by name.

```json
{
  "schemaVersion": "1.0.0",
  "contracts": [
    {
      "name": "user.created",
      "version": 1,
      "file": "source/events/user-created.event.ts",
      "line": 5,
      "origin": "scan"
    }
  ],
  "subscribers": [
    {
      "name": "user-events",
      "events": ["user.created@1"],
      "transport": "memory",
      "queue": "user-events",
      "concurrency": 1,
      "retries": 3,
      "dlq": true,
      "idempotency": false
    }
  ],
  "transports": []
}
```

## `events inspect [event]`

```bash
bun raiton events inspect user.created
bun raiton events inspect user.created@1 --json
bun raiton events inspect   # guided contract selection
```

Describes a contract: payload schema, metadata, examples, source files and
subscribers. The reference accepts `name` or `name@version`.

## `events graph`

```bash
bun raiton events graph
bun raiton events graph --json
```

Emits the producer → event → transport → subscriber graph. Useful to verify an
event has a consumer before production.

## `events publish <event>`

```bash
bun raiton events publish user.created \
  --payload '{"userId":"u1","email":"a@b.com"}' \
  --dry-run

bun raiton events publish user.created \
  --payload '{"userId":"u1","email":"a@b.com"}'

# Without --payload, the CLI asks for JSON validated against the contract
bun raiton events publish user.created
```

| Option | Role |
|---|---|
| `--payload <json>` | Payload validated against the contract; prompted when omitted in a terminal |
| `--transport <name>` | Publish on a specific transport |
| `--delay <ms>` | Delayed publication when supported |
| `--dry-run` | Validate and print the envelope without publishing |
| `--allow-production` | Allow publishing when `NODE_ENV=production` |
| `--json` | Machine output |

This is a development tool: the command refuses to publish in production
without `--allow-production`. An invalid payload returns
`EVENT_PAYLOAD_INVALID` and never reaches the transport.

## `events tail`

```bash
bun raiton events tail
bun raiton events tail --filter 'user.*' --limit 20
bun raiton events tail --json
```

Shows recent events observed by the current process. `--filter` accepts a name
or pattern, `--limit` defaults to `20`. With `--json`, each line is an NDJSON
document.

## `events dlq`

```bash
bun raiton events dlq list
bun raiton events dlq list --subscriber user-events --json
bun raiton events dlq retry <id>
bun raiton events dlq retry <id> --dry-run
bun raiton events dlq purge --subscriber user-events --yes
```

| Command | Role |
|---|---|
| `dlq list` | List dead-letter messages |
| `dlq retry <id>` | Republish with a new event id |
| `dlq purge` | Empty the DLQ, with confirmation or `--yes` |

A replay keeps the error and history on the original envelope; it does not
guarantee the absence of duplicates. The consumer must be idempotent. In
non-interactive mode, `dlq purge` requires `--yes` and returns
`CONFIRMATION_REQUIRED` without it. See
[Reliability](/docs/events-reliability).

## `events check`

```bash
bun raiton events check --baseline raiton.manifest.json
bun raiton events check --baseline baseline.json --json
bun raiton events check   # prompts for the baseline
```

Compares schemas against the baseline manifest and reports:

- removed field;
- type change;
- new required field;
- narrowed enum;
- tightened constraint (`minLength`, `maxLength`, `minimum`, `maximum`,
  `pattern`).

A new optional field is compatible. A break returns exit code `4`.

## `events asyncapi`

```bash
bun raiton events asyncapi --out asyncapi.json
bun raiton events asyncapi --title "Billing events" --version 1.2.0 --json
```

| Option | Role |
|---|---|
| `--out <file>` | Write the document |
| `--title <title>` | Document title (`Raiton events` by default) |
| `--version <version>` | Document version (`1.0.0` by default) |
| `--force` | Overwrite an existing file without confirmation |
| `--dry-run` | Print the plan without writing |
| `--json` | Emit the document on `stdout` |

Without `--force`, an existing file triggers a confirmation before overwriting.
The document describes channels (`name@version`), payload schemas and publish
and consume operations.

## Exit codes

| Code | Meaning |
|---|---|
| `0` | Success |
| `1` | Invalid usage, invalid JSON payload |
| `2` | Unknown contract or prerequisite |
| `3` | File conflict |
| `4` | Schema break or diagnostic |

Every command accepts `--json`: a single JSON document on `stdout`, logs on
`stderr`.

## In CI

```bash
bun raiton events check --baseline raiton.manifest.json
bun raiton events asyncapi --out docs/asyncapi.json --force
```

Version the baseline and the AsyncAPI document with the code.

## See also

- [Event runtime](/docs/events)
- [Transports](/docs/events-transports)
- [Reliability](/docs/events-reliability)
- [Manifest](/docs/manifest)
- [CLI](/docs/cli)
