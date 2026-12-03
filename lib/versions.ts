import { DEFAULT_LOCALE, type Locale } from "./i18n";

export type VersionStatus = "latest" | "archived";

export interface DocVersion {
  id: string;
  label: string;
  tag: string;
  status: VersionStatus;
  released: string;
  headline: string;
  summary: string;
  highlights: string[];
}

interface VersionBase {
  id: string;
  label: string;
  tag: string;
  status: VersionStatus;
}

interface VersionCopy {
  released: string;
  headline: string;
  summary: string;
  highlights: string[];
}

const VERSIONS_BASE: VersionBase[] = [
  { id: "6.20", label: "v6.20", tag: "v6.20.0-beta.41", status: "latest" },
  { id: "6.19", label: "v6.19", tag: "v6.19.0-beta.39", status: "archived" },
  { id: "6.18", label: "v6.18", tag: "v6.18.1-beta.38", status: "archived" },
  { id: "6.17", label: "v6.17", tag: "v6.17.0-beta.36", status: "archived" },
  { id: "6.16", label: "v6.16", tag: "v6.16.0-beta.35", status: "archived" },
  { id: "6.15", label: "v6.15", tag: "v6.15.0-beta.34", status: "archived" },
  { id: "6.14", label: "v6.14", tag: "v6.14.0-beta.33", status: "archived" },
  { id: "6.13", label: "v6.13", tag: "v6.13.0-beta.32", status: "archived" },
  { id: "6.12", label: "v6.12", tag: "v6.12.0-beta.31", status: "archived" },
  { id: "6.11", label: "v6.11", tag: "v6.11.1-beta.30", status: "archived" },
  { id: "6.10", label: "v6.10", tag: "v6.10.0-beta.28", status: "archived" },
  { id: "6.9", label: "v6.9", tag: "v6.9.0-beta.26", status: "archived" },
  { id: "6.8", label: "v6.8", tag: "v6.8.9-beta.25", status: "archived" },
  { id: "6.7", label: "v6.7", tag: "v6.7.0-beta.15", status: "archived" },
  { id: "6.6", label: "v6.6", tag: "v6.6.0-beta.14", status: "archived" },
];

