---
title: "Codes d'erreur"
description: "Catalogue stable des codes d'erreur, format du payload, comportement en production et gestion côté client."
section: reference
order: 58
since: "6.9"
---

Raiton expose un catalogue d'erreurs **stable**. Un code publié ne change plus ;
les nouveaux codes sont additifs.

## Format

```json
{
  "error": true,
  "schemaVersion": "1.0.0",
  "code": "VALIDATION_ERROR",
  "statusCode": 400,
  "message": "Invalid request",
  "hint": "Fix the listed fields and retry; the handler was not executed.",
  "details": [],
  "requestId": "req_…",
  "docsUrl": "https://…"
}
```

| Champ | Présent | Rôle |
|---|---|---|
| `error` | Toujours | `true` pour une erreur |
| `schemaVersion` | Toujours | Version du payload |
| `code` | Toujours | Code stable |
| `statusCode` | Toujours | Statut HTTP |
| `message` | Toujours | Message lisible |
| `hint` | Toujours | Action corrective suggérée |
| `details` | Selon le code | Détails de validation |
| `requestId` | Si corrélation | Identifiant de requête |
| `docsUrl` | Toujours | Documentation du code |
| `location` | Développement | Emplacement source |
| `stack` | Développement | Pile d'appels expurgée |

En production, aucune pile d'appels ni emplacement interne n'est renvoyé.

## Catalogue

| Code | Statut | Message |
|---|---|---|
| `BAD_REQUEST` | 400 | Bad request |
| `VALIDATION_ERROR` | 400 | Invalid request |
| `UNAUTHORIZED` | 401 | Unauthorized |
| `FORBIDDEN` | 403 | Forbidden |
| `NOT_FOUND` | 404 | Not found |
| `METHOD_NOT_ALLOWED` | 405 | Method not allowed |
| `CONFLICT` | 409 | Conflict |
| `RATE_LIMITED` | 429 | Too many requests |
| `INTERNAL_SERVER_ERROR` | 500 | Internal server error |
| `OUTPUT_VALIDATION_ERROR` | 500 | Response does not match its contract |
| `SERVICE_UNAVAILABLE` | 503 | Service unavailable |
| `CONFIGURATION_ERROR` | 500 | Invalid application configuration |
| `UNAUTHENTICATED` | 401 | Authentication required |
| `SESSION_EXPIRED` | 401 | Session expired |
| `AUTH_STORE_UNAVAILABLE` | 401 | Authentication store unavailable |
| `OAUTH_STATE_INVALID` | 401 | Invalid OAuth state |
| `STRATEGY_INVALID` | 500 | Invalid authentication strategy |
| `GRAPHQL_PARSE_ERROR` | 400 | Invalid GraphQL document |
| `GRAPHQL_VALIDATION_ERROR` | 400 | Invalid GraphQL operation |
| `GRAPHQL_OPERATION_NOT_FOUND` | 400 | GraphQL operation not found |
| `GRAPHQL_MUTATION_VIA_GET` | 405 | Mutation over GET |
| `GRAPHQL_LIMIT_EXCEEDED` | 400 | GraphQL limit exceeded |
| `GRAPHQL_TIMEOUT` | 504 | GraphQL operation timed out |
| `GRAPHQL_RATE_LIMITED` | 429 | Too many GraphQL operations |
| `GRAPHQL_INTROSPECTION_DISABLED` | 400 | GraphQL introspection disabled |
| `QUEUE_UNAVAILABLE` | 503 | Job queue unavailable |
| `JOB_PAYLOAD_INVALID` | 400 | Invalid job payload |
| `PROCESSOR_CONFLICT` | 500 | Duplicate queue processor |
| `JOB_NOT_FOUND` | 404 | Job not found |
| `COMMAND_HANDLER_NOT_FOUND` | 500 | Command handler not found |
| `DUPLICATE_COMMAND_HANDLER` | 500 | Duplicate command handler |
| `COMMAND_VALIDATION_ERROR` | 400 | Invalid command payload |
| `QUERY_HANDLER_NOT_FOUND` | 500 | Query handler not found |
| `DUPLICATE_QUERY_HANDLER` | 500 | Duplicate query handler |
| `QUERY_VALIDATION_ERROR` | 400 | Invalid query payload |
| `CQRS_DEPTH_EXCEEDED` | 500 | CQRS dispatch depth exceeded |
| `CQRS_TIMEOUT` | 504 | CQRS operation timed out |
| `CQRS_DISPATCH_FORBIDDEN` | 500 | Command dispatch forbidden from query |
| `CQRS_IDEMPOTENCY_CONFLICT` | 409 | Operation already processed |

