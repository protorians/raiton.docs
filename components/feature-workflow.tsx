import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ScrollCraftStage } from "@/components/scroll-craft-stage";
import {
  getMessages,
  interpolate,
  localizePath,
  type Locale,
  type Messages,
} from "@/lib/i18n";

type GroupKey = "runtime" | "api" | "async" | "production";

const GROUP_ORDER: GroupKey[] = ["runtime", "api", "async", "production"];

const GROUP_COLOR: Record<GroupKey, string> = {
  runtime: "#86e0a8",
  api: "#f4caa4",
  async: "#ff8fa8",
  production: "#9db8ff",
};

const FEATURE_GROUP: Record<string, GroupKey> = {
  runtimes: "runtime",
  injection: "runtime",
  modules: "runtime",
  ports: "runtime",
  contracts: "api",
  graphql: "api",
  authentication: "api",
  mcp: "api",
  agents: "api",
  scheduler: "async",
  events: "async",
  queues: "async",
  cqrs: "async",
  observability: "production",
  orm: "production",
  hooks: "production",
  vault: "production",
  kits: "production",
};

type FlowNodeKey = keyof Messages["home"]["featuresSection"]["flow"]["nodes"];

type FlowNode = {
  key: FlowNodeKey;
  x: number;
  y: number;
  width: number;
  tone: GroupKey;
  accent?: boolean;
};

/** Positions are percentages of the canvas, so the schema scales as one drawing. */
const NODES: FlowNode[] = [
  { key: "request", x: 10, y: 50, width: 132, tone: "runtime" },
  { key: "auth", x: 35, y: 15, width: 150, tone: "api" },
  { key: "router", x: 35, y: 50, width: 164, tone: "runtime", accent: true },
  { key: "modules", x: 35, y: 85, width: 150, tone: "runtime" },
  { key: "contract", x: 62, y: 15, width: 164, tone: "api", accent: true },
  { key: "controller", x: 62, y: 50, width: 152, tone: "async" },
  { key: "service", x: 62, y: 85, width: 152, tone: "async" },
  { key: "openapi", x: 87, y: 15, width: 164, tone: "api" },
  { key: "response", x: 87, y: 50, width: 148, tone: "runtime", accent: true },
  { key: "events", x: 87, y: 85, width: 164, tone: "async" },
];

const NODE_BY_KEY = Object.fromEntries(NODES.map((node) => [node.key, node])) as Record<
  FlowNodeKey,
  FlowNode
>;

const COLUMNS: Array<{ key: keyof Messages["home"]["featuresSection"]["flow"]["columns"]; x: number }> = [
  { key: "ingress", x: 10 },
  { key: "core", x: 35 },
  { key: "execution", x: 62 },
  { key: "output", x: 87 },
];

type FlowEdge = {
  d: string;
  live?: boolean;
  dashed?: boolean;
};

/** Edges are drawn in the canvas viewBox (1000 × 560). */
const EDGES: FlowEdge[] = [
  { d: "M100,280 C180,280 260,280 350,280", live: true },
  { d: "M350,84 L350,280", dashed: true },
  { d: "M350,476 L350,280", dashed: true },
  { d: "M350,280 C450,280 500,84 620,84", live: true },
  { d: "M350,280 L620,280", live: true },
  { d: "M620,84 L620,280" },
  { d: "M620,84 L870,84", dashed: true },
  { d: "M620,280 L620,476", live: true },
  { d: "M620,476 C720,476 780,280 870,280", live: true },
  { d: "M620,476 L870,476", dashed: true },
];

const MAIN_PATH: FlowNodeKey[] = [
  "request",
  "router",
  "contract",
  "controller",
  "service",
  "response",
];

const BRANCHES: FlowNodeKey[] = ["auth", "modules", "openapi", "events"];

/** Ordre de révélation des nœuds, dans le sens du parcours de requête. */
const NODE_CUE_ORDER: FlowNodeKey[] = [
  "request",
  "router",
  "contract",
  "controller",
  "service",
  "response",
  "auth",
  "modules",
  "openapi",
  "events",
];

function cueFor(key: FlowNodeKey): string {
  return (0.12 + NODE_CUE_ORDER.indexOf(key) * 0.024).toFixed(2);
}

type FeatureWorkflowProps = {
  labels: Messages["home"]["featuresSection"];
  features: Messages["home"]["features"];
  locale: Locale;
  version: string;
  newSlugs: string[];
};