const VERSION_COPY: Record<Locale, Record<string, VersionCopy>> = {
  fr: {
    "6.20": {
      released: "3 décembre 2026",
      headline: "Ports, modules, agents, vault, kits et hooks",
      summary:
        "Raiton 6.20 ouvre l'écosystème : des ports applicatifs stables, un noyau de modules à capabilities, un runtime d'agents IA avec outils, mémoire et guardrails, un vault à chiffrement d'enveloppe, des kits métier avec conformité, et des hooks de cycle de vie comme d'artefacts. Le manifeste et le CLI exposent ces nouvelles surfaces.",
      highlights: [
        "Ports applicatifs : notifier, storage, search, payments, workflow, flags…",
        "Modules : capabilities, adaptateurs, dépendances et santé agrégée",
        "Agents IA : fournisseurs, outils, mémoire, guardrails et usage",
        "Vault : clés versionnées, rotation, signature et crypto-shredding",
        "Kits métier : defineKit, ressources, conformité et scaffold",
        "Hooks d'artefacts : @Hookable, @HookFor, @Before, @After, @Around, @OnError",
        "Commandes raiton module, agent, vault, kit et hooks",
        "Manifeste : sections modules, agents, kits et hooks",
      ],
    },
    "6.19": {
      released: "1 décembre 2026",
      headline: "CLI interactif et animations",
      summary:
        "Raiton 6.19 rend le CLI guidé : il propose les arguments manquants, sélectionne routes, files, événements et serveurs MCP, demande confirmation avant les actions destructives et les écrasements, et anime les traitements longs avec des spinners et une barre de progression. L'automatisation reste déterministe via --json, --yes, CI ou RAITON_NO_INTERACTIVE.",
      highlights: [
        "Invites pour new, generate, call, why, explain, queue, events et MCP",
        "Sélection des routes, files, contrats et serveurs disponibles",
        "Confirmations avant actions destructives et écrasements de fichiers",
        "Spinners sur stderr et barre de progression pour verify",
        "Désactivation par --json, --yes, CI=true ou RAITON_NO_INTERACTIVE=1",
        "RAITON_NO_SPINNER=1 et RAITON_NO_TTY=1 pour les environnements sans TTY",
      ],
    },
    "6.18": {
      released: "1 décembre 2026",
      headline: "Mise à jour intégrée et canaux de release",
      summary:
        "Raiton 6.18 ajoute raiton update : vérification et installation depuis les releases GitHub, canaux alpha, beta et stable, audit de compatibilité post-installation et rappel passif mis en cache. Le CLI se maintient désormais lui-même à jour.",
      highlights: [
        "raiton update check|apply|audit et alias upgrade",
        "Canaux alpha, beta et stable déduits de la version installée",
        "Audit : version installée, peerDependencies, engines et doctor",
        "Rappel passif en cache 6 h, désactivable par RAITON_NO_UPDATE_CHECK",
        "--release, --channel, --manager, --dry-run, --yes et --json",
      ],
    },
    "6.17": {
      released: "1 décembre 2026",
      headline: "Authentification, GraphQL, files et CQRS",
      summary:
        "Raiton 6.17 livre quatre surfaces opt-in — authentification Passport, API GraphQL, files Bull/BullMQ et bus CQRS — avec leurs décorateurs, leur configuration, leur section de manifeste et leurs commandes CLI.",
      highlights: [
        "Stratégies JWT, OIDC, API key, session et rôles/scopes",
        "GraphQL TypeBox : resolvers, limites, erreurs et abonnements SSE",
        "Files Bull/BullMQ : workers, retries, stalled jobs, board et CLI",
        "CQRS : commandes, requêtes, pipeline, idempotence et receipts",
        "Commandes raiton auth, graphql, queue et cqrs",
        "Harnais de test dédiés pour les quatre surfaces",
      ],
    },
    "6.16": {
      released: "1 décembre 2026",
      headline: "Plugins décorés, debug d'écosystème et ORM",
      summary:
        "Raiton 6.16 consolide l'écosystème : plugins décorés @Plugin et artifact .plugin.ts, inventaire packages/modules/plugins dans le debug, déclaration ORM dans la configuration et renommage main.cli.ts → main.console.ts.",
      highlights: [
        "Plugins décorés @Plugin et artifact .plugin.ts",
        "Debug : packages, modules, plugins et filtres de propriété",
        "Endpoints /__raiton/ecosystem, packages, plugins et modules",
        "ORM déclaré via orm dans raiton.config.ts",
        "Renommage main.cli.ts → main.console.ts",
      ],
    },
    "6.15": {
      released: "30 novembre 2026",
      headline: "Commandes CLI de projet",
      summary:
        "Raiton 6.15 charge les commandes versionnées dans .raiton/cli/commands et durcit les extensions CLI fournies par les packages.",
      highlights: [
        "Commandes .raiton/cli/commands/*.command.ts",
        "Générateur raiton generate command",
        "doctor --fix pour .gitignore",
        "Extensions de packages déclarées dans defineCli()",
      ],
    },
    "6.14": {
      released: "30 novembre 2026",
      headline: "Kits d'intégration ORM",
      summary:
        "Raiton 6.14 génère des kits d'intégration Prisma, Drizzle, TypeORM, Kysely et Sequelize : provider DI, dépôt générique et service transactionnel prêts à adapter.",
      highlights: [
        "Générateurs orm:prisma, orm:drizzle, orm:typeorm, orm:kysely, orm:sequelize",
        "Provider DI, dépôt générique et service transactionnel",
        "Cible relative au projet, --dry-run, --force et --json",
        "Aucune dépendance installée automatiquement",
      ],
    },
    "6.13": {
      released: "28 novembre 2026",
      headline: "Runtime événementiel et MCP HTTP",
      summary:
        "Raiton 6.13 livre le runtime événementiel : contrats typés, abonnés injectables, transports mémoire, Redis Streams et RabbitMQ, retries, DLQ, idempotence et outbox. Le CLI sert aussi les serveurs MCP en Streamable HTTP autonome.",
      highlights: [
        "defineEvent, @EventSubscriber et @OnEvent",
        "Transports mémoire, queue, Redis Streams et RabbitMQ",
        "Retries, DLQ, idempotence, ordre par clé et outbox",
        "raiton events, AsyncAPI et mode worker",
        "MCP serve --http et CLI NDJSON durci",
      ],
    },
    "6.12": {
      released: "27 novembre 2026",
      headline: "Artifact bridge",
      summary:
        "L'artifact bridge monte les artefacts hors convention — packages npm, fichiers legacy, middlewares et hooks — sans modifier le scan existant, avec diagnostics stables et rechargement à chaud.",
      highlights: [
        "artifacts.bridge.ts auto-découvert",
        "Packages npm et fichiers locaux hors convention",
        "Middleware, hooks et délégation de plugins",
        "Découverte via package.json#raiton.artifacts",
        "Origine scan/bridge et diagnostics BRIDGE_*",
      ],
    },
    "6.11": {
      released: "27 novembre 2026",
      headline: "Debug runtime assisté par IA",
      summary:
        "Raiton 6.11 ouvre le debug runtime aux développeurs et aux agents : invocation, journal, explication et vérification des contrats, avec un serveur MCP de debug et des erreurs enrichies.",
      highlights: [
        "Commandes call, requests, explain et verify",
        "Journal de requêtes borné avec chronologie et rejeu",
        "Serveur MCP de debug en stdio et HTTP",
        "Erreurs enrichies : hint, valeurs attendues, emplacement",
        "Exemples de routes dans le manifeste et OpenAPI",
      ],
    },
    "6.10": {
      released: "27 novembre 2026",
      headline: "Performance et consolidation",
      summary:
        "Raiton 6.10 consolide les contrats schema-first, le manifeste, MCP stdio, l'observabilité et la CLI, avec un routage, un pipeline HTTP et un démarrage plus rapides.",
      highlights: [
        "Routage, pipeline HTTP et démarrage optimisés",
        "Benchmarks et tests de non-régression",
        "Contrats TypeBox : validation runtime, types, OpenAPI et client généré",
        "Manifeste versionné, JSON Schema publié et cache HMR",
        "MCP stdio, observabilité et CLI de diagnostic",
      ],
    },
    "6.9": {
      released: "27 novembre 2026",
      headline: "Contrats, manifeste et MCP stdio",
      summary:
        "La version la plus complète de Raiton : contrats schema-first, manifeste versionné, transports MCP HTTP et stdio, observabilité et CLI de diagnostic.",
      highlights: [
        "Contrats TypeBox : validation runtime, types, OpenAPI et client généré",
        "Manifeste versionné, JSON Schema publié et cache HMR",
        "MCP stdio, schémas d'outils, scopes et audit",
        "Observabilité opt-in : corrélation, métriques Prometheus, traces OTLP",
        "CLI new, generate, inspect, why, doctor, contract et docs agents",
      ],
    },
    "6.8": {
      released: "26 novembre 2026",
      headline: "Scheduler intégré",
      summary:
        "Le scheduler déclaratif rejoint le framework : cron, intervalles, tâches nommées et files d'attente mémoire, Redis ou RabbitMQ.",
      highlights: [
        "Décorateurs @Scheduler, @Cron, @Every, @Timeout et @Task",
        "Backends de file mémoire, Redis et RabbitMQ",
        "Reprise HMR des jobs et injection de dépendances",
        "Correction du rechargement HMR des middlewares et hooks",
      ],
    },
    "6.7": {
      released: "9 septembre 2026",
      headline: "Cache HTTP et ETag",
      summary:
        "Deux mécanismes de performance HTTP : validation par ETag et cache de routes avec le décorateur @Cache.",
      highlights: [
        "Décorateur @Cache avec TTL, clé et vary",
        "CacheManager et ETag personnalisable",
        "Réponses 304 Not Modified",
      ],
    },
    "6.6": {
      released: "4 septembre 2026",
      headline: "Health checks, CSRF et artefacts DI",
      summary:
        "Une base plus solide pour la production : health checks, protection CSRF et chargement des artefacts par injection de dépendances.",
      highlights: [
        "Endpoint /health par défaut et décorateur @HealthCheck",
        "Protection CSRF double-submit et synchronizer",
        "Chargement DI des artefacts avec cache par timestamp",
      ],
    },
  },
  en: {
    "6.20": {
      released: "December 3, 2026",
      headline: "Ports, modules, agents, vault, kits and hooks",
      summary:
        "Raiton 6.20 opens up the ecosystem: stable application ports, a capability-based module kernel, an AI agent runtime with tools, memory and guardrails, an envelope-encryption vault, domain kits with compliance, and both lifecycle and artifact hooks. The manifest and CLI expose these new surfaces.",
      highlights: [
        "Application ports: notifier, storage, search, payments, workflow, flags…",
        "Modules: capabilities, adapters, dependencies and aggregated health",
        "AI agents: providers, tools, memory, guardrails and usage",
        "Vault: versioned keys, rotation, signing and crypto-shredding",
        "Domain kits: defineKit, resources, compliance and scaffolding",
        "Artifact hooks: @Hookable, @HookFor, @Before, @After, @Around, @OnError",
        "raiton module, agent, vault, kit and hooks commands",
        "Manifest: modules, agents, kits and hooks sections",
      ],
    },
    "6.19": {
      released: "December 1, 2026",
      headline: "Interactive CLI and animations",
      summary:
        "Raiton 6.19 makes the CLI guided: it prompts for missing arguments, selects routes, queues, events and MCP servers, asks for confirmation before destructive actions and overwrites, and animates long tasks with spinners and a progress bar. Automation stays deterministic through --json, --yes, CI or RAITON_NO_INTERACTIVE.",
      highlights: [
        "Prompts for new, generate, call, why, explain, queue, events and MCP",
        "Selection of available routes, queues, contracts and servers",
        "Confirmations before destructive actions and file overwrites",
        "stderr spinners and a progress bar for verify",
        "Disabled by --json, --yes, CI=true or RAITON_NO_INTERACTIVE=1",
        "RAITON_NO_SPINNER=1 and RAITON_NO_TTY=1 for TTY-less environments",
      ],
    },
    "6.18": {
      released: "December 1, 2026",
      headline: "Built-in updates and release channels",
      summary:
        "Raiton 6.18 adds raiton update: check and install from GitHub releases, alpha, beta and stable channels, a post-install compatibility audit and a cached passive reminder. The CLI now keeps itself up to date.",
      highlights: [
        "raiton update check|apply|audit and the upgrade alias",
        "Alpha, beta and stable channels inferred from the installed version",
        "Audit: installed version, peerDependencies, engines and doctor",
        "Passive reminder cached for 6 h, disabled by RAITON_NO_UPDATE_CHECK",
        "--release, --channel, --manager, --dry-run, --yes and --json",
      ],
    },
    "6.17": {
      released: "December 1, 2026",
      headline: "Authentication, GraphQL, queues and CQRS",
      summary:
        "Raiton 6.17 ships four opt-in surfaces — Passport authentication, a GraphQL API, Bull/BullMQ job queues and a CQRS bus — with their decorators, configuration, manifest section and CLI commands.",
      highlights: [
        "JWT, OIDC, API key, session strategies and roles/scopes",
        "TypeBox GraphQL: resolvers, limits, errors and SSE subscriptions",
        "Bull/BullMQ queues: workers, retries, stalled jobs, board and CLI",
        "CQRS: commands, queries, pipeline, idempotency and receipts",
        "raiton auth, graphql, queue and cqrs commands",
        "Dedicated test harnesses for all four surfaces",
      ],
    },
    "6.16": {
      released: "December 1, 2026",
      headline: "Decorated plugins, ecosystem debug and ORM",
      summary:
        "Raiton 6.16 consolidates the ecosystem: decorated @Plugin classes and the .plugin.ts artifact, a packages/modules/plugins inventory in debug, ORM declaration in configuration and the main.cli.ts → main.console.ts rename.",
      highlights: [
        "Decorated @Plugin classes and the .plugin.ts artifact",
        "Debug: packages, modules, plugins and ownership filters",
        "Endpoints /__raiton/ecosystem, packages, plugins and modules",
        "ORM declared through orm in raiton.config.ts",
        "main.cli.ts renamed to main.console.ts",
      ],
    },
    "6.15": {
      released: "November 30, 2026",
      headline: "Project CLI commands",
      summary:
        "Raiton 6.15 loads versioned commands from .raiton/cli/commands and hardens CLI extensions provided by packages.",
      highlights: [
        "Commands in .raiton/cli/commands/*.command.ts",
        "raiton generate command generator",
        "doctor --fix for .gitignore",
        "Package extensions declared through defineCli()",
      ],
    },
    "6.14": {
      released: "November 30, 2026",
      headline: "ORM integration kits",
      summary:
        "Raiton 6.14 generates Prisma, Drizzle, TypeORM, Kysely and Sequelize integration kits: a DI provider, a generic repository and a transactional service ready to adapt.",
      highlights: [
        "orm:prisma, orm:drizzle, orm:typeorm, orm:kysely, orm:sequelize generators",
        "DI provider, generic repository and transactional service",
        "Project-relative target, --dry-run, --force and --json",
        "No dependency installed automatically",
      ],
    },
    "6.13": {
      released: "November 28, 2026",
      headline: "Event runtime and MCP HTTP",
      summary:
        "Raiton 6.13 ships the event runtime: typed contracts, injectable subscribers, memory, Redis Streams and RabbitMQ transports, retries, DLQ, idempotency and outbox. The CLI also serves MCP servers over standalone Streamable HTTP.",
      highlights: [
        "defineEvent, @EventSubscriber and @OnEvent",
        "Memory, queue, Redis Streams and RabbitMQ transports",
        "Retries, DLQ, idempotency, key ordering and outbox",
        "raiton events, AsyncAPI and worker mode",
        "MCP serve --http and a hardened NDJSON CLI",
      ],
    },
    "6.12": {
      released: "November 27, 2026",
      headline: "Artifact bridge",
      summary:
        "The artifact bridge mounts non-conventional artifacts — npm packages, legacy files, middleware and hooks — without changing the existing scan, with stable diagnostics and hot reload.",
      highlights: [
        "Auto-discovered artifacts.bridge.ts",
        "npm packages and non-conventional local files",
        "Middleware, hooks and plugin delegation",
        "Discovery through package.json#raiton.artifacts",
        "scan/bridge origin and BRIDGE_* diagnostics",
      ],
    },
    "6.11": {
      released: "November 27, 2026",
      headline: "AI-assisted runtime debug",
      summary:
        "Raiton 6.11 opens runtime debug to developers and agents: invocation, journal, explanation and contract verification, with a debug MCP server and enriched errors.",
      highlights: [
        "call, requests, explain and verify commands",
        "Bounded request journal with timeline and replay",
        "Debug MCP server over stdio and HTTP",
        "Enriched errors: hint, expected values, location",
        "Route examples in the manifest and OpenAPI",
      ],
    },
    "6.10": {
      released: "November 27, 2026",
      headline: "Performance and consolidation",
      summary:
        "Raiton 6.10 consolidates schema-first contracts, the manifest, MCP stdio, observability and the CLI, with faster routing, HTTP pipeline and startup.",
      highlights: [
        "Optimized routing, HTTP pipeline and startup",
        "Benchmarks and non-regression tests",
        "TypeBox contracts: runtime validation, types, OpenAPI and generated client",
        "Versioned manifest, published JSON Schema and HMR cache",
        "MCP stdio, observability and diagnostic CLI",
      ],
    },
    "6.9": {
      released: "November 27, 2026",
      headline: "Contracts, manifest and MCP stdio",
      summary:
        "The most complete Raiton release yet: schema-first contracts, a versioned manifest, MCP HTTP and stdio transports, observability and a diagnostic CLI.",
      highlights: [
        "TypeBox contracts: runtime validation, types, OpenAPI and generated client",
        "Versioned manifest, published JSON Schema and HMR cache",
        "MCP stdio, tool schemas, scopes and audit",
        "Opt-in observability: correlation, Prometheus metrics, OTLP traces",
        "CLI new, generate, inspect, why, doctor, contract and agent docs",
      ],
    },
    "6.8": {
      released: "November 26, 2026",
      headline: "Built-in scheduler",
      summary:
        "The declarative scheduler joins the framework: cron, intervals, named tasks and in-memory, Redis or RabbitMQ queues.",
      highlights: [
        "@Scheduler, @Cron, @Every, @Timeout and @Task decorators",
        "In-memory, Redis and RabbitMQ queue backends",
        "HMR job recovery and dependency injection",
        "Fixed HMR reload for middleware and hooks",
      ],
    },
    "6.7": {
      released: "September 9, 2026",
      headline: "HTTP cache and ETag",
      summary:
        "Two HTTP performance mechanisms: ETag validation and route caching with the @Cache decorator.",
      highlights: [
        "@Cache decorator with TTL, key and vary",
        "CacheManager and customizable ETag",
        "304 Not Modified responses",
      ],
    },
    "6.6": {
      released: "September 4, 2026",
      headline: "Health checks, CSRF and DI artifacts",
      summary:
        "A stronger production foundation: health checks, CSRF protection and artifact loading through dependency injection.",
      highlights: [
        "Default /health endpoint and @HealthCheck decorator",
        "Double-submit and synchronizer CSRF protection",
        "DI artifact loading with timestamp-based cache",
      ],
    },
  },
};

