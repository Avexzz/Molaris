import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Beaker, FlaskConical, Sigma, Thermometer, Lock } from "lucide-react";
import { ArcanePanel, ModuleBadge, PageHeader } from "@/components/ArcanePanel";
import { InstrumentScreen } from "@/components/InstrumentScreen";
import { MolarMassCalculator } from "@/components/MolarMassCalculator";
import { StoichiometryWorkbench } from "@/components/StoichiometryWorkbench";

export const Route = createFileRoute("/calculators")({
  head: () => ({
    meta: [
      { title: "Calculators — Molaris" },
      {
        name: "description",
        content: "Offline chemistry calculators for molar mass and stoichiometry.",
      },
    ],
  }),
  component: CalculatorsPage,
});

const TOOLS = [
  {
    key: "molar",
    module: "M-01",
    name: "Molar Mass",
    desc: "Compute molecular weight from a formula.",
    formula: "MW = sum(ni * Ai)",
    icon: Beaker,
    status: "ready" as const,
  },
  {
    key: "stoich",
    module: "M-02",
    name: "Stoichiometry",
    desc: "Limiting reagents, excess and yield.",
    formula: "ξ = min(nᵢ/νᵢ)",
    icon: Sigma,
    status: "ready" as const,
  },
  {
    key: "dil",
    module: "M-03",
    name: "Dilution",
    desc: "Solve C1V1 = C2V2 for any variable.",
    formula: "C1V1 = C2V2",
    icon: FlaskConical,
    status: "planned" as const,
  },
  {
    key: "gas",
    module: "M-04",
    name: "Ideal Gas",
    desc: "PV = nRT for gas-phase conditions.",
    formula: "PV = nRT",
    icon: Thermometer,
    status: "planned" as const,
  },
] as const;

function CalculatorsPage() {
  const [active, setActive] = useState<string | null>("molar");

  useEffect(() => {
    const openStoichiometry = () => setActive("stoich");
    window.addEventListener("molaris:open-stoichiometry", openStoichiometry);
    return () => window.removeEventListener("molaris:open-stoichiometry", openStoichiometry);
  }, []);

  return (
    <>
      <PageHeader
        title="Calculators"
        description="Offline instruments for everyday chemistry math."
      />

      {/* Instrument cabinet */}
      <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-4">
        {TOOLS.map(({ key, module, name, desc, formula, icon: Icon, status }) => {
          const isPlanned = status === "planned";
          const isActive = active === key;
          return (
            <div
              key={key}
              className={`group relative border bg-panel p-3 transition-colors duration-150 ${
                isActive ? "border-copper arcane-glow" : "border-border hover:border-copper/40"
              }`}
            >
              {/* Module number */}
              <div className="mb-2 flex items-center justify-between">
                <span className="font-mono text-[8px] tracking-[0.2em] text-copper">{module}</span>
                <ModuleBadge tone={isPlanned ? "planned" : "positive"}>
                  {isPlanned ? "PLANNED" : "READY"}
                </ModuleBadge>
              </div>

              {/* Icon + name */}
              <div className="mb-2 flex items-center gap-2">
                <div
                  className={`grid h-8 w-8 place-items-center border ${
                    isPlanned ? "border-border bg-panel-elevated" : "border-copper/30 bg-copper/8"
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 ${isPlanned ? "text-muted-foreground" : "text-copper"}`}
                  />
                </div>
                <div>
                  <div className="text-xs font-medium text-foreground">{name}</div>
                </div>
              </div>

              {/* Description */}
              <p className="text-[11px] text-muted-foreground">{desc}</p>

              {/* Formula display */}
              <div className="mt-2 border border-border bg-panel-inner px-2 py-1.5">
                <span className="font-mono text-[10px] text-cyan/80">{formula}</span>
              </div>

              {/* Button */}
              <button
                type="button"
                disabled={isPlanned}
                onClick={() => setActive(key)}
                className={`density-control mt-3 flex w-full items-center justify-center gap-1.5 border text-xs transition-colors ${
                  isPlanned
                    ? "cursor-not-allowed border-border bg-panel-elevated text-muted-foreground/60 opacity-60"
                    : isActive
                      ? "border-copper/40 bg-copper/10 text-copper"
                      : "border-border bg-panel-elevated text-foreground hover:border-copper/40 hover:text-copper"
                }`}
              >
                {isPlanned ? (
                  <>
                    <Lock className="h-3 w-3" />
                    Coming soon
                  </>
                ) : (
                  "Select"
                )}
              </button>

              {/* Hover accent line */}
              <div
                className={`absolute bottom-0 left-0 h-0.5 transition-all duration-150 ${
                  isActive ? "w-full bg-copper" : "w-0 bg-copper group-hover:w-full"
                }`}
              />
            </div>
          );
        })}
      </div>

      {/* Active instrument */}
      {active === "molar" && <MolarMassCalculator />}
      {active === "stoich" && <StoichiometryWorkbench />}

      {active !== "molar" && active !== "stoich" && (
        <ArcanePanel title="BENCH" hint="preview · engine not wired yet" className="mt-4">
          <InstrumentScreen label="CALC-ENGINE" className="p-4">
            <div className="grid gap-3 md:grid-cols-[1fr_auto_1fr] md:items-end">
              <label className="block">
                <span className="mb-1 block font-mono text-[9px] tracking-[0.15em] text-muted-foreground/60">
                  FORMULA
                </span>
                <input
                  placeholder="H2SO4"
                  disabled
                  className="density-control w-full border border-border bg-panel-inner px-3 text-xs text-foreground placeholder:text-muted-foreground/40 focus:border-cyan focus:outline-none disabled:opacity-60 font-mono"
                />
              </label>
              <div className="hidden font-mono text-muted-foreground/40 md:block">=</div>
              <div className="block">
                <span className="mb-1 block font-mono text-[9px] tracking-[0.15em] text-muted-foreground/60">
                  RESULT
                </span>
                <div className="density-control flex w-full items-center border border-border bg-panel-inner px-3 font-mono text-xs text-muted-foreground/40">
                  --
                </div>
              </div>
            </div>
            <div className="mt-3 flex items-center gap-2">
              <ModuleBadge tone="planned">ENGINE PLANNED</ModuleBadge>
              <span className="font-mono text-[9px] text-muted-foreground/50">
                This bench is a preview. Nothing is calculated.
              </span>
            </div>
          </InstrumentScreen>
        </ArcanePanel>
      )}
    </>
  );
}
