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
  { id: "6.14", label: "v6.14", tag: "v6.14.0-beta.33", status: "latest" },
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
    "6.14": {
      released: "30 novembre 2026",
      headline: "Kits ORM et CLI extensible",
      summary:
        "Raiton 6.14 génère des kits d'intégration Prisma, Drizzle, TypeORM, Kysely et Sequelize, et ouvre le CLI au projet : commandes versionnées dans .raiton/cli et extensions de packages déclarées dans main.cli.ts.",
      highlights: [
        "Générateurs orm:prisma, orm:drizzle, orm:typeorm, orm:kysely, orm:sequelize",
        "Provider DI, dépôt générique et service transactionnel",
        "Commandes de projet dans .raiton/cli/commands",
        "Packages CLI via main.cli.ts et defineCli()",
        "Générateur command et doctor --fix pour .gitignore",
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
    "6.14": {
      released: "November 30, 2026",
      headline: "ORM kits and an extensible CLI",
      summary:
        "Raiton 6.14 generates Prisma, Drizzle, TypeORM, Kysely and Sequelize integration kits, and opens the CLI to the project: versioned commands in .raiton/cli and package extensions declared in main.cli.ts.",
      highlights: [
        "orm:prisma, orm:drizzle, orm:typeorm, orm:kysely, orm:sequelize generators",
        "DI provider, generic repository and transactional service",
        "Project commands in .raiton/cli/commands",
        "CLI packages via main.cli.ts and defineCli()",
        "command generator and doctor --fix for .gitignore",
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