export function getVersions(locale: Locale = DEFAULT_LOCALE): DocVersion[] {
  const copy = VERSION_COPY[locale] ?? VERSION_COPY[DEFAULT_LOCALE];
  return VERSIONS_BASE.map((version) => ({
    ...version,
    ...copy[version.id],
  }));
}

export function getLatestVersion(locale: Locale = DEFAULT_LOCALE): DocVersion {
  return getVersions(locale)[0];
}

export const SECTION_ORDER = [
  "demarrage",
  "concepts",
  "fonctionnalites",
  "cli",
  "reference",
  "guides",
  "exemples",
  "versions",
] as const;

export type SectionId = (typeof SECTION_ORDER)[number];

interface SectionMeta {
  title: string;
  description?: string;
}

const SECTION_META: Record<Locale, Record<SectionId, SectionMeta>> = {
  fr: {
    demarrage: {
      title: "Démarrage",
      description: "Installer, créer et lancer un projet.",
    },
    concepts: {
      title: "Concepts",
      description: "Les briques du framework et leur cycle de vie.",
    },
    fonctionnalites: {
      title: "Fonctionnalités",
      description: "Les capacités prêtes à l'emploi de Raiton.",
    },
    cli: { title: "CLI", description: "Créer, générer, inspecter et livrer." },
    reference: {
      title: "Référence",
      description: "Décorateurs, API, configuration et types.",
    },
    guides: {
      title: "Guides",
      description: "Des parcours complets, du prototype à la production.",
    },
    exemples: {
      title: "Exemples",
      description: "Des projets complets, exécutables et testés pour chaque fonctionnalité.",
    },
    versions: {
      title: "Versions",
      description: "Notes de version et politique de support.",
    },
  },
  en: {
    demarrage: {
      title: "Getting started",
      description: "Install, create and run a project.",
    },
    concepts: {
      title: "Concepts",
      description: "The framework's building blocks and their lifecycle.",
    },
    fonctionnalites: {
      title: "Features",
      description: "Raiton's ready-to-use capabilities.",
    },
    cli: { title: "CLI", description: "Create, generate, inspect and ship." },
    reference: {
      title: "Reference",
      description: "Decorators, API, configuration and types.",
    },
    guides: {
      title: "Guides",
      description: "End-to-end journeys from prototype to production.",
    },
    exemples: {
      title: "Examples",
      description: "Complete, runnable and tested projects for every feature.",
    },
    versions: {
      title: "Versions",
      description: "Release notes and support policy.",
    },
  },
};

