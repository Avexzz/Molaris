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
import { MolarisLogo } from "./MolarisLogo";
import { StatusLamp } from "./StatusLamp";

type NavItem = {
  to: string;
  label: string;
  icon: typeof LayoutGrid;
  exact?: boolean;
  group: "lab" | "records" | "system";
  tag?: string;
};

const NAV: NavItem[] = [
  { to: "/", label: "Overview", icon: LayoutGrid, exact: true, group: "lab", tag: "DECK" },
  { to: "/calculators", label: "Calculators", icon: Calculator, group: "lab", tag: "M-01" },
  { to: "/equations", label: "Equations", icon: Sigma, group: "lab", tag: "M-02" },
  { to: "/periodic-table", label: "Periodic Table", icon: Atom, group: "lab", tag: "M-03" },
  { to: "/lab-notes", label: "Lab Notes", icon: NotebookPen, group: "records", tag: "R-01" },
  { to: "/timers", label: "Timers", icon: Timer, group: "records", tag: "R-02" },
  { to: "/settings", label: "Settings", icon: Settings, group: "system", tag: "SYS" },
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
      {/* Logo and collapse */}
      <div className="flex items-center justify-between border-b border-border px-3 py-2.5">
        {!sidebarCollapsed ? (
          <div className="flex items-center gap-2">
            <MolarisLogo size={18} />
            <div className="flex flex-col">
              <span className="font-mono text-[10px] font-semibold tracking-[0.2em] text-foreground">
                MOLARIS
              </span>
              <span className="font-mono text-[7px] tracking-[0.15em] text-copper/60">
                ARCANE LAB OS
              </span>
            </div>
          </div>
        ) : (
          <div className="flex w-full justify-center">
            <MolarisLogo size={16} />
          </div>
        )}
        <button
          type="button"
          aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          onClick={() => setPrefs({ sidebarCollapsed: !sidebarCollapsed })}
          className="grid h-5 w-5 place-items-center text-muted-foreground/50 transition-colors hover:text-foreground"
        >
          {sidebarCollapsed ? (
            <ChevronsRight className="h-3 w-3" />
          ) : (
            <ChevronsLeft className="h-3 w-3" />
          )}
        </button>
      </div>

      {/* Navigation groups */}
      <nav className="flex-1 overflow-y-auto px-1.5 py-2">
        {GROUPS.map((group) => {
          const items = NAV.filter((n) => n.group === group.key);
          return (
            <div key={group.key} className="mb-2">
              {!sidebarCollapsed && (
                <div className="flex items-center gap-2 px-2 py-1">
                  <span className="font-mono text-[7px] tracking-[0.3em] text-muted-foreground/35">
                    {group.label}
                  </span>
                  <div className="h-px flex-1 bg-border/40" />
                </div>
              )}
              {sidebarCollapsed && group.key !== "lab" && (
                <div className="mx-2 my-1.5 h-px bg-border/40" />
              )}
              {items.map((item) => {
                const active = item.exact ? pathname === item.to : pathname.startsWith(item.to);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`instrument-slot mb-0.5 ${active ? "active" : ""}`}
                    title={sidebarCollapsed ? item.label : undefined}
                  >
                    <Icon
                      className={`h-3.5 w-3.5 shrink-0 ${
                        active ? "text-copper" : "text-muted-foreground/50"
                      }`}
                    />
                    {!sidebarCollapsed && (
                      <div className="flex flex-1 items-center justify-between">
                        <span
                          className={`text-[11px] ${active ? "text-foreground" : "text-muted-foreground/70"}`}
                        >
                          {item.label}
                        </span>
                        <span className="font-mono text-[7px] text-muted-foreground/30">
                          {item.tag}
                        </span>
                      </div>
                    )}
                    {active && sidebarCollapsed && <StatusLamp color="cyan" size={3} />}
                  </Link>
                );
              })}
            </div>
          );
        })}
      </nav>

      {/* Bottom status */}
      <div className="border-t border-border px-3 py-2">
        <WorkspaceMenu collapsed={sidebarCollapsed} />
      </div>
    </aside>
  );
}
