import type { ReactNode } from "react";

export function InstrumentScreen({
  children,
  className = "",
  label,
}: {
  children: ReactNode;
  className?: string;
  label?: string;
}) {
  return (
    <div className={`relative border border-border bg-panel-inner ${className}`}>
      {/* Corner marks — more prominent */}
      <div className="pointer-events-none absolute left-0 top-0 h-3 w-3 border-l-2 border-t-2 border-accent/25" />
      <div className="pointer-events-none absolute right-0 top-0 h-3 w-3 border-r-2 border-t-2 border-accent/25" />
      <div className="pointer-events-none absolute bottom-0 left-0 h-3 w-3 border-b-2 border-l-2 border-accent/25" />
      <div className="pointer-events-none absolute bottom-0 right-0 h-3 w-3 border-b-2 border-r-2 border-accent/25" />

      {/* Scanline texture overlay */}
      <div className="pointer-events-none absolute inset-0 scanline opacity-30" />

      {/* Content */}
      <div className="relative z-10">{children}</div>

      {/* Bottom label */}
      {label && (
        <div className="absolute bottom-1 left-2 font-mono text-[8px] tracking-[0.2em] uppercase text-muted-foreground/40">
          {label}
        </div>
      )}
    </div>
  );
}