## Erreurs de validation

```json
{
  "error": true,
  "code": "VALIDATION_ERROR",
  "message": "Invalid request",
  "statusCode": 400,
  "details": [
    {
      "path": "email",
      "code": "invalid_format",
      "message": "Expected string to match 'email' format"
    }
  ]
}
```

- `path` est relatif au corps, ou préfixé (`query.page`, `params.id`).
- `code` décrit le type d'échec.
- Le handler n'est jamais exécuté.

## Erreurs enrichies

En développement, chaque erreur contient en plus le `hint`, une `location`
(fichier et ligne) et la pile d'appels. Les détails de contrat portent la valeur
attendue et la valeur reçue :

```json
{
  "error": true,
  "code": "VALIDATION_ERROR",
  "statusCode": 400,
  "message": "Invalid request",
  "hint": "Fix the listed fields and retry; the handler was not executed.",
  "requestId": "req_9f2c…",
  "details": [
    {
      "path": "email",
      "code": "invalid_format",
      "expected": "email",
      "received": "not-an-email",
      "location": "source/dtos/create-user.dto.ts:12"
    }
  ]
}
```

`raiton explain <requestId>` reconstruit la chronologie complète à partir de
ces informations. Voir [Debug runtime](/docs/debug).

## Erreurs de sortie

`OUTPUT_VALIDATION_ERROR` n'apparaît qu'en développement (`validation.responses`
à `auto` ou `true`). Il indique une réponse qui ne correspond pas à `@Output`.

## Erreurs d'authentification

`UNAUTHENTICATED`, `SESSION_EXPIRED`, `AUTH_STORE_UNAVAILABLE` et
`OAUTH_STATE_INVALID` ne révèlent jamais si un principal existe.
`STRATEGY_INVALID` est une erreur de configuration : exécutez
`raiton auth check` pour obtenir la stratégie et le champ fautifs. Voir
[Authentification](/docs/authentication).

## Erreurs GraphQL, files et CQRS

Les codes `GRAPHQL_*` sont renvoyés dans `errors[].extensions.code` avec un
`path` quand l'erreur est partielle. Les codes `QUEUE_*` et `JOB_*` proviennent
des workers et des commandes de file. Les codes `COMMAND_*`, `QUERY_*` et
`CQRS_*` proviennent des bus et du pipeline. Voir [GraphQL](/docs/graphql),
[Files de jobs](/docs/queues) et [CQRS](/docs/cqrs).

## Erreurs MCP

Le transport MCP utilise JSON-RPC :

| Code | Signification |
|---|---|
| `-32700` | Parse error |
| `-32600` | Invalid request |
| `-32601` | Method not found |
| `-32602` | Invalid params |
| `-32603` | Internal error |
| `-32002` | Server not initialized |

## Gérer côté client

```ts
if (!response.ok) {
  const body = await response.json()
  switch (body.code) {
    case "VALIDATION_ERROR":
      showFieldErrors(body.details)
      break
    case "RATE_LIMITED":
      retryAfter(response.headers.get("retry-after"))
      break
    default:
      report(body.requestId)
  }
}
```

Le client généré expose `statusCode`, `code`, `hint`, `details`, `docsUrl` et
`requestId` sur `RaitonClientError`.

## Logs

- Les erreurs 5xx sont journalisées avec la pile côté serveur.
- Les erreurs 4xx ne sont pas des incidents.
- `requestId` permet de corréler une plainte utilisateur avec les logs.
- Ne loggez jamais le corps complet d'une requête contenant des secrets.

## Voir aussi

- [Réponses et erreurs](/docs/responses)
- [Validation](/docs/validation)
- [Observabilité](/docs/observability)
- [Debug runtime](/docs/debug)
