import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  Atom,
  Beaker,
  Boxes,
  FlaskConical,
  NotebookPen,
  ShieldCheck,
  Sigma,
  Thermometer,
  Timer,
} from "lucide-react";
import { ArcanePanel, ModuleBadge, SectionDivider } from "@/components/ArcanePanel";
import { ModuleStack } from "@/components/ModuleStack";
import { ReactionCore } from "@/components/ReactionCore";
import { ToolRack } from "@/components/ToolRack";
import { StatusLamp } from "@/components/StatusLamp";
import { PixelFamiliar, TransmutationApparatus } from "@/components/pixel/PixelAssets";
import { useTranslation } from "@/lib/i18n";
import { usePreferences } from "@/lib/preferences";
import { APP_VERSION, APP_BUILD_CODE } from "@/lib/version";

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

function Overview() {
  const { t } = useTranslation();
  const [prefs] = usePreferences();
  const navigate = useNavigate();
  const [stoichiometryRecords, setStoichiometryRecords] = useState(readStoichiometryCount);

  useEffect(() => {
    const update = () => setStoichiometryRecords(readStoichiometryCount());
    window.addEventListener("storage", update);
    window.addEventListener("molaris:stoichiometry-updated", update);
    return () => {
      window.removeEventListener("storage", update);
      window.removeEventListener("molaris:stoichiometry-updated", update);
    };
  }, []);

  const toolNames = t((d) => d.toolNames);
  const TOOLS = [
    { name: toolNames.molarMass, formula: "g/mol", icon: Beaker, status: "active" as const },
    {
      name: toolNames.stoichiometry,
      formula: "ξ = min(nᵢ/νᵢ)",
      icon: Sigma,
      status: "active" as const,
    },
    {
      name: toolNames.dilution,
      formula: "C₁V₁=C₂V₂",
      icon: FlaskConical,
      status: "active" as const,
    },
    { name: toolNames.idealGas, formula: "PV=nRT", icon: Thermometer, status: "active" as const },
    {
      name: toolNames.equations,
      formula: "coefficient solver",
      icon: Sigma,
      status: "active" as const,
    },
    {
      name: toolNames.periodicTable,
      formula: "118 elements",
      icon: Atom,
      status: "active" as const,
    },
    {
      name: toolNames.labNotes,
      formula: "local ledger",
      icon: NotebookPen,
      status: "active" as const,
    },
    { name: toolNames.timers, formula: "reaction clock", icon: Timer, status: "active" as const },
    {
      name: toolNames.prep,
      formula: "target → recipe",
      icon: FlaskConical,
      status: "active" as const,
    },
    { name: toolNames.inventory, formula: "shelf state", icon: Boxes, status: "active" as const },
    {
      name: toolNames.records,
      formula: "SHA-256 seal",
      icon: ShieldCheck,
      status: "active" as const,
    },
  ];

  const toolRoutes: Record<string, string> = {
    [toolNames.molarMass]: "/calculators",
    [toolNames.stoichiometry]: "/calculators",
    [toolNames.dilution]: "/calculators",
    [toolNames.idealGas]: "/calculators",
    [toolNames.periodicTable]: "/periodic-table",
    [toolNames.equations]: "/equations",
    [toolNames.labNotes]: "/lab-notes",
    [toolNames.timers]: "/timers",
    [toolNames.prep]: "/prep",
    [toolNames.inventory]: "/inventory",
    [toolNames.records]: "/records",
  };

  const openTool = (name: string) => {
    const route = toolRoutes[name];
    if (!route) return;
    navigate({ to: route });
    if (name === toolNames.stoichiometry) {
      setTimeout(() => window.dispatchEvent(new Event("molaris:open-stoichiometry")), 100);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <header className="deck-header relative">
        <div>
          <div className="mb-2 flex items-center gap-2 font-mono text-[8px] tracking-[0.32em] text-copper/80">
            <span className="h-1.5 w-1.5 bg-copper" />
            {t((d) => d.overview.buildLine)} {APP_BUILD_CODE}
          </div>
          <h1 className="max-w-2xl text-2xl font-semibold tracking-[-0.03em] text-foreground">
            {t((d) => d.overview.heroTitle)}
          </h1>
          <p className="mt-2 max-w-xl text-xs leading-relaxed text-muted-foreground">
            {t((d) => d.overview.heroDescription)}
          </p>
        </div>
        <div className="build-plate">
          <span className="text-positive">{t((d) => d.overview.shellOnline)}</span>
          <span className="text-cyan">{t((d) => d.overview.molarMassReady)}</span>
          <span className="text-cyan">{t((d) => d.overview.stoichiometryReady)}</span>
          <span className="text-cyan">{t((d) => d.overview.equationsReady)}</span>
          <span className="text-copper">{t((d) => d.overview.periodicData)}</span>
          <span className="text-muted-foreground/40">{t((d) => d.overview.networkDisabled)}</span>
        </div>
      </header>

      <SectionDivider />

      {/* Main layout: Reaction Core + Modules */}
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        {/* Left: Module stack + instruments */}
        <div className="space-y-4">
          <ArcanePanel
            title={t((d) => d.overview.workbenchIndex)}
            hint={t((d) => d.overview.localEngines)}
            variant="instrument"
            serial="WI-001"
          >
            <ModuleStack />
          </ArcanePanel>

          {/* Instrument bay */}
          <ArcanePanel
            title={t((d) => d.overview.instrumentBay)}
            hint={t((d) => d.overview.activeModules)}
            variant="terminal"
            serial="IB-001"
          >
            <ToolRack
              tools={TOOLS.map((tool) => ({
                ...tool,
                onClick: toolRoutes[tool.name] ? () => openTool(tool.name) : undefined,
              }))}
            />
          </ArcanePanel>

          {/* System status */}
          <ArcanePanel
            title={t((d) => d.overview.system)}
            hint={t((d) => d.overview.status)}
            variant="cartridge"
            serial="SY-001"
          >
            <div className="grid gap-2 sm:grid-cols-2">
              <SystemRow
                label={t((d) => d.overview.engineLabel)}
                status="ready"
                value={toolNames.molarMass}
              />
              <SystemRow
                label={t((d) => d.overview.engineLabel)}
                status="ready"
                value={toolNames.equations}
              />
              <SystemRow
                label={t((d) => d.overview.engineLabel)}
                status="ready"
                value={toolNames.stoichiometry}
              />
              <SystemRow
                label={t((d) => d.overview.engineLabel)}
                status="ready"
                value={t((d) => d.periodicTable.pageTitle)}
              />
              <SystemRow
                label={t((d) => d.overview.engineLabel)}
                status="ready"
                value={t((d) => d.overview.dilutionEngine)}
              />
              <SystemRow
                label={t((d) => d.overview.engineLabel)}
                status="ready"
                value={t((d) => d.overview.idealGasEngine)}
              />
              <SystemRow
                label={t((d) => d.overview.engineLabel)}
                status="ready"
                value={t((d) => d.overview.redoxEngine)}
              />
              <SystemRow
                label={t((d) => d.overview.engineLabel)}
                status="ready"
                value={t((d) => d.overview.prepEngine)}
              />
              <SystemRow
                label={t((d) => d.overview.engineLabel)}
                status="ready"
                value={t((d) => d.overview.uncertaintyEngine)}
              />
              <SystemRow
                label={t((d) => d.overview.engineLabel)}
                status="ready"
                value={t((d) => d.overview.sealEngine)}
              />
            </div>
          </ArcanePanel>
        </div>

        {/* Right: Reaction Core + companion */}
        <div className="space-y-4">
          <div className="hero-frame relative overflow-hidden">
            <div className="relative z-10 flex items-center justify-between px-3 pt-3">
              <span className="font-mono text-[9px] uppercase tracking-[0.3em] text-cyan/80">
                {t((d) => d.overview.reactionCore)}
              </span>
              <StatusLamp color="cyan" size={4} pulse />
            </div>
            <div className="reaction-core-frame relative grid min-h-[280px] place-items-center overflow-hidden bg-transparent">
              <div className="absolute inset-0 tech-grid opacity-30" />
              <div className="absolute opacity-25">
                <ReactionCore size={250} />
              </div>
              <TransmutationApparatus size={210} className="relative z-10" />
              <div className="absolute bottom-2 left-3 font-mono text-[7px] tracking-[0.22em] text-muted-foreground/40">
                {t((d) => d.overview.specimenStandby)}
              </div>
            </div>
            <div className="relative z-10 grid grid-cols-3 gap-1 p-3 pt-0">
              <StatusCell
                label={t((d) => d.overview.statusRuntime)}
                value={t((d) => d.overview.statusRuntimeValue)}
                tone="positive"
              />
              <StatusCell
                label={t((d) => d.overview.statusStoichLog)}
                value={String(stoichiometryRecords).padStart(2, "0")}
              />
              <StatusCell label={t((d) => d.overview.statusBuild)} value={APP_VERSION} />
            </div>
          </div>

          {/* Lab companion, in its own specimen jar */}
          <div className="specimen-jar-panel">
            <div className="grid place-items-center py-3">
              <div className="specimen-jar">
                <PixelFamiliar size={64} reduced={prefs.reducedMotion} />
                {!prefs.reducedMotion && (
                  <>
                    <span className="jar-bubble" style={{ left: "30%", animationDelay: "0s" }} />
                    <span className="jar-bubble" style={{ left: "55%", animationDelay: "1.2s" }} />
                    <span className="jar-bubble" style={{ left: "68%", animationDelay: "2.4s" }} />
                  </>
                )}
              </div>
              <div className="mt-2 font-mono text-[9px] tracking-[0.25em] text-violet">
                {t((d) => d.overview.familiarName)}
              </div>
              <div className="font-mono text-[7px] tracking-[0.15em] text-muted-foreground/50">
                {t((d) => d.overview.familiarCaption)}
              </div>
            </div>
          </div>
        </div>
      </div>

      <SectionDivider label={t((d) => d.overview.releaseHistory)} />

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
  const { t } = useTranslation();
  return (
    <div className="flex items-center justify-between border-b border-border/50 py-1 last:border-0">
      <div className="flex items-center gap-2">
        <StatusLamp color={status === "ready" ? "cyan" : "off"} size={3} />
        <span className="font-mono text-[9px] text-muted-foreground/50">{label}</span>
        <span className="font-mono text-[10px] text-foreground">{value}</span>
      </div>
      <ModuleBadge tone={status === "ready" ? "positive" : "planned"}>
        {status === "ready" ? t((d) => d.common.ready) : t((d) => d.common.planned)}
      </ModuleBadge>
    </div>
  );
}

function ReleasePanel() {
  const { t } = useTranslation();
  const releases = t((d) => d.overview.releases);
  return (
    <ArcanePanel
      title={t((d) => d.overview.releaseRail)}
      hint={t((d) => d.overview.versionHistory)}
      variant="ledger"
      serial="RR-001"
    >
      <div className="space-y-3">
        {releases.map((release, index) => (
          <ReleaseRow key={release.version} {...release} current={index === releases.length - 1} />
        ))}
      </div>
    </ArcanePanel>
  );
}

function readStoichiometryCount() {
  if (typeof window === "undefined") return 0;
  try {
    const parsed = JSON.parse(localStorage.getItem("molaris.stoichiometry.v1") ?? "{}") as {
      history?: unknown[];
    };
    return Array.isArray(parsed.history) ? parsed.history.length : 0;
  } catch {
    return 0;
  }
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
  const { t } = useTranslation();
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
      {current && <ModuleBadge tone="positive">{t((d) => d.overview.current)}</ModuleBadge>}
    </div>
  );
}

function PrinciplesPanel() {
  const { t } = useTranslation();
  return (
    <ArcanePanel
      title={t((d) => d.overview.operatingPrinciples)}
      hint={t((d) => d.overview.fixedConstraints)}
      variant="specimen"
      serial="OP-001"
    >
      <div className="grid gap-2 sm:grid-cols-2">
        {t((d) => d.overview.principles).map((principle) => (
          <div key={principle.number} className="border border-border bg-panel-inner p-2.5">
            <span className="font-mono text-[8px] text-copper/60">{principle.number}</span>
            <div className="mt-2 text-xs font-medium text-foreground">{principle.title}</div>
            <p className="mt-1 text-[10px] leading-relaxed text-muted-foreground/60">
              {principle.text}
            </p>
          </div>
        ))}
      </div>
    </ArcanePanel>
  );
}
