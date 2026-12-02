---
title: "11 · Plugins"
description: "Plugins décorés, hooks de cycle de vie, middleware global, routes propres et composition de scopes."
section: exemples
order: 21
since: "6.19"
---

Plugins décorés, hooks de cycle de vie, middleware global, routes propres et
composition de scopes avec un sous-plugin.

:::note{title="Exemple source"}
[`11-plugins`](https://github.com/protorians/raiton-examples/tree/main/examples/11-plugins)
· port **5721** · préfixe `/api`
:::

## Lancer

```bash
bun run dev:plugins
```

Deux plugins sont découverts par le scanner grâce au suffixe `.plugin.ts` :
`TelemetryPlugin` et `AnalyticsPlugin`. Un troisième, `internalPlugin`, est
enregistré explicitement dans `main.ts`.

## Plugins et routes

| Plugin | Origine | Effets |
| --- | --- | --- |
| `TelemetryPlugin` | Scan `*.plugin.ts` | Hooks `onRequest` / `onResponse`, middleware `x-telemetry`, route `/telemetry/summary` |
| `AnalyticsPlugin` | Scan `*.plugin.ts` | Hook `onRequest` + sous-plugin `AnalyticsRoutesPlugin` |
| `AnalyticsRoutesPlugin` | `scope.register()` | Routes `/analytics/summary` et `/analytics/events` |
| `internalPlugin` | `app.register()` dans `main.ts` | Route `/internal/ping` |

| Méthode | Chemin | Description |
| --- | --- | --- |
| `GET` | `/api/status` | Route contrôleur, observée par la télémétrie |
| `GET` | `/api/telemetry/summary` | Total, durée moyenne, statuts et dernières requêtes |
| `GET` | `/api/analytics/summary` | Visites et événements analytics |
| `POST` | `/api/analytics/events` | Enregistre `{name, props}` |
| `GET` | `/api/internal/ping` | Route du plugin enregistré explicitement |

```bash
curl -i http://localhost:5721/api/status
curl http://localhost:5721/api/telemetry/summary

curl -X POST http://localhost:5721/api/analytics/events \
  -H 'content-type: application/json' \
  -d '{"name":"signup","props":{"plan":"pro"}}'
```

## Plugin

```ts
@Plugin({ name: "telemetry" })
export class TelemetryPlugin {
  constructor(@Inject(TelemetryService) private readonly telemetry: TelemetryService) {}

  setup(scope: PluginScope): void {
    scope.addHook("onRequest", (context) => this.telemetry.begin(context))
    scope.addHook("onResponse", (context) => this.telemetry.finish(context))

    scope.use(async ({ context, next }) => {
      context.state.telemetry = true
      await next()
      context.reply.header("x-telemetry", "on")
    })

    scope.get("/telemetry/summary", () => this.telemetry.summary())
  }
}
```

## Points clés

- `@Plugin({name})` : classe singleton injectable, découverte par le suffixe
  `.plugin.ts` et montée automatiquement au boot.
- `setup(scope)` est le point d'entrée unique du plugin.
- `scope.addHook("onRequest" | "onResponse")` branche des hooks globaux de cycle
  de vie.
- `scope.use(middleware)` partage un middleware avec tout le scope.
- `scope.get(path, handler)` et `scope.route(method, path, handler)` déclarent
  des routes. `PluginScope` n'expose un raccourci que pour `GET`.
- `scope.register(SousPlugin)` crée un scope enfant qui partage routeur,
  middlewares et hooks.
- `definePlugin(setup, name)` convient aux plugins fonctionnels simples.
- Réenregistrer un plugin déjà monté est un no-op (identité stable).

## Tests

```bash
bun run test
```

Les tests montent les plugins sur une `Application` en mémoire et vérifient les
identités stables, les hooks, le middleware, les routes du sous-plugin et
l'absence de double montage.

## Voir aussi

- [Plugins](/docs/plugins)
- [Middleware et guards](/docs/middleware)
- [Tests](/docs/testing)
