import { createFileRoute } from "@tanstack/react-router";
import { Sigma, Scale } from "lucide-react";
import { useRef, useState } from "react";
import { ArcanePanel, ModuleBadge, PageHeader } from "@/components/ArcanePanel";
import { InstrumentScreen } from "@/components/InstrumentScreen";
import { ResearchLedger, LedgerRow } from "@/components/ResearchLedger";
import { PixelButton } from "@/components/PixelButton";

export const Route = createFileRoute("/equations")({
  head: () => ({
    meta: [
      { title: "Equations — Molaris" },
      { name: "description", content: "Balance chemical equations and inspect reagent ratios." },
    ],
  }),
  component: EquationsPage,
});

const HISTORY = [
  { eq: "2 H2 + O2 -> 2 H2O", tag: "combustion" },
  { eq: "CH4 + 2 O2 -> CO2 + 2 H2O", tag: "combustion" },
  { eq: "N2 + 3 H2 -> 2 NH3", tag: "synthesis" },
];

function EquationsPage() {
  const [value, setValue] = useState("");
  const inputRef = useRef<HTMLInputElement | null>(null);

  const reset = () => {
    setValue("");
    inputRef.current?.focus();
  };

  return (
    <>
      <PageHeader
        title="Equations"
        description="Balance reactions and inspect stoichiometric ratios. Nothing leaves this device."
        actions={
          <PixelButton variant="copper" onClick={reset}>
            <Sigma className="h-3.5 w-3.5" /> New equation
          </PixelButton>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
        {/* Main balancer area */}
        <ArcanePanel title="BALANCER" hint="input free-form reaction">
          <InstrumentScreen label="EQN-ENGINE" className="p-4">
            <label className="block">
              <span className="mb-1 block font-mono text-[9px] tracking-[0.15em] text-muted-foreground/60">
                REACTION
              </span>
              <input
                ref={inputRef}
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder="H2 + O2 -> H2O"
                className="density-control w-full border border-border bg-panel-inner px-3 font-mono text-sm text-foreground placeholder:text-muted-foreground/40 focus:border-cyan focus:outline-none"
              />
            </label>

            {/* Reaction arrow */}
            <div className="my-4 flex items-center gap-3">
              <div className="h-px flex-1 bg-copper/20" />
              <div className="flex items-center gap-1.5 text-copper/40">
                <div className="h-px w-4 bg-copper/40" />
                <svg width="16" height="10" viewBox="0 0 16 10" className="text-copper/50">
                  <path
                    d="M0 5h12M10 1l4 4-4 4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1"
                  />
                </svg>
                <div className="h-px w-4 bg-copper/40" />
              </div>
              <div className="h-px flex-1 bg-copper/20" />
            </div>

            {/* Empty state with molecular diagram */}
            <div className="grid place-items-center border border-dashed border-border bg-panel-inner/50 px-4 py-10">
              <AlchemicalDiagram />
              <p className="mt-3 max-w-sm text-center text-[11px] text-muted-foreground">
                The balancer engine arrives in the next milestone.
              </p>
              <p className="mt-1 text-center text-[10px] text-muted-foreground/50">
                Your input stays local until then.
              </p>
              <div className="mt-3">
                <ModuleBadge tone="planned">ENGINE PLANNED</ModuleBadge>
              </div>
            </div>
          </InstrumentScreen>
        </ArcanePanel>

        {/* History ledger */}
        <ResearchLedger title="HISTORY" hint="local · read-only">
          {HISTORY.map((h) => (
            <LedgerRow key={h.eq} label={h.eq.split(" ")[0]} value={h.eq} meta={h.tag}>
              <ModuleBadge>{h.tag}</ModuleBadge>
            </LedgerRow>
          ))}
        </ResearchLedger>
      </div>
    </>
  );
}

/** Simple geometric molecular diagram in SVG */
function AlchemicalDiagram() {
  return (
    <svg width="80" height="80" viewBox="0 0 80 80" className="text-muted-foreground/20">
      {/* Central atom */}
      <circle cx="40" cy="40" r="8" fill="none" stroke="currentColor" strokeWidth="0.8" />
      <circle
        cx="40"
        cy="40"
        r="3"
        fill="none"
        stroke="currentColor"
        strokeWidth="0.5"
        strokeDasharray="1 1"
      />
      {/* Orbital rings */}
      <ellipse
        cx="40"
        cy="40"
        rx="28"
        ry="10"
        fill="none"
        stroke="currentColor"
        strokeWidth="0.5"
        strokeDasharray="2 2"
      />
      <ellipse
        cx="40"
        cy="40"
        rx="28"
        ry="10"
        fill="none"
        stroke="currentColor"
        strokeWidth="0.5"
        strokeDasharray="2 2"
        transform="rotate(60 40 40)"
      />
      <ellipse
        cx="40"
        cy="40"
        rx="28"
        ry="10"
        fill="none"
        stroke="currentColor"
        strokeWidth="0.5"
        strokeDasharray="2 2"
        transform="rotate(120 40 40)"
      />
      {/* Electron dots */}
      <circle cx="68" cy="40" r="2" fill="currentColor" />
      <circle cx="12" cy="40" r="2" fill="currentColor" />
      <circle cx="40" cy="12" r="2" fill="currentColor" />
      <circle cx="40" cy="68" r="2" fill="currentColor" />
      {/* Diagonal dots */}
      <circle cx="60" cy="20" r="1.5" fill="currentColor" opacity="0.5" />
      <circle cx="20" cy="60" r="1.5" fill="currentColor" opacity="0.5" />
    </svg>
  );
}
