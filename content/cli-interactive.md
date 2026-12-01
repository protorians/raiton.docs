---
title: "Mode interactif et animations"
description: "Guider les commandes Raiton avec des invites : arguments manquants, sélection des routes, files et serveurs, confirmations, spinners et barre de progression."
section: cli
order: 50
since: "6.19"
---

Depuis la 6.19, le CLI propose les informations manquantes au lieu d'échouer
immédiatement. Le mode interactif s'active uniquement lorsque `stdin` **et**
`stdout` sont attachés à un TTY : les scripts, les pipes et le CI conservent un
comportement déterministe.

Les questions sont chargées à la demande. Si `inquirer` est disponible, le CLI
utilise ses listes à navigation clavier ; sinon, un fallback `readline` affiche
une liste numérotée et accepte la valeur saisie.

## Commandes guidées

| Commande | Ce qui peut être demandé |
|---|---|
| `raiton new` | Nom du projet, template (`api`, `minimal`, `mcp-agent`), runtime, confirmation d'installation des dépendances |
| `raiton generate` | Type d'artefact ou générateur `orm:<orm>`, nom ou répertoire cible |
| `raiton call` | Route montée, méthode ou chemin manquant, paramètres de chemin, confirmation de rejeu non idempotent |
| `raiton why` | Route à expliquer, méthode ou chemin manquant |
| `raiton explain` | Requête capturée récente, ou identifiant de requête |
| `raiton queue <action>` | File déclarée, identifiant du job pour `retry` et `remove` |
| `raiton mcp inspect` | Serveur MCP (sélection automatique s'il n'y en a qu'un) |
| `raiton mcp test` | Serveur, outil, arguments JSON requis, confirmation si l'outil est destructif |
| `raiton mcp serve` | Serveur et transport (`stdio` ou `http`) |
| `raiton mcp conformance` | Serveur MCP |
| `raiton events inspect` | Contrat d'événement |
| `raiton events publish` | Payload JSON validé contre le contrat |
| `raiton events check` | Baseline du manifeste |
| `raiton contract check` | Baseline du contrat |
| `raiton contract snapshot` | Fichier de sortie |
| `raiton graphql check` | Baseline du manifeste ou du SDL |

Les commandes concernées conservent leurs arguments optionnels :

```bash
bun raiton new                      # demande nom, template et runtime
bun raiton generate                 # demande le type et le nom
bun raiton why                      # propose les routes montées
bun raiton queue inspect            # propose les files déclarées
bun raiton mcp test                 # propose serveur et outil
```

## Confirmations

### Actions destructives

Une confirmation explicite est demandée avant :

- `queue remove` et `queue drain` ;
- `events dlq purge` ;
- `mcp test` d'un outil marqué `destructiveHint`.

Pour `queue remove`, `queue drain` et `events dlq purge`, le mode non interactif
exige `--yes` ; sans lui, la commande renvoie `CONFIRMATION_REQUIRED` avec le
code de sortie `1`. `mcp test` n'expose pas d'option `--yes` : en non interactif,
aucune confirmation n'est demandée et l'appel reste soumis à la politique
d'exposition du serveur.

```bash
bun raiton queue remove emails 42
# ? Remove job 42 from queue emails? (y/N)

bun raiton queue remove emails 42 --yes   # automatisation
```

### Écrasements de fichiers

Avant d'écraser un fichier existant, le CLI demande confirmation pour :

- `inspect --out` ;
- `openapi export --out` ;
- `client --out` ;
- `contract snapshot --out` ;
- `graphql schema --out` ;
- `events asyncapi --out` ;
- les générateurs (`new`, `generate`, `generate orm:<orm>`).

`--force` écrit directement sans question. `--dry-run` affiche le plan sans
écrire et sans demander de confirmation d'écrasement. En non interactif, un
conflit sans `--force` renvoie `FILE_CONFLICT` avec le code de sortie `3`.

## Annulation

Refuser une confirmation annule l'opération :

- aucun fichier n'est écrit ;
- la commande se termine avec le code de sortie `0` ;
- le code d'erreur `CANCELLED` est utilisé lorsque la sortie structurée le
  permet.

Une annulation n'est donc pas une erreur de script. Pour distinguer une
annulation d'un succès métier, utilisez `--json` lorsque la commande le
supporte.

## Animations

Les traitements longs affichent un spinner sur `stderr` : inspection du projet,
appels réseau, génération, diagnostic, vérification MCP, publication
d'événements, connexion aux files, mise à jour, etc.

`raiton verify` affiche une barre de progression route par route lorsqu'il y a
plusieurs routes à vérifier dans un terminal. Les mises à jour sont limitées
pour éviter de saturer le terminal.

Les animations :

- n'écrivent jamais sur `stdout` ;
- sont désactivées avec `--json` ;
- sont désactivées lorsque `stderr` n'est pas un TTY ;
- sont désactivées par `RAITON_NO_SPINNER=1` ;
- sont aplaties lorsqu'un spinner est déjà actif pour éviter les conflits.

## Automatisation

Les questions sont désactivées par :

| Mécanisme | Effet |
|---|---|
| `--json` | Sortie machine, aucune question, aucune animation |
| `--yes` | Accepte les confirmations, aucune question |
| `CI=true` | Force le mode non interactif |
| `RAITON_NO_INTERACTIVE=1` | Désactive toutes les questions |
| `RAITON_NO_TTY=1` | Force le mode sans questions |

Les animations se désactivent séparément avec `RAITON_NO_SPINNER=1`.

```bash
# CI : aucun prompt, aucun spinner
CI=true RAITON_NO_SPINNER=1 bun raiton verify --json

# Wrapper avec faux TTY : forcer le mode non interactif
RAITON_NO_TTY=1 bun raiton generate resource invoices --yes
```

### Erreurs en mode non interactif

| Situation | Code d'erreur | Sortie |
|---|---|---|
| Argument positionnel manquant | `MISSING_ARGUMENT` | `1` |
| Option obligatoire manquante | `MISSING_OPTION` | `1` |
| Action destructive de file ou DLQ sans `--yes` | `CONFIRMATION_REQUIRED` | `1` |
| Écrasement sans `--force` | `FILE_CONFLICT` | `3` |
| Aucun choix disponible | `PROMPT_UNAVAILABLE` | `1` |

## Bonnes pratiques

- Fournissez toujours les arguments dans les scripts : le mode interactif est
  une aide au développement, pas un contrat d'automatisation.
- Utilisez `--dry-run` avant un générateur ou un export qui peut écraser des
  fichiers.
- En CI, combinez `--json` avec `--yes` pour les actions confirmées.
- Désactivez les spinners si vos logs ne supportent pas les séquences ANSI.
- Ne dépendez pas du texte exact des questions : elles peuvent évoluer entre
  versions mineures.

## Voir aussi

- [Vue d'ensemble du CLI](/docs/cli)
- [Créer un projet](/docs/cli-new)
- [Générer du code](/docs/cli-generate)
- [Inspecter](/docs/cli-inspect)
- [Debug](/docs/cli-debug)
- [MCP](/docs/cli-mcp)
- [Commandes personnalisées](/docs/cli-commands)
