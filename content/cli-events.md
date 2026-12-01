---
title: "raiton events"
description: "Inspecter, publier, suivre et opérer les événements : catalogue, graphe, tail, DLQ, check et AsyncAPI."
section: cli
order: 47
since: "6.13"
---

`raiton events` regroupe les commandes du [runtime événementiel](/docs/events).
Elles chargent le projet comme les autres commandes d'inventaire et ne
démarrent aucun consommateur persistant.

Depuis la 6.19, `events inspect` propose les contrats déclarés, `events publish`
demande le payload s'il manque, `events check` demande la baseline et
`events asyncapi` confirme avant d'écraser un fichier. `events dlq purge`
demande une confirmation explicite.

```bash
bun raiton events --help
```

## `events list`

```bash
bun raiton events list
bun raiton events list --transport redis
bun raiton events list --json
```

Liste les contrats, abonnés et transports. `--transport` filtre les abonnés et
transports sur un nom.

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
bun raiton events inspect   # sélection guidée du contrat
```

Décrit un contrat : schéma du payload, métadonnées, exemples, fichiers source et
abonnés. La référence accepte `name` ou `name@version`.

## `events graph`

```bash
bun raiton events graph
bun raiton events graph --json
```

Émet le graphe producteur → événement → transport → abonné. Utile pour vérifier
qu'un événement possède bien un consommateur avant la production.

## `events publish <event>`

```bash
bun raiton events publish user.created \
  --payload '{"userId":"u1","email":"a@b.com"}' \
  --dry-run

bun raiton events publish user.created \
  --payload '{"userId":"u1","email":"a@b.com"}'

# Sans --payload, le CLI demande un JSON validé contre le contrat
bun raiton events publish user.created
```

| Option | Rôle |
|---|---|
| `--payload <json>` | Payload validé contre le contrat ; demandé s'il est omis dans un terminal |
| `--transport <name>` | Publier sur un transport précis |
| `--delay <ms>` | Publication différée si le transport le supporte |
| `--dry-run` | Valider et afficher l'enveloppe sans publier |
| `--allow-production` | Autoriser la publication quand `NODE_ENV=production` |
| `--json` | Sortie machine |

C'est un outil de développement : la commande refuse la publication en
production sans `--allow-production`. Un payload invalide renvoie
`EVENT_PAYLOAD_INVALID` et n'atteint pas le transport.

## `events tail`

```bash
bun raiton events tail
bun raiton events tail --filter 'user.*' --limit 20
bun raiton events tail --json
```

Affiche les événements récents observés par le processus courant. `--filter`
accepte un nom ou un motif, `--limit` vaut `20` par défaut. En `--json`, chaque
ligne est un document NDJSON.

## `events dlq`

```bash
bun raiton events dlq list
bun raiton events dlq list --subscriber user-events --json
bun raiton events dlq retry <id>
bun raiton events dlq retry <id> --dry-run
bun raiton events dlq purge --subscriber user-events --yes
```

| Commande | Rôle |
|---|---|
| `dlq list` | Lister les messages morts |
| `dlq retry <id>` | Republier avec un nouvel identifiant d'événement |
| `dlq purge` | Vider la DLQ, avec confirmation ou `--yes` |

Un rejeu conserve l'erreur et l'historique dans l'enveloppe d'origine ; il ne
garantit pas l'absence de doublon. Le consommateur doit être idempotent. En mode
non interactif, `dlq purge` exige `--yes` et renvoie `CONFIRMATION_REQUIRED`
sans lui. Voir [Fiabilité](/docs/events-reliability).

## `events check`

```bash
bun raiton events check --baseline raiton.manifest.json
bun raiton events check --baseline baseline.json --json
bun raiton events check   # demande la baseline
```

Compare les schémas au manifeste de référence et signale les ruptures :

- suppression de champ ;
- changement de type ;
- ajout d'un champ requis ;
- réduction d'énumération ;
- resserrement de contrainte (`minLength`, `maxLength`, `minimum`, `maximum`,
  `pattern`).

Un champ optionnel ajouté est compatible. Une rupture renvoie le code de sortie
`4`.

## `events asyncapi`

```bash
bun raiton events asyncapi --out asyncapi.json
bun raiton events asyncapi --title "Billing events" --version 1.2.0 --json
```

| Option | Rôle |
|---|---|
| `--out <file>` | Écrire le document |
| `--title <title>` | Titre du document (`Raiton events` par défaut) |
| `--version <version>` | Version du document (`1.0.0` par défaut) |
| `--force` | Écraser un fichier existant sans confirmation |
| `--dry-run` | Afficher le plan sans écrire |
| `--json` | Émettre le document sur `stdout` |

Sans `--force`, un fichier existant déclenche une confirmation avant
écrasement. Le document décrit les canaux (`name@version`), les schémas de payload et les
opérations de publication et de consommation.

## Codes de sortie

| Code | Sens |
|---|---|
| `0` | Succès |
| `1` | Usage invalide, payload JSON invalide |
| `2` | Contrat ou prérequis inconnu |
| `3` | Conflit de fichier |
| `4` | Rupture de schéma ou diagnostic |

Toutes les commandes acceptent `--json` : un seul document JSON sur `stdout`,
les logs restent sur `stderr`.

## En CI

```bash
bun raiton events check --baseline raiton.manifest.json
bun raiton events asyncapi --out docs/asyncapi.json --force
```

Versionnez le baseline et le document AsyncAPI avec le code.

## Voir aussi

- [Runtime événementiel](/docs/events)
- [Transports](/docs/events-transports)
- [Fiabilité](/docs/events-reliability)
- [Manifeste](/docs/manifest)
- [CLI](/docs/cli)
