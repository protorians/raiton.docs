---
title: "08 · WebSockets"
description: "Real-time chat: socket namespaces, connection handlers, messages, named events and per-connection state."
section: exemples
order: 18
since: "6.19"
---

Real time with Raiton socket decorators: namespaces, connection/disconnection
handlers, raw messages, named events and per-connection state.

:::note{title="Source example"}
[`08-websockets`](https://github.com/protorians/raiton-examples/tree/main/examples/08-websockets)
· port **5718** · prefix `/api`
:::

## Run

```bash
bun run dev:websockets
```

- HTTP: `http://localhost:5718/api/chat/stats`
- WebSocket: `ws://localhost:5718/api/chat`
- WebSocket: `ws://localhost:5718/api/notifications`

The application prefix is optional on sockets: `ws://localhost:5718/chat`
reaches the same namespace as `/api/chat` (the runtime strips the prefix before
looking up the socket).

## HTTP routes

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/chat/stats` | Active connections, rooms and message count |
| `GET` | `/api/chat/rooms` | Known rooms |
| `GET` | `/api/chat/rooms/:room` | Room history |

## Namespaces and handlers

| Artifact | Role |
| --- | --- |
| `source/sockets/chat.socket.ts` | `/chat` namespace: `ping`, `join`, `message`, `history`, `leave` |
| `source/sockets/notifications.socket.ts` | `/notifications` namespace: `subscribe`, `unsubscribe`, `status` |
| `source/chat/chat.service.ts` | Singleton shared by sockets and HTTP routes |
| `source/controllers/chat.controller.ts` | HTTP snapshot of the real-time state |

```ts
@Socket("/chat")
export class ChatSocket {
  private readonly joinedRooms = new Set<string>()

  constructor(@Inject(ChatService) private readonly chat: ChatService) {}

  @OnSocketConnect()
  connect(): void {
    this.chat.connectionOpened()
  }

  @OnSocketMessage("ping")
  ping(payload?: { echo?: string } | string) {
    return RaitonResponses("pong", {
      echo: typeof payload === "string" ? payload : payload?.echo ?? null,
      rooms: [...this.joinedRooms],
      stats: this.chat.stats(),
    })
  }

  @OnSocketEvent("join")
  join(payload: JoinRoomInput = {}) {
    this.joinedRooms.add(payload.room!)
    return RaitonResponses(`Joined ${payload.room}`, { history: this.chat.join(payload.room!) })
  }
}
```

## Protocol

The client sends a JSON frame `{ event, data }`:

```json
{"event": "join", "data": {"room": "general", "author": "Ada"}}
```

| Case | Response |
| --- | --- |
| Event found | The value returned by the handler |
| Unknown event | `{statusCode: 404, message: "Socket event ... not found", data: null}` |
| Unhandled error | `{statusCode: 500, message: "Internal server error", data: null}` |
| Frame without `event` | Routed to the first `message` handler |

## Key points

- `@Socket("/chat")` declares the namespace and registers the class as
  **transient**: one instance per connection.
- `@OnSocketConnect()` / `@OnSocketDisconnect()` track the connection lifecycle.
- `@OnSocketMessage("ping")` receives `message` frames, including those without
  an `event` field.
- `@OnSocketEvent("join")` targets a named event.
- The room list lives on the transient instance: two clients have independent
  lists.
- History lives in `ChatService` (singleton): it is visible to other sockets and
  to HTTP routes.

:::note{title="Broadcast"}
The socket runtime replies to the sender. To broadcast to every client, combine
sockets with the event bus (see
[`09-events`](/docs/examples-09-events)) or a dedicated real-time adapter.
:::

## Tests

```bash
bun run test
```

The test starts a real Bun server on a free port, opens actual `WebSocket`
connections and checks handlers, the `403` refusal before `join`, shared
history, the second namespace and the counter decrement on disconnect.

## See also

- [Sockets](/docs/sockets)
- [Event runtime](/docs/events)
- [Testing](/docs/testing)
