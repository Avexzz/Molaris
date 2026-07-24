import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Atom, Beaker, FlaskConical, NotebookPen, Sigma, Timer } from "lucide-react";
import { ArcanePanel, ModuleBadge, SectionDivider } from "@/components/ArcanePanel";
import { AssetFrame } from "@/components/AssetFrame";
import { ModuleStack } from "@/components/ModuleStack";
import { ReactionCore } from "@/components/ReactionCore";
import { ToolRack } from "@/components/ToolRack";
import { TransmutationDetail } from "@/components/TransmutationDetail";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Lab Deck — Molaris" },
      {
        name: "description",
        content: "The initial interface shell for the Molaris local chemistry workspace.",
      },
    ],
  }),
  component: Overview,
});

const TOOLS = [
  { name: "Molar Mass", formula: "g/mol", icon: Beaker, status: "active" as const },
  { name: "Dilution", formula: "C₁V₁=C₂V₂", icon: FlaskConical, status: "planned" as const },
  { name: "Equations", formula: "coefficient solver", icon: Sigma, status: "planned" as const },
  { name: "Periodic Table", formula: "118 elements", icon: Atom, status: "active" as const },
  { name: "Lab Notes", formula: "local ledger", icon: NotebookPen, status: "planned" as const },
  { name: "Timers", formula: "reaction clock", icon: Timer, status: "planned" as const },
];

function Overview() {
  const navigate = useNavigate();

  const toolRoutes: Record<string, string> = {
    "Molar Mass": "/calculators",
    "Periodic Table": "/periodic-table",
  };

  return (
    <div className="space-y-5">
      <header className="deck-header">
        <div>
          <div className="mb-2 flex items-center gap-2 font-mono text-[8px] tracking-[0.32em] text-copper">
            <span className="h-1.5 w-1.5 bg-copper" />
            MOLARIS / BUILD 001
          </div>
          <h1 className="max-w-2xl text-2xl font-semibold tracking-[-0.03em] text-foreground">
            A local workbench for chemical thought.
          </h1>
          <p className="mt-2 max-w-xl text-xs leading-relaxed text-muted-foreground">
            The first working instruments arrive: a molar-mass formula engine with full 118-element
            periodic data and a complete periodic table browser.
          </p>
        </div>
        <div className="build-plate">
          <span className="text-positive">SHELL ONLINE</span>
          <span className="text-cyan">MOLAR MASS / READY</span>
          <span className="text-copper">PERIODIC DATA / 118</span>
          <span>NETWORK / DISABLED</span>
        </div>
      </header>

      <SectionDivider />

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <ArcanePanel title="WORKBENCH INDEX" hint="public preview / no simulated results">
          <ModuleStack />
        </ArcanePanel>

        <ArcanePanel title="REACTION CORE" hint="idle state" variant="screen">
          <div className="relative grid min-h-[285px] place-items-center overflow-hidden border border-border bg-background">
            <div className="absolute inset-0 tech-grid opacity-60" />
            <AssetFrame
              src="/assets/transmutation-loop.gif"
              width={240}
              height={240}
              pixelated
              decorative
              fallback={<ReactionCore size={228} />}
            />
            <TransmutationDetail size={72} className="absolute bottom-3 right-3" />
            <div className="absolute bottom-2 left-2 font-mono text-[7px] tracking-[0.22em] text-muted-foreground/60">
              CORE / STANDBY
            </div>
          </div>
          <div className="mt-2 grid grid-cols-3 gap-1.5">
            <StatusCell label="RUNTIME" value="LOCAL" tone="positive" />
            <StatusCell label="STATE" value="IDLE" />
            <StatusCell label="BUILD" value="0.1.0" />
          </div>
        </ArcanePanel>
      </div>

      <SectionDivider label="INSTRUMENT BAY" />

      <ArcanePanel title="MODULE CASSETTES" hint="functional engines and interface slots">
        <ToolRack
          tools={TOOLS.map((t) => ({
            ...t,
            onClick: toolRoutes[t.name] ? () => navigate({ to: toolRoutes[t.name] }) : undefined,
          }))}
        />
      </ArcanePanel>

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
      <div className="font-mono text-[7px] tracking-[0.2em] text-muted-foreground/50">{label}</div>
      <div className={`mt-0.5 font-mono text-[9px] ${tone ? "text-positive" : "text-foreground"}`}>
        {value}
      </div>
    </div>
  );
}

function ReleasePanel() {
  return (
    <ArcanePanel title="RELEASE RAIL" hint="deliberately small first build">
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
          current
        />
        <ReleaseRow
          version="0.3"
          title="Visual assets"
          description="Original pixel art, low-FPS loops and specimen details."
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
    <div className="grid grid-cols-[42px_1fr_auto] items-start gap-3 border-b border-border pb-3 last:border-0 last:pb-0">
      <span className={`font-mono text-[9px] ${current ? "text-cyan" : "text-muted-foreground"}`}>
        {version}
      </span>
      <div>
        <div className="text-xs font-medium text-foreground">{title}</div>
        <p className="mt-1 text-[10px] leading-relaxed text-muted-foreground">{description}</p>
      </div>
      {current && <ModuleBadge tone="positive">CURRENT</ModuleBadge>}
    </div>
  );
}

function PrinciplesPanel() {
  return (
    <ArcanePanel title="OPERATING PRINCIPLES" hint="fixed constraints">
      <div className="grid gap-2 sm:grid-cols-2">
        {[
          ["01", "Local first", "No account, cloud or remote database."],
          ["02", "Transparent", "No invented chemistry or pretend calculations."],
          ["03", "Fast", "Small bundle and restrained animation."],
          ["04", "Ownable", "Plain files, export paths and offline state."],
        ].map(([number, title, text]) => (
          <div key={number} className="border border-border bg-panel-inner p-2.5">
            <span className="font-mono text-[8px] text-copper">{number}</span>
            <div className="mt-2 text-xs font-medium text-foreground">{title}</div>
            <p className="mt-1 text-[10px] leading-relaxed text-muted-foreground">{text}</p>
          </div>
        ))}
      </div>
    </ArcanePanel>
  );
}
