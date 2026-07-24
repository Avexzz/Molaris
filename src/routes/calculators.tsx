import { createFileRoute } from "@tanstack/react-router";
import { Beaker, FlaskConical, Sigma, Thermometer, Lock } from "lucide-react";
import { ArcanePanel, ModuleBadge, PageHeader } from "@/components/ArcanePanel";
import { InstrumentScreen } from "@/components/InstrumentScreen";

export const Route = createFileRoute("/calculators")({
  head: () => ({
    meta: [
      { title: "Calculators — Molaris" },
      {
        name: "description",
        content: "Chemistry calculators: molar mass, dilution, stoichiometry and more.",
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
  },
  {
    key: "dil",
    module: "M-02",
    name: "Dilution",
    desc: "Solve C1V1 = C2V2 for any variable.",
    formula: "C1V1 = C2V2",
    icon: FlaskConical,
  },
  {
    key: "stoich",
    module: "M-03",
    name: "Stoichiometry",
    desc: "Mole ratios and limiting reagent.",
    formula: "n = m / MW",
    icon: Sigma,
  },
  {
    key: "gas",
    module: "M-04",
    name: "Ideal Gas",
    desc: "PV = nRT for gas-phase conditions.",
    formula: "PV = nRT",
    icon: Thermometer,
  },
] as const;

function CalculatorsPage() {
  return (
    <>
      <PageHeader
        title="Calculators"
        description="Offline instruments for everyday chemistry math. Engines land in the next milestone."
      />

      {/* Instrument cabinet */}
      <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-4">
        {TOOLS.map(({ key, module, name, desc, formula, icon: Icon }) => (
          <div
            key={key}
            className="group relative border border-border bg-panel p-3 transition-colors duration-150 hover:border-copper/40"
          >
            {/* Module number */}
            <div className="mb-2 flex items-center justify-between">
              <span className="font-mono text-[8px] tracking-[0.2em] text-copper">{module}</span>
              <ModuleBadge tone="planned">PLANNED</ModuleBadge>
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

            {/* Formula display — instrument screen style */}
            <div className="mt-2 border border-border bg-panel-inner px-2 py-1.5">
              <span className="font-mono text-[10px] text-cyan/80">{formula}</span>
            </div>

            {/* Disabled button with lock hint */}
            <button
              type="button"
              disabled
              title="Engine arrives in the next milestone"
              className="density-control mt-3 flex w-full items-center justify-center gap-1.5 cursor-not-allowed border border-border bg-panel-elevated px-3 text-xs text-muted-foreground/60 opacity-60"
            >
              <Lock className="h-3 w-3" />
              Coming soon
            </button>

            {/* Hover accent line */}
            <div className="absolute bottom-0 left-0 h-0.5 w-0 bg-copper transition-all duration-150 group-hover:w-full" />
          </div>
        ))}
      </div>

      {/* Bench display */}
      <ArcanePanel title="BENCH" hint="preview · engines not wired yet" className="mt-4">
        <InstrumentScreen label="CALC-ENGINE" className="p-4">
          <div className="grid gap-3 md:grid-cols-[1fr_auto_1fr] md:items-end">
            <Field label="FORMULA" placeholder="H2SO4" />
            <div className="hidden font-mono text-muted-foreground/40 md:block">=</div>
            <Field label="RESULT" placeholder="--" mono readOnly />
          </div>
          <div className="mt-3 flex items-center gap-2">
            <ModuleBadge tone="planned">ENGINE PLANNED</ModuleBadge>
            <span className="font-mono text-[9px] text-muted-foreground/50">
              This bench is a preview. Nothing is calculated.
            </span>
          </div>
        </InstrumentScreen>
      </ArcanePanel>
    </>
  );
}

function Field({
  label,
  placeholder,
  mono,
  readOnly,
}: {
  label: string;
  placeholder?: string;
  mono?: boolean;
  readOnly?: boolean;
}) {
  return (
    <label className="block">
      <span className="mb-1 block font-mono text-[9px] tracking-[0.15em] text-muted-foreground/60">
        {label}
      </span>
      <input
        placeholder={placeholder}
        readOnly={readOnly}
        disabled={readOnly}
        className={`density-control w-full border border-border bg-panel-inner px-3 text-xs text-foreground placeholder:text-muted-foreground/40 focus:border-cyan focus:outline-none disabled:opacity-60 ${
          mono ? "font-mono" : ""
        }`}
      />
    </label>
  );
}