export function FeatureWorkflow({
  labels,
  features,
  locale,
  version,
  newSlugs,
}: FeatureWorkflowProps) {
  const messages = getMessages(locale);
  const flow = labels.flow;
  const groupOf = (key: string): GroupKey => FEATURE_GROUP[key] ?? "runtime";
  const groupCounts = GROUP_ORDER.map((group) => ({
    group,
    count: features.filter((feature) => groupOf(feature.key) === group).length,
  }));
  const maxCount = Math.max(...groupCounts.map((item) => item.count), 1);

  const renderNode = (node: FlowNode) => {
    const data = flow.nodes[node.key];
    const color = GROUP_COLOR[node.tone];

    return (
      <div
        key={node.key}
        className="absolute z-10 -translate-x-1/2 -translate-y-1/2"
        style={{ left: `${node.x}%`, top: `${node.y}%`, width: node.width }}
      >
        <div
          className="rounded-xl border px-3 py-2.5"
          data-sc-cue={cueFor(node.key)}
          data-sc-rise="0.45"
          style={{
            borderColor: node.accent ? `${color}66` : "rgba(255,255,255,.12)",
            background: node.accent
              ? `linear-gradient(180deg, ${color}1f, rgba(12,7,10,.96))`
              : "linear-gradient(180deg, rgba(28,17,21,.96), rgba(12,7,10,.96))",
            boxShadow: node.accent
              ? `inset 0 1px 0 rgba(255,255,255,.08), 0 18px 40px -28px ${color}aa`
              : "inset 0 1px 0 rgba(255,255,255,.06), 0 14px 34px -28px rgba(0,0,0,.9)",
          }}
        >
          <div className="flex items-center gap-1.5">
            <span
              className="h-1.5 w-1.5 shrink-0 rounded-full"
              style={{ background: color, boxShadow: `0 0 9px ${color}80` }}
              aria-hidden
            />
            <span className="truncate text-[11.5px] font-semibold text-white/90">
              {data.title}
            </span>
            {data.badge && (
              <span
                className="ml-auto shrink-0 font-mono text-[7px] uppercase tracking-[0.1em]"
                style={{ color }}
              >
                {data.badge}
              </span>
            )}
          </div>
          <p className="mt-0.5 truncate pl-3 font-mono text-[8px] text-white/40">
            {data.sub}
          </p>
        </div>
      </div>
    );
  };

  return (
    <ScrollCraftStage key={locale}>
      <div
        className="relative overflow-hidden rounded-[22px] border border-white/[0.13] bg-[linear-gradient(180deg,#181015_0%,#0b0609_58%,#070408_100%)] shadow-[inset_0_1px_0_rgba(255,255,255,.09),0_2px_10px_rgba(0,0,0,.4),0_50px_120px_-50px_rgba(0,0,0,.85)]"
        data-sc-act="flow"
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-60"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(255,255,255,.026) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,.026) 1px, transparent 1px)",
            backgroundSize: "46px 46px",
            maskImage:
              "radial-gradient(ellipse 90% 80% at 70% 0%, #000 20%, transparent 78%)",
          }}
          aria-hidden
        />
        <div
          className="pointer-events-none absolute -right-32 -top-44 h-[440px] w-[440px] rounded-full bg-[radial-gradient(circle,rgba(241,90,129,.18),transparent_66%)] blur-2xl"
          aria-hidden
        />

        <div
          className="relative z-[1] flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-white/[0.09] bg-white/[0.02] px-5 py-3"
          data-sc-cue="0.04"
          data-sc-rise="0.2"
        >
          <span className="inline-flex items-center gap-2 font-mono text-[9.5px] font-semibold uppercase tracking-[0.18em] text-white/55">
            <span className="h-1.5 w-1.5 animate-soft-pulse rounded-full bg-[#86e0a8] shadow-[0_0_10px_#86e0a8]" />
            {flow.label}
          </span>
          <span className="ml-auto font-mono text-[9px] uppercase tracking-[0.16em] text-white/35">
            {interpolate(labels.modulesLabel, { count: features.length })}
            <span className="hidden sm:inline">
              <span className="mx-2 text-white/20">/</span>
              {flow.meta}
            </span>
          </span>
        </div>

        <div className="relative z-[1] grid xl:grid-cols-[260px_minmax(0,1fr)] 2xl:grid-cols-[290px_minmax(0,1fr)]">
          <aside
            className="hidden border-white/[0.08] p-5 xl:block xl:border-r xl:p-6"
            data-sc-cue="0.08"
            data-sc-rise="0.3"
          >
            <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.18em] text-white/35">
              {labels.mapLabel}
            </p>

            <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-white/[0.12] bg-white/[0.045] px-3 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,.08)]">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-[rgba(241,90,129,.14)] font-mono text-[11px] font-bold text-[#ff9db0]">
                R
              </span>
              <div className="min-w-0">
                <p className="font-mono text-[8px] uppercase tracking-[0.16em] text-white/35">
                  root
                </p>
                <p className="truncate text-[12px] font-medium text-white/85">
                  {labels.coreLabel}
                </p>
              </div>
              <span className="ml-auto shrink-0 rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[8.5px] text-white/50">
                {version}
              </span>
            </div>

            <div className="relative ml-[13px] mt-3 border-l border-white/[0.12] pl-4">
              {groupCounts.map(({ group, count }) => (
                <div key={group} className="relative py-1.5">
                  <span
                    className="absolute -left-[21px] top-[13px] h-px w-4 bg-white/[0.14]"
                    aria-hidden
                  />
                  <div className="flex items-center gap-2">
                    <span
                      className="h-1.5 w-1.5 shrink-0 rounded-full"
                      style={{
                        background: GROUP_COLOR[group],
                        boxShadow: `0 0 10px ${GROUP_COLOR[group]}80`,
                      }}
                      aria-hidden
                    />
                    <span className="truncate text-[11.5px] text-white/70">
                      {labels.groups[group]}
                    </span>
                    <span className="ml-auto font-mono text-[9px] tabular-nums text-white/35">
                      {String(count).padStart(2, "0")}
                    </span>
                  </div>
                  <div className="mt-1.5 h-[3px] overflow-hidden rounded-full bg-white/[0.06]">
                    <div
                      className="h-full rounded-full opacity-70"
                      style={{
                        width: `${Math.max((count / maxCount) * 100, 12)}%`,
                        background: GROUP_COLOR[group],
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 border-t border-white/[0.08] pt-4">
              <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.18em] text-white/35">
                {labels.glanceLabel}
              </p>
              <dl className="mt-1">
                {labels.facts.map((fact) => (
                  <div
                    key={fact.label}
                    className="flex items-center justify-between gap-3 border-b border-white/[0.05] py-2 last:border-b-0 last:pb-0"
                  >
                    <dt className="text-[10.5px] text-white/40">{fact.label}</dt>
                    <dd className="flex shrink-0 items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-[0.08em] text-white/70">
                      <span className="h-1 w-1 rounded-full bg-[#86e0a8]" aria-hidden />
                      {fact.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </aside>

          <div className="min-w-0">
            <div className="relative hidden h-[560px] lg:block">
              <div
                className="absolute inset-x-0 top-2 z-[2]"
                data-sc-cue="0.12"
                data-sc-rise="0.2"
                aria-hidden
              >
                {COLUMNS.map((column) => (
                  <span
                    key={column.key}
                    className="absolute -translate-x-1/2 font-mono text-[8px] uppercase tracking-[0.18em] text-white/25"
                    style={{ left: `${column.x}%` }}
                  >
                    {flow.columns[column.key]}
                  </span>
                ))}
              </div>

              <svg
                className="absolute inset-0 h-full w-full"
                viewBox="0 0 1000 560"
                preserveAspectRatio="none"
                data-sc-reveal="left"
                data-sc-reveal-at="0.06 0.44"
                aria-hidden
              >
                {EDGES.map((edge, index) => (
                  <path
                    key={index}
                    d={edge.d}
                    className={`workflow-edge${
                      edge.live ? " workflow-edge--live" : edge.dashed ? " workflow-edge--dashed" : ""
                    }`}
                  />
                ))}
              </svg>

              {NODES.map(renderNode)}

              <span
                className="absolute bottom-3 left-5 font-mono text-[8px] uppercase tracking-[0.16em] text-white/22"
                data-sc-cue="0.44"
                data-sc-rise="0.2"
              >
                {interpolate(flow.stats, { nodes: NODES.length, edges: EDGES.length })}
              </span>
            </div>

            <div className="p-5 lg:hidden">
              <p
                className="font-mono text-[9px] font-semibold uppercase tracking-[0.18em] text-white/35"
                data-sc-cue="0.12"
                data-sc-rise="0.2"
              >
                {flow.pathLabel}
              </p>

              <ol className="mt-4">
                {MAIN_PATH.map((key, index) => {
                  const data = flow.nodes[key];
                  const color = GROUP_COLOR[NODE_BY_KEY[key].tone];

                  return (
                    <li
                      key={key}
                      className="relative flex gap-3 pb-4 last:pb-0"
                      data-sc-cue={(0.16 + index * 0.03).toFixed(2)}
                      data-sc-rise="0.35"
                    >
                      {index < MAIN_PATH.length - 1 && (
                        <span
                          className="absolute left-[4.5px] top-3 h-[calc(100%-0.75rem)] w-px bg-gradient-to-b from-white/20 to-white/[0.04]"
                          aria-hidden
                        />
                      )}
                      <span
                        className="relative mt-[5px] h-2.5 w-2.5 shrink-0 rounded-full border"
                        style={{
                          backgroundColor: color,
                          borderColor: `${color}88`,
                          boxShadow: `0 0 8px ${color}66`,
                        }}
                        aria-hidden
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className="truncate text-[12.5px] font-semibold text-white/90">
                            {data.title}
                          </p>
                          {data.badge && (
                            <span
                              className="shrink-0 rounded border border-white/10 bg-white/[0.04] px-1 py-px font-mono text-[7px] uppercase tracking-[0.1em]"
                              style={{ color }}
                            >
                              {data.badge}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 truncate font-mono text-[9px] text-white/40">
                          {data.sub}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ol>

              <div className="mt-5 border-t border-white/[0.08] pt-4">
                <p
                  className="font-mono text-[8px] uppercase tracking-[0.18em] text-white/30"
                  data-sc-cue="0.4"
                  data-sc-rise="0.2"
                >
                  {flow.branches}
                </p>
                <div className="mt-2 grid grid-cols-2 gap-1.5">
                  {BRANCHES.map((key, index) => {
                    const data = flow.nodes[key];
                    const color = GROUP_COLOR[NODE_BY_KEY[key].tone];

                    return (
                      <div
                        key={key}
                        className="min-w-0 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-2"
                        data-sc-cue={(0.42 + index * 0.02).toFixed(2)}
                        data-sc-rise="0.3"
                      >
                        <div className="flex items-center gap-1.5">
                          <span
                            className="h-1.5 w-1.5 shrink-0 rounded-full"
                            style={{ background: color }}
                            aria-hidden
                          />
                          <p className="truncate text-[10.5px] font-medium text-white/80">
                            {data.title}
                          </p>
                        </div>
                        <p className="mt-0.5 truncate pl-3 font-mono text-[8px] text-white/35">
                          {data.sub}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-[1] border-t border-white/[0.09] bg-white/[0.015] px-5 py-4">
          <div
            className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2"
            data-sc-cue="0.42"
            data-sc-rise="0.2"
          >
            <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.16em] text-white/40">
              {interpolate(flow.patchBay, { count: features.length })}
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
              {GROUP_ORDER.map((group) => (
                <span
                  key={group}
                  className="inline-flex items-center gap-1.5 font-mono text-[8.5px] uppercase tracking-[0.12em] text-white/40"
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ background: GROUP_COLOR[group] }}
                    aria-hidden
                  />
                  {labels.groups[group]}
                </span>
              ))}
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {features.map((feature, index) => {
              const isNew = newSlugs.includes(feature.key);

              return (
                <Link
                  key={feature.key}
                  href={localizePath(locale, `/docs/${version}/${feature.key}`)}
                  title={feature.description}
                  className="group inline-flex items-center gap-1.5 rounded-md border border-white/[0.08] bg-white/[0.025] px-2 py-1 text-[9.5px] text-white/55 transition-colors duration-200 hover:border-white/20 hover:bg-white/[0.05] hover:text-white/90"
                  data-sc-cue={(0.44 + index * 0.0045).toFixed(3)}
                  data-sc-rise="0.2"
                >
                  <span
                    className="h-1.5 w-1.5 shrink-0 rounded-full"
                    style={{ background: GROUP_COLOR[groupOf(feature.key)] }}
                    aria-hidden
                  />
                  {feature.title}
                  {isNew && (
                    <span className="rounded bg-[rgba(241,90,129,.16)] px-1 py-px font-mono text-[7px] uppercase tracking-[0.08em] text-[#ff9db0]">
                      {messages.docs.new}
                    </span>
                  )}
                  <ArrowRight className="h-2.5 w-2.5 -ml-1 opacity-0 transition-all duration-200 group-hover:ml-0 group-hover:opacity-50" />
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </ScrollCraftStage>
  );
}
