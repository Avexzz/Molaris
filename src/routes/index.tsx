import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Atom, Beaker, FlaskConical, NotebookPen, Sigma, Timer } from "lucide-react";
import { ArcanePanel, ModuleBadge, SectionDivider } from "@/components/ArcanePanel";
import { AssetFrame } from "@/components/AssetFrame";
import { ModuleStack } from "@/components/ModuleStack";
import { ReactionCore } from "@/components/ReactionCore";
import { ToolRack } from "@/components/ToolRack";
import { TransmutationDetail } from "@/components/TransmutationDetail";
import { StatusLamp } from "@/components/StatusLamp";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Lab Deck — Molaris" },
      {
        name: "description",
        content: "A local workbench for chemical thought.",
      },
    ],
  }),
  component: Overview,
});

const TOOLS = [
  { name: "Molar Mass", formula: "g/mol", icon: Beaker, status: "active" as const },
  { name: "Dilution", formula: "C₁V₁=C₂V₂", icon: FlaskConical, status: "planned" as const },
  { name: "Equations", formula: "coefficient solver", icon: Sigma, status: "active" as const },
  { name: "Periodic Table", formula: "118 elements", icon: Atom, status: "active" as const },
  { name: "Lab Notes", formula: "local ledger", icon: NotebookPen, status: "planned" as const },
  { name: "Timers", formula: "reaction clock", icon: Timer, status: "planned" as const },
];

function Overview() {
  const navigate = useNavigate();

  const toolRoutes: Record<string, string> = {
    "Molar Mass": "/calculators",
    "Periodic Table": "/periodic-table",
    Equations: "/equations",
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <header className="deck-header">
        <div>
          <div className="mb-2 flex items-center gap-2 font-mono text-[8px] tracking-[0.32em] text-copper/80">
            <span className="h-1.5 w-1.5 bg-copper" />
            MOLARIS / BUILD 021
          </div>
          <h1 className="max-w-2xl text-2xl font-semibold tracking-[-0.03em] text-foreground">
            A local workbench for chemical thought.
          </h1>
          <p className="mt-2 max-w-xl text-xs leading-relaxed text-muted-foreground">
            Three working instruments: a molar-mass formula engine, a full 118-element periodic
            table, and a chemical equation balancer with exact linear algebra.
          </p>
        </div>
        <div className="build-plate">
          <span className="text-positive">SHELL ONLINE</span>
          <span className="text-cyan">MOLAR MASS / READY</span>
          <span className="text-cyan">EQUATIONS / READY</span>
          <span className="text-copper">PERIODIC DATA / 118</span>
          <span className="text-muted-foreground/40">NETWORK / DISABLED</span>
        </div>
      </header>

      <SectionDivider />

      {/* Main layout: Reaction Core + Modules */}
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        {/* Left: Module stack + instruments */}
        <div className="space-y-4">
          <ArcanePanel title="WORKBENCH INDEX" hint="local engines" serial="WI-001">
            <ModuleStack />
          </ArcanePanel>

          {/* Instrument bay */}
          <ArcanePanel title="INSTRUMENT BAY" hint="active modules" serial="IB-001">
            <ToolRack
              tools={TOOLS.map((t) => ({
                ...t,
                onClick: toolRoutes[t.name]
                  ? () => navigate({ to: toolRoutes[t.name] })
                  : undefined,
              }))}
            />
          </ArcanePanel>
        </div>

        {/* Right: Reaction Core */}
        <div className="space-y-4">
          <ArcanePanel title="REACTION CORE" hint="idle" variant="screen" serial="RC-001">
            <div className="reaction-core-frame relative grid min-h-[300px] place-items-center overflow-hidden">
              <div className="absolute inset-0 tech-grid opacity-40" />
              <AssetFrame
                src="/assets/transmutation-loop.gif"
                width={240}
                height={240}
                pixelated
                decorative
                fallback={<ReactionCore size={240} />}
              />
              <TransmutationDetail size={72} className="absolute bottom-3 right-3" />
              <div className="absolute bottom-2 left-2 font-mono text-[7px] tracking-[0.22em] text-muted-foreground/40">
                CORE / STANDBY
              </div>
            </div>
            <div className="mt-2 grid grid-cols-3 gap-1">
              <StatusCell label="RUNTIME" value="LOCAL" tone="positive" />
              <StatusCell label="STATE" value="IDLE" />
              <StatusCell label="BUILD" value="0.3.1" />
            </div>
          </ArcanePanel>

          {/* System status */}
          <ArcanePanel title="SYSTEM" hint="status" variant="cartridge" serial="SY-001">
            <div className="space-y-2">
              <SystemRow label="ENGINE" status="ready" value="MOLAR MASS" />
              <SystemRow label="ENGINE" status="ready" value="EQUATIONS" />
              <SystemRow label="ENGINE" status="ready" value="PERIODIC TABLE" />
              <SystemRow label="ENGINE" status="planned" value="DILUTION" />
              <SystemRow label="ENGINE" status="planned" value="IDEAL GAS" />
            </div>
          </ArcanePanel>
        </div>
      </div>

      <SectionDivider label="RELEASE HISTORY" />

      <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
        <ReleasePanel />
        <PrinciplesPanel />
      </div>
    </div>
  );
}

