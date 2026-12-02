---
title: "03 · Dependency injection"
description: "Contrôleur mince, service métier, dépôt en mémoire et service d'audit : une chaîne d'injection complète avec singletons et cycle de vie."
section: exemples
order: 13
since: "6.19"
---

Contrôleur mince, service métier, dépôt en mémoire et service d'audit : une
chaîne d'injection complète avec des singletons et des hooks de cycle de vie.

:::note{title="Exemple source"}
[`03-dependency-injection`](https://github.com/protorians/raiton-examples/tree/main/examples/03-dependency-injection)
· port **5713** · préfixe `/api`
:::

## Lancer

```bash
bun run dev:di
```

## Routes

| Méthode | Chemin | Description |
| --- | --- | --- |
| `GET` | `/api/tasks` | Liste des tâches |
| `GET` | `/api/tasks/:id` | Détail ou `404 TASK_NOT_FOUND` |
| `POST` | `/api/tasks` | Création (`201`) |
| `PATCH` | `/api/tasks/:id` | Mise à jour partielle |
| `DELETE` | `/api/tasks/:id` | Suppression (`204`) |
| `GET` | `/api/audit` | Dernières actions enregistrées |

```bash
curl -X POST http://localhost:5713/api/tasks \
  -H 'content-type: application/json' \
  -d '{"title":"Écrire un exemple"}'
curl http://localhost:5713/api/tasks
curl http://localhost:5713/api/audit
```

## Contrôleur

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

## Points clés

- `@Injectable(SINGLETON)` sur le dépôt, le service et l'audit.
- `@Inject(...)` dans les constructeurs (`TasksService`, `TasksController`).
- Une chaîne complète : contrôleur → service → dépôt + audit.
- Le service lève une erreur métier (`TaskNotFoundError`) ; le contrôleur la
  traduit en `HttpException` avec un code stable (`TASK_NOT_FOUND`).
- Les hooks `onInit`, `onMount` et `onUnmount` sont exécutés par le conteneur.
- `Injection` (`raiton/core`) permet de résoudre et d'inspecter les instances.

## Tests

```bash
bun run test
```

Les tests résolvent le singleton, vérifient son identité, son état de montage et
le parcours HTTP complet. Le dépôt est vidé avant chaque test.

## Voir aussi

- [Injection de dépendances](/docs/injection)
- [Application et cycle de vie](/docs/application)
- [Tests](/docs/testing)
