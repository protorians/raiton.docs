---
title: "08 · WebSockets"
description: "Chat temps réel : namespaces socket, handlers de connexion, messages, événements nommés et état par connexion."
section: exemples
order: 18
since: "6.19"
---

Temps réel avec les décorateurs socket de Raiton : namespaces, handlers de
connexion/déconnexion, messages bruts, événements nommés et état par connexion.

:::note{title="Exemple source"}
[`08-websockets`](https://github.com/protorians/raiton-examples/tree/main/examples/08-websockets)
· port **5718** · préfixe `/api`
:::

## Lancer

```bash
bun run dev:websockets
```

- HTTP : `http://localhost:5718/api/chat/stats`
- WebSocket : `ws://localhost:5718/api/chat`
- WebSocket : `ws://localhost:5718/api/notifications`

Le préfixe applicatif est optionnel côté socket : `ws://localhost:5718/chat`
atteint le même namespace que `/api/chat` (le runtime retire le préfixe avant
de chercher le socket).

## Routes HTTP

| Méthode | Chemin | Description |
| --- | --- | --- |
| `GET` | `/api/chat/stats` | Connexions actives, salons et nombre de messages |
| `GET` | `/api/chat/rooms` | Liste des salons connus |
| `GET` | `/api/chat/rooms/:room` | Historique d'un salon |

## Namespaces et handlers

| Artifact | Rôle |
| --- | --- |
| `source/sockets/chat.socket.ts` | Namespace `/chat` : `ping`, `join`, `message`, `history`, `leave` |
| `source/sockets/notifications.socket.ts` | Namespace `/notifications` : `subscribe`, `unsubscribe`, `status` |
| `source/chat/chat.service.ts` | Singleton partagé par les sockets et les routes HTTP |
| `source/controllers/chat.controller.ts` | Snapshot HTTP de l'état temps réel |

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

## Protocole

Le client envoie une trame JSON `{ event, data }` :

```json
{"event": "join", "data": {"room": "general", "author": "Ada"}}
```

| Cas | Réponse |
| --- | --- |
| Événement trouvé | La valeur retournée par le handler |
| Événement inconnu | `{statusCode: 404, message: "Socket event ... not found", data: null}` |
| Erreur non gérée | `{statusCode: 500, message: "Internal server error", data: null}` |
| Trame sans `event` | Routée vers le premier handler de type `message` |

## Points clés

- `@Socket("/chat")` déclare le namespace et enregistre la classe en
  **transient** : une instance par connexion.
- `@OnSocketConnect()` / `@OnSocketDisconnect()` suivent le cycle de vie de la
  connexion.
- `@OnSocketMessage("ping")` reçoit les trames `message`, y compris celles sans
  champ `event`.
- `@OnSocketEvent("join")` cible un événement nommé.
- La liste des salons vit sur l'instance transiente : deux clients ont des
  listes indépendantes.
- L'historique vit dans `ChatService` (singleton) : il est visible par les
  autres sockets et par les routes HTTP.

:::note{title="Broadcast"}
Le runtime socket répond à l'émetteur. Pour diffuser à tous les clients,
combinez les sockets avec le bus d'événements (voir
[`09-events`](/docs/examples-09-events)) ou un adaptateur temps réel dédié.
:::

## Tests

```bash
bun run test
```

Le test démarre un vrai serveur Bun sur un port libre, ouvre de véritables
connexions `WebSocket` et vérifie les handlers, le refus `403` avant `join`,
l'historique partagé, le namespace secondaire et la décrémentation à la
déconnexion.

## Voir aussi

- [Sockets](/docs/sockets)
- [Runtime événementiel](/docs/events)
- [Tests](/docs/testing)