export function getSectionMeta(locale: Locale = DEFAULT_LOCALE): Record<SectionId, SectionMeta> {
  return SECTION_META[locale] ?? SECTION_META[DEFAULT_LOCALE];
}

/** Client-safe section label lookup (no filesystem imports). */
export function getSectionLabel(
  section: string,
  locale: Locale = DEFAULT_LOCALE,
): string {
  const meta = getSectionMeta(locale);
  return (
    meta[section as SectionId]?.title ??
    section.charAt(0).toUpperCase() + section.slice(1)
  );
}

export function getVersion(
  id: string,
  locale: Locale = DEFAULT_LOCALE,
): DocVersion | undefined {
  return getVersions(locale).find((version) => version.id === id);
}

export function getVersionOrLatest(
  id?: string,
  locale: Locale = DEFAULT_LOCALE,
): DocVersion {
  return (id && getVersion(id, locale)) || getLatestVersion(locale);
}

function toNumber(value: string): number[] {
  return value
    .split(".")
    .map((part) => Number.parseInt(part, 10))
    .map((part) => (Number.isFinite(part) ? part : 0));
}

/** Compare a page's `since` value with a documentation version. */
export function isSince(since: string | undefined, version: string): boolean {
  if (!since) return true;
  const a = toNumber(since);
  const b = toNumber(version);
  const size = Math.max(a.length, b.length);
  for (let i = 0; i < size; i += 1) {
    const left = a[i] ?? 0;
    const right = b[i] ?? 0;
    if (left !== right) return left <= right;
  }
  return true;
}

export function isLatest(version: string): boolean {
  return version === VERSIONS_BASE[0].id;
}

/**
 * True when a page was introduced in the current (latest) version.
 *
 * New pages are flagged automatically as soon as they declare
 * `since: "<latest version id>"`. When a new version becomes latest,
 * pages introduced in that version are picked up without code changes.
 */
export function isNewInVersion(
  since: string | undefined,
  version: DocVersion,
): boolean {
  return version.status === "latest" && since === version.id;
}
