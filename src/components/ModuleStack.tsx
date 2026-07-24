import { useState, type CSSProperties } from "react";
import { ArrowUpRight, Layers3 } from "lucide-react";

const MODULES = [
  {
    code: "MAT / 01",
    title: "Matter",
    instrument: "Molar mass engine",
    note: "Formula parsing and compound inspection.",
    accent: "cyan",
    status: "READY",
  },
  {
    code: "EQN / 02",
    title: "Equations",
    instrument: "Reaction balancer",
    note: "Coefficient solving with a visible audit trail.",
    accent: "copper",
    status: "READY",
  },
  {
    code: "STO / 03",
    title: "Stoichiometry",
    instrument: "Yield workbench",
    note: "Measured feeds, limiting reagent and recovery.",
    accent: "cyan",
    status: "READY",
  },
  {
    code: "REC / 04",
    title: "Records",
    instrument: "Laboratory ledger",
    note: "Local notes, timers and exportable sessions.",
    accent: "green",
    status: "LOCAL",
  },
] as const;

export function ModuleStack() {
  const [front, setFront] = useState(0);
  const ordered = MODULES.map((_, offset) => MODULES[(front + offset) % MODULES.length]);

  return (
    <section>
      <div className="mb-3 flex items-end justify-between">
        <div>
          <div className="font-mono text-[8px] tracking-[0.24em] text-copper">PHASE 04</div>
          <h2 className="mt-1 text-sm font-semibold text-foreground">Instrument queue</h2>
        </div>
        <button
          type="button"
          onClick={() => setFront((value) => (value + 1) % MODULES.length)}
          className="inline-flex items-center gap-1.5 border border-border px-2 py-1 font-mono text-[8px] tracking-wider text-muted-foreground transition-colors hover:border-cyan/60 hover:text-cyan"
        >
          <Layers3 className="h-3 w-3" />
          ROTATE STACK
        </button>
      </div>

      <div className="module-stack" aria-live="polite">
        {ordered.map((module, index) => (
          <article
            key={module.code}
            className="module-stack-card"
            data-front={index === 0}
            style={
              {
                transform: `translate(${index * 11}px, ${index * 9}px) scale(${1 - index * 0.035})`,
                zIndex: MODULES.length - index,
                opacity: 1 - index * 0.16,
              } as CSSProperties
            }
            aria-hidden={index !== 0}
          >
            <div className={`module-stack-accent module-stack-accent-${module.accent}`} />
            <div className="flex items-start justify-between">
              <span className="font-mono text-[8px] tracking-[0.22em] text-muted-foreground">
                {module.code}
              </span>
              <span className="border border-positive/30 px-1.5 py-0.5 font-mono text-[7px] tracking-[0.16em] text-positive">
                {module.status}
              </span>
            </div>
            <div className="mt-8">
              <div className="font-mono text-[9px] uppercase tracking-[0.24em] text-copper">
                {module.title}
              </div>
              <h3 className="mt-1 text-base font-semibold text-foreground">{module.instrument}</h3>
              <p className="mt-2 max-w-xs text-[11px] leading-relaxed text-muted-foreground">
                {module.note}
              </p>
            </div>
            <div className="mt-6 flex items-center justify-between border-t border-border pt-2">
              <span className="font-mono text-[8px] tracking-widest text-muted-foreground/60">
                ENGINE REGISTERED
              </span>
              <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground/40" />
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
