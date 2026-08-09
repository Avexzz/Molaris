import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

// Empty states used to reach for PNGs that were never drawn (empty-notes.png,
// empty-timers.png, empty-equation.png). The icon is a component now, so the
// panel looks the same offline, in Electron, and on a fresh clone.
export function EmptyState({
  icon: Icon,
  children,
  className = "",
}: {
  icon: LucideIcon;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`grid place-items-center border border-dashed border-border bg-panel-inner/50 px-6 py-10 text-center ${className}`}
    >
      <div className="mb-3 grid h-12 w-12 place-items-center border border-border bg-panel-elevated">
        <Icon className="h-5 w-5 text-muted-foreground-dim" aria-hidden="true" />
      </div>
      <p className="max-w-sm text-xs text-muted-foreground">{children}</p>
    </div>
  );
}