function StatusCell({ label, value, tone }: { label: string; value: string; tone?: "positive" }) {
  return (
    <div className="border border-border bg-panel-elevated px-2 py-1.5">
      <div className="font-mono text-[7px] tracking-[0.2em] text-muted-foreground/40">{label}</div>
      <div className={`mt-0.5 font-mono text-[9px] ${tone ? "text-positive" : "text-foreground"}`}>
        {value}
      </div>
    </div>
  );
}

function SystemRow({
  label,
  status,
  value,
}: {
  label: string;
  status: "ready" | "planned";
  value: string;
}) {
  return (
    <div className="flex items-center justify-between border-b border-border/50 py-1 last:border-0">
      <div className="flex items-center gap-2">
        <StatusLamp color={status === "ready" ? "cyan" : "off"} size={3} />
        <span className="font-mono text-[9px] text-muted-foreground/50">{label}</span>
        <span className="font-mono text-[10px] text-foreground">{value}</span>
      </div>
      <ModuleBadge tone={status === "ready" ? "positive" : "planned"}>
        {status === "ready" ? "READY" : "PLANNED"}
      </ModuleBadge>
    </div>
  );
}

function ReleasePanel() {
  return (
    <ArcanePanel title="RELEASE RAIL" hint="version history" serial="RR-001">
      <div className="space-y-3">
        <ReleaseRow
          version="0.1"
          title="Interface shell"
          description="Desktop frame, navigation, appearance settings and local architecture."
        />
        <ReleaseRow
          version="0.2"
          title="Molar Mass & periodic data"
          description="Formula parser, molar-mass engine and full 118-element periodic table."
        />
        <ReleaseRow
          version="0.3"
          title="Equation balancer"
          description="Chemical equation balancing with exact linear algebra and element conservation."
        />
        <ReleaseRow
          version="0.3.1"
          title="Visual identity"
          description="Pixel alchemy laboratory aesthetic, instrument panels and cohesive design system."
          current
        />
      </div>
    </ArcanePanel>
  );
}

function ReleaseRow({
  version,
  title,
  description,
  current = false,
}: {
  version: string;
  title: string;
  description: string;
  current?: boolean;
}) {
  return (
    <div className="grid grid-cols-[42px_1fr_auto] items-start gap-3 border-b border-border/50 pb-3 last:border-0 last:pb-0">
      <span
        className={`font-mono text-[9px] ${current ? "text-cyan" : "text-muted-foreground/50"}`}
      >
        {version}
      </span>
      <div>
        <div className="text-xs font-medium text-foreground">{title}</div>
        <p className="mt-1 text-[10px] leading-relaxed text-muted-foreground/60">{description}</p>
      </div>
      {current && <ModuleBadge tone="positive">CURRENT</ModuleBadge>}
    </div>
  );
}

function PrinciplesPanel() {
  return (
    <ArcanePanel title="OPERATING PRINCIPLES" hint="fixed constraints" serial="OP-001">
      <div className="grid gap-2 sm:grid-cols-2">
        {[
          ["01", "Local first", "No account, cloud or remote database."],
          ["02", "Transparent", "No invented chemistry or pretend calculations."],
          ["03", "Fast", "Small bundle and restrained animation."],
          ["04", "Ownable", "Plain files, export paths and offline state."],
        ].map(([number, title, text]) => (
          <div key={number} className="border border-border bg-panel-inner p-2.5">
            <span className="font-mono text-[8px] text-copper/60">{number}</span>
            <div className="mt-2 text-xs font-medium text-foreground">{title}</div>
            <p className="mt-1 text-[10px] leading-relaxed text-muted-foreground/60">{text}</p>
          </div>
        ))}
      </div>
    </ArcanePanel>
  );
}
