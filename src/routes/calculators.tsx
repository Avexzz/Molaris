import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Beaker, FlaskConical, Sigma, Thermometer } from "lucide-react";
import { ArcanePanel, ModuleBadge, PageHeader } from "@/components/ArcanePanel";
import { MolarMassCalculator } from "@/components/MolarMassCalculator";
import { StoichiometryWorkbench } from "@/components/StoichiometryWorkbench";
import { DilutionCalculator } from "@/components/DilutionCalculator";
import { IdealGasCalculator } from "@/components/IdealGasCalculator";
import { useTranslation } from "@/lib/i18n";

export const Route = createFileRoute("/calculators")({
  head: () => ({
    meta: [
      { title: "Calculators — Molaris" },
      {
        name: "description",
        content:
          "Offline chemistry calculators for molar mass, stoichiometry, dilution and gas laws.",
      },
    ],
  }),
  component: CalculatorsPage,
});

type ToolKey = "molar" | "stoich" | "dil" | "gas";

const TOOL_META: Array<{
  key: ToolKey;
  module: string;
  formula: string;
  icon: typeof Beaker;
}> = [
  { key: "molar", module: "M-01", formula: "MW = sum(ni * Ai)", icon: Beaker },
  { key: "stoich", module: "M-02", formula: "ξ = min(nᵢ/νᵢ)", icon: Sigma },
  { key: "dil", module: "M-03", formula: "C1V1 = C2V2", icon: FlaskConical },
  { key: "gas", module: "M-04", formula: "PV = nRT", icon: Thermometer },
];

function CalculatorsPage() {
  const { t } = useTranslation();
  const [active, setActive] = useState<ToolKey | null>("molar");

  useEffect(() => {
    const openStoichiometry = () => setActive("stoich");
    window.addEventListener("molaris:open-stoichiometry", openStoichiometry);
    return () => window.removeEventListener("molaris:open-stoichiometry", openStoichiometry);
  }, []);

  const toolCopy: Record<ToolKey, { name: string; desc: string }> = {
    molar: t((d) => d.calculators.tools.molar),
    stoich: t((d) => d.calculators.tools.stoich),
    dil: t((d) => d.calculators.tools.dilution),
    gas: t((d) => d.calculators.tools.gas),
  };

  return (
    <>
      <PageHeader
        title={t((d) => d.calculators.pageTitle)}
        description={t((d) => d.calculators.pageDescription)}
      />

      {/* Instrument cabinet */}
      <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-4">
        {TOOL_META.map(({ key, module, formula, icon: Icon }) => {
          const isActive = active === key;
          const { name, desc } = toolCopy[key];
          return (
            <div
              key={key}
              className={`group relative border bg-panel p-3 transition-all duration-150 ${
                isActive
                  ? "border-copper arcane-glow"
                  : "border-border hover:-translate-y-0.5 hover:border-copper/40 hover:shadow-[0_6px_16px_rgba(0,0,0,0.35)]"
              }`}
            >
              {/* Module number */}
              <div className="mb-2 flex items-center justify-between">
                <span className="font-mono text-[8px] tracking-[0.2em] text-copper">{module}</span>
                <ModuleBadge tone="positive">{t((d) => d.common.ready)}</ModuleBadge>
              </div>

              {/* Icon + name */}
              <div className="mb-2 flex items-center gap-2">
                <div className="grid h-8 w-8 place-items-center border border-copper/30 bg-copper/8">
                  <Icon className="h-4 w-4 text-copper" />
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
                onClick={() => setActive(key)}
                className={`density-control mt-3 flex w-full items-center justify-center gap-1.5 border text-xs transition-colors ${
                  isActive
                    ? "border-copper/40 bg-copper/10 text-copper"
                    : "border-border bg-panel-elevated text-foreground hover:border-copper/40 hover:text-copper"
                }`}
              >
                {t((d) => d.common.select)}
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
      <div className="mt-4">
        {active === "molar" && <MolarMassCalculator />}
        {active === "stoich" && <StoichiometryWorkbench />}
        {active === "dil" && <DilutionCalculator />}
        {active === "gas" && <IdealGasCalculator />}
      </div>
    </>
  );
}
