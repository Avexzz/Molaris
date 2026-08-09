import type { ReactNode } from "react";
import { useTranslation } from "@/lib/i18n";

type PanelVariant =
  | "standard"
  | "screen"
  | "frame"
  | "ledger"
  | "instrument"
  | "monitor"
  | "cartridge"
  | "specimen"
  | "terminal";

const VARIANT_CLASSES: Record<PanelVariant, string> = {
  standard: "rounded-sm",
  screen: "rounded-sm panel-monitor",
  frame: "rounded-sm",
  ledger: "rounded-sm panel-ledger",
  instrument: "rounded-sm panel-instrument",
  monitor: "rounded-sm panel-monitor",
  cartridge: "rounded-sm panel-cartridge",
  specimen: "rounded-sm panel-specimen",
  terminal: "rounded-sm panel-terminal",
};

export function ArcanePanel({
  title,
  hint,
  actions,
  children,
  className = "",
  variant = "standard",
  serial,
}: {
  title?: string;
  hint?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  variant?: PanelVariant;
  serial?: string;
}) {
  const isSpecial = variant !== "standard";
  const base = isSpecial
    ? `arcane-panel relative overflow-hidden ${VARIANT_CLASSES[variant]}`
    : "arcane-panel relative overflow-hidden border border-border bg-panel rounded-sm shadow-[0_2px_12px_rgba(0,0,0,0.25)]";

  return (
    <section className={`${base} ${className}`}>
      {/* Corner screws for instrument variants */}
      {isSpecial && (
        <>
          <div className="pointer-events-none absolute left-1.5 top-1.5 h-1.5 w-1.5 rounded-full border border-border/60 bg-panel-elevated" />
          <div className="pointer-events-none absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full border border-border/60 bg-panel-elevated" />
        </>
      )}

      {/* Copper accent line */}
      <div className="pointer-events-none absolute left-0 top-0 h-px w-16 bg-copper/60" />

      {/* Serial number */}
      {serial && (
        <div className="pointer-events-none absolute bottom-1 right-2 font-mono text-2xs tracking-[0.18em] text-muted-foreground-dim">
          {serial}
        </div>
      )}

      {(title || actions) && (
        <header
          className="flex items-center justify-between border-b border-border"
          style={{
            paddingInline: "var(--density-px)",
            paddingBlock: "calc(var(--density-py) * 0.6)",
          }}
        >
          <div className="flex items-baseline gap-2">
            {title && (
              <h3 className="font-mono text-2xs uppercase tracking-[0.18em] text-muted-foreground">
                {title}
              </h3>
            )}
            {hint && <span className="font-mono text-2xs text-muted-foreground-dim">{hint}</span>}
          </div>
          {actions}
        </header>
      )}
      {/* The serial sits inside the padding band, so content that fills the panel
          to its edge ends up crowding it. Reserve the band when there is one. */}
      <div
        className="density-panel relative"
        style={serial ? { paddingBottom: "calc(var(--density-panel-p) + 0.4rem)" } : undefined}
      >
        {children}
      </div>
    </section>
  );
}

export function ModuleBadge({
  children,
  tone = "default",
}: {
  children: ReactNode;
  tone?: "default" | "accent" | "planned" | "danger" | "positive" | "violet";
}) {
  const tones: Record<string, string> = {
    default: "border-border text-muted-foreground",
    accent: "border-cyan/30 bg-cyan/5 text-cyan",
    planned: "border-copper-light/30 text-copper-light",
    danger: "border-danger/30 text-danger",
    positive: "border-positive/30 text-positive",
    violet: "border-violet/30 text-violet",
  };
  return (
    <span
      className={`inline-block border px-1.5 py-0.5 font-mono text-2xs tracking-[0.15em] uppercase ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

export function SectionDivider({ label }: { label?: string }) {
  // Unlabelled, this used to render two half-rules with a 12px flex gap
  // between them — a visible notch in the middle of what should read as one
  // continuous line. No label, no split.
  if (!label) return <div className="my-2 h-px bg-border" />;

  return (
    <div className="relative flex items-center gap-3 py-2">
      <div className="h-px flex-1 bg-border" />
      <span className="shrink-0 font-mono text-2xs tracking-[0.18em] uppercase text-muted-foreground-dim">
        {label}
      </span>
      <div className="h-px flex-1 bg-border" />
    </div>
  );
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description: string;
  actions?: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <header
      className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-border"
      style={{ paddingBottom: "var(--density-page-gap)" }}
    >
      <div>
        <div className="mb-1 flex items-center gap-2 font-mono text-2xs tracking-[0.18em] text-copper/70">
          <span className="inline-block h-1 w-1 bg-copper" />
          {t((d) => d.app.moduleEyebrow)}
        </div>
        <h1 className="font-display text-lg leading-tight text-foreground">{title}</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{description}</p>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}
