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
    <div
      className={`relative border border-border bg-panel-inner shadow-[inset_0_0_20px_rgba(0,0,0,0.2)] ${className}`}
    >
      {/* Corner marks — instrument style */}
      <div className="pointer-events-none absolute left-0 top-0 h-3 w-3 border-l border-t border-cyan/15" />
      <div className="pointer-events-none absolute right-0 top-0 h-3 w-3 border-r border-t border-cyan/15" />
      <div className="pointer-events-none absolute bottom-0 left-0 h-3 w-3 border-b border-l border-cyan/15" />
      <div className="pointer-events-none absolute bottom-0 right-0 h-3 w-3 border-b border-r border-cyan/15" />

      {/* Scanline texture overlay */}
      <div className="pointer-events-none absolute inset-0 scanline opacity-20" />

      {/* Content */}
      <div className="relative z-10">{children}</div>

      {/* Bottom label */}
      {label && (
        <div className="absolute bottom-1 left-2 font-mono text-[7px] tracking-[0.2em] uppercase text-muted-foreground/30">
          {label}
        </div>
      )}
    </div>
  );
}
