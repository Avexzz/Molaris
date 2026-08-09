import { Link, useRouterState } from "@tanstack/react-router";
import {
  LayoutGrid,
  Calculator,
  Sigma,
  Atom,
  ClipboardList,
  FlaskConical,
  Boxes,
  ShieldCheck,
  NotebookPen,
  Timer,
  Settings,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";
import { usePreferences } from "@/lib/preferences";
import { useTranslation, type Dictionary } from "@/lib/i18n";
import { WorkspaceMenu } from "./WorkspaceMenu";
import { MolarisLogo } from "./MolarisLogo";
import { PixelWordmark } from "./pixel/PixelAssets";
import { StatusLamp } from "./StatusLamp";

type NavItem = {
  to: string;
  labelKey: (d: Dictionary) => string;
  icon: typeof LayoutGrid;
  exact?: boolean;
  group: "lab" | "records" | "system";
  tag?: string;
};

const NAV: NavItem[] = [
  {
    to: "/",
    labelKey: (d) => d.sidebar.nav.overview,
    icon: LayoutGrid,
    exact: true,
    group: "lab",
    tag: "DECK",
  },
  {
    to: "/calculators",
    labelKey: (d) => d.sidebar.nav.calculators,
    icon: Calculator,
    group: "lab",
    tag: "M-01",
  },
  {
    to: "/equations",
    labelKey: (d) => d.sidebar.nav.equations,
    icon: Sigma,
    group: "lab",
    tag: "M-02",
  },
  {
    to: "/periodic-table",
    labelKey: (d) => d.sidebar.nav.periodicTable,
    icon: Atom,
    group: "lab",
    tag: "M-03",
  },
  {
    to: "/experiment",
    labelKey: (d) => d.sidebar.nav.experiment,
    icon: ClipboardList,
    group: "lab",
    tag: "M-04",
  },
  {
    to: "/prep",
    labelKey: (d) => d.sidebar.nav.prep,
    icon: FlaskConical,
    group: "lab",
    tag: "M-05",
  },
  {
    to: "/inventory",
    labelKey: (d) => d.sidebar.nav.inventory,
    icon: Boxes,
    group: "lab",
    tag: "M-06",
  },
  {
    to: "/lab-notes",
    labelKey: (d) => d.sidebar.nav.labNotes,
    icon: NotebookPen,
    group: "records",
    tag: "R-01",
  },
  {
    to: "/timers",
    labelKey: (d) => d.sidebar.nav.timers,
    icon: Timer,
    group: "records",
    tag: "R-02",
  },
  {
    to: "/records",
    labelKey: (d) => d.sidebar.nav.records,
    icon: ShieldCheck,
    group: "records",
    tag: "R-03",
  },
  {
    to: "/settings",
    labelKey: (d) => d.sidebar.nav.settings,
    icon: Settings,
    group: "system",
    tag: "SYS",
  },
];

export function Sidebar() {
  const [{ sidebarCollapsed }, setPrefs] = usePreferences();
  const { t } = useTranslation();
  const pathname = useRouterState({ select: (r) => r.location.pathname });

  const GROUPS: Array<{ key: NavItem["group"]; label: string }> = [
    { key: "lab", label: t((d) => d.sidebar.groups.lab) },
    { key: "records", label: t((d) => d.sidebar.groups.records) },
    { key: "system", label: t((d) => d.sidebar.groups.system) },
  ];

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
            <div className="flex flex-col gap-0.5">
              <PixelWordmark
                text={t((d) => d.sidebar.appName)}
                pixel={2}
                className="text-foreground"
              />
              <span className="font-mono text-2xs tracking-[0.15em] text-copper/60">
                {t((d) => d.sidebar.tagline)}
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
          aria-label={t((d) => (sidebarCollapsed ? d.sidebar.expand : d.sidebar.collapse))}
          onClick={() => setPrefs({ sidebarCollapsed: !sidebarCollapsed })}
          className="grid h-5 w-5 place-items-center text-muted-foreground-dim transition-colors hover:text-foreground"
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
                  <span className="font-mono text-2xs tracking-[0.18em] text-muted-foreground-dim">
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
                const label = t(item.labelKey);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`instrument-slot mb-0.5 ${active ? "active" : ""}`}
                    title={sidebarCollapsed ? label : undefined}
                  >
                    <Icon
                      className={`h-3.5 w-3.5 shrink-0 ${
                        active ? "text-copper" : "text-muted-foreground-dim"
                      }`}
                    />
                    {!sidebarCollapsed && (
                      <div className="flex flex-1 items-center justify-between">
                        <span
                          className={`text-xs ${active ? "text-foreground" : "text-muted-foreground"}`}
                        >
                          {label}
                        </span>
                        <span className="font-mono text-2xs text-muted-foreground-dim">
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
