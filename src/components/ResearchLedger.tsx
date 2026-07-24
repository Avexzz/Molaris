import type { ReactNode } from "react";

export function ResearchLedger({
  title,
  hint,
  children,
  className = "",
}: {
  title?: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`border border-border bg-panel ${className}`}>
      {(title || hint) && (
        <div className="flex items-center justify-between border-b border-border px-3 py-1.5">
          <div className="flex items-baseline gap-2">
            {title && (
              <span className="font-mono text-[9px] tracking-[0.2em] uppercase text-muted-foreground">
                {title}
              </span>
            )}
            {hint && <span className="font-mono text-[9px] text-muted-foreground/50">{hint}</span>}
          </div>
        </div>
      )}
      <div className="divide-y divide-border">{children}</div>
    </div>
  );
}

export function LedgerRow({
  label,
  value,
  meta,
  children,
}: {
  label: string;
  value: string;
  meta?: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between px-3 py-2">
      <div className="flex items-center gap-3">
        <div className="grid h-6 w-6 shrink-0 place-items-center border border-border bg-panel-elevated font-mono text-[9px] text-copper">
          {label[0]}
        </div>
        <div>
          <div className="font-mono text-xs text-foreground">{label}</div>
          {meta && <div className="text-[10px] text-muted-foreground">{meta}</div>}
        </div>
      </div>
      <div className="flex items-center gap-2">
        <span className="font-mono text-xs text-foreground">{value}</span>
        {children}
      </div>
    </div>
  );
}
