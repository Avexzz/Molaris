import type { ReactNode } from "react";

type PanelVariant = "standard" | "screen" | "frame" | "ledger";

export function ArcanePanel({
  title,
  hint,
  actions,
  children,
  className = "",
  variant = "standard",
}: {
  title?: string;
  hint?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  variant?: PanelVariant;
}) {
  const base =
    "arcane-panel relative overflow-hidden border border-border bg-panel shadow-[0_14px_45px_rgba(0,0,0,0.12)]";

  const variantClass: Record<PanelVariant, string> = {
    standard: "rounded-sm",
    screen: "rounded-sm bg-panel-inner",
    frame: "rounded-sm",
    ledger: "rounded-sm",
  };

  return (
    <section className={`${base} ${variantClass[variant]} ${className}`}>
      <div className="pointer-events-none absolute left-1.5 top-1.5 h-1.5 w-1.5 rounded-full border border-border bg-panel-elevated" />
      <div className="pointer-events-none absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full border border-border bg-panel-elevated" />
      <div className="pointer-events-none absolute left-0 top-0 h-px w-16 bg-copper/70" />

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
              <h3 className="font-mono text-[10px] uppercase tracking-[0.24em] text-muted-foreground">
                {title}
              </h3>
            )}
            {hint && <span className="text-[10px] text-muted-foreground/60">{hint}</span>}
          </div>
          {actions}
        </header>
      )}
      <div className="density-panel relative">{children}</div>
    </section>
  );
}

export function ModuleBadge({
  children,
  tone = "default",
}: {
  children: ReactNode;
  tone?: "default" | "accent" | "planned" | "danger" | "positive";
}) {
  const tones: Record<string, string> = {
    default: "border-border text-muted-foreground",
    accent: "border-accent/40 bg-accent/8 text-accent",
    planned: "border-highlight/30 text-highlight",
    danger: "border-danger/40 text-danger",
    positive: "border-positive/40 text-positive",
  };
  return (
    <span
      className={`inline-block border px-1.5 py-0.5 font-mono text-[9px] tracking-[0.15em] uppercase ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

export function SectionDivider({ label }: { label?: string }) {
  return (
    <div className="relative flex items-center gap-3 py-2">
      <div className="h-px flex-1 bg-border" />
      {label && (
        <span className="shrink-0 font-mono text-[9px] tracking-[0.2em] uppercase text-muted-foreground/60">
          {label}
        </span>
      )}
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
  return (
    <header
      className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-border"
      style={{ paddingBottom: "var(--density-page-gap)" }}
    >
      <div>
        <div className="mb-1 flex items-center gap-2 font-mono text-[10px] tracking-[0.3em] text-muted-foreground">
          <span className="inline-block h-1 w-1 bg-copper" />
          MOLARIS · MODULE
        </div>
        <h1 className="text-xl font-semibold tracking-tight text-foreground">{title}</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{description}</p>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}
