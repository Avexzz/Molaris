import { Link, useRouterState } from "@tanstack/react-router";
import {
  LayoutGrid,
  Calculator,
  Sigma,
  Atom,
  NotebookPen,
  Timer,
  Settings,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";
import { usePreferences } from "@/lib/preferences";
import { WorkspaceMenu } from "./WorkspaceMenu";

type NavItem = {
  to: string;
  label: string;
  icon: typeof LayoutGrid;
  exact?: boolean;
  group: "lab" | "records" | "system";
};

const NAV: NavItem[] = [
  { to: "/", label: "Overview", icon: LayoutGrid, exact: true, group: "lab" },
  { to: "/calculators", label: "Calculators", icon: Calculator, group: "lab" },
  { to: "/equations", label: "Equations", icon: Sigma, group: "lab" },
  { to: "/periodic-table", label: "Periodic Table", icon: Atom, group: "lab" },
  { to: "/lab-notes", label: "Lab Notes", icon: NotebookPen, group: "records" },
  { to: "/timers", label: "Timers", icon: Timer, group: "records" },
  { to: "/settings", label: "Settings", icon: Settings, group: "system" },
];

const GROUPS: Array<{ key: NavItem["group"]; label: string }> = [
  { key: "lab", label: "LAB" },
  { key: "records", label: "RECORDS" },
  { key: "system", label: "SYSTEM" },
];

export function Sidebar() {
  const [{ sidebarCollapsed }, setPrefs] = usePreferences();
  const pathname = useRouterState({ select: (r) => r.location.pathname });

  return (
    <aside
      className={`flex flex-col border-r border-border bg-panel transition-[width] duration-150 ${
        sidebarCollapsed ? "w-14" : "w-56"
      }`}
    >
      {/* Collapse toggle */}
      <div className="flex items-center justify-between px-3 py-2">
        {!sidebarCollapsed && (
          <span className="font-mono text-[9px] tracking-[0.25em] text-muted-foreground/60">
            TOOL RACK
          </span>
        )}
        <button
          type="button"
          aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          onClick={() => setPrefs({ sidebarCollapsed: !sidebarCollapsed })}
          className="ml-auto grid h-6 w-6 place-items-center rounded text-muted-foreground hover:bg-panel-elevated hover:text-foreground"
        >
          {sidebarCollapsed ? (
            <ChevronsRight className="h-3.5 w-3.5" />
          ) : (
            <ChevronsLeft className="h-3.5 w-3.5" />
          )}
        </button>
      </div>

      {/* Navigation groups */}
      <nav className="flex-1 overflow-y-auto px-2">
        {GROUPS.map((group) => {
          const items = NAV.filter((n) => n.group === group.key);
          return (
            <div key={group.key} className="mb-1">
              {!sidebarCollapsed && (
                <div className="flex items-center gap-2 px-2 py-1.5">
                  <span className="font-mono text-[8px] tracking-[0.3em] text-muted-foreground/40">
                    {group.label}
                  </span>
                  <div className="h-px flex-1 bg-border/50" />
                </div>
              )}
              {sidebarCollapsed && group.key !== "lab" && (
                <div className="mx-2 my-1 h-px bg-border" />
              )}
              {items.map((item) => {
                const active = item.exact ? pathname === item.to : pathname.startsWith(item.to);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`group relative mb-0.5 flex items-center gap-2.5 rounded-sm px-2 py-1.5 text-sm transition-colors duration-150 ${
                      active
                        ? "bg-panel-elevated text-foreground"
                        : "text-muted-foreground hover:bg-panel-elevated/60 hover:text-foreground"
                    }`}
                    title={sidebarCollapsed ? item.label : undefined}
                  >
                    {/* Copper side bar for active item */}
                    {active && (
                      <span className="absolute left-0 top-0 h-full w-0.5 bg-copper shadow-[0_0_4px_rgba(185,122,61,0.3)]" />
                    )}
                    {/* Cyan indicator dot for active */}
                    {active && (
                      <span className="absolute left-[5px] top-1/2 h-1 w-1 -translate-y-1/2 rounded-full bg-cyan shadow-[0_0_4px_var(--color-cyan)]" />
                    )}
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        active ? "text-copper" : "text-muted-foreground/70"
                      }`}
                    />
                    {!sidebarCollapsed && <span className="truncate text-xs">{item.label}</span>}
                    {/* Active cartridge indicator arrow */}
                    {active && !sidebarCollapsed && (
                      <span className="ml-auto text-[8px] text-copper/60">&#9656;</span>
                    )}
                  </Link>
                );
              })}
            </div>
          );
        })}
      </nav>

      <div className="border-t border-border p-2">
        <WorkspaceMenu collapsed={sidebarCollapsed} />
      </div>
    </aside>
  );
}
