import { createFileRoute } from "@tanstack/react-router";
import { ArcanePanel, PageHeader } from "@/components/ArcanePanel";
import { usePreferences, type Density } from "@/lib/preferences";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings — Molaris" },
      { name: "description", content: "Interface density, motion and layout preferences." },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const [prefs, setPrefs] = usePreferences();

  return (
    <>
      <PageHeader
        title="Settings"
        description="Instrument configuration. Preferences are saved on this device."
      />

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Density controls */}
        <ArcanePanel title="INTERFACE DENSITY" hint="adjust spacing and sizing">
          <div className="grid grid-cols-3 gap-1.5">
            {(["compact", "cozy", "comfy"] as Density[]).map((d) => (
              <button
                key={d}
                onClick={() => setPrefs({ density: d })}
                className={`border px-3 py-2 text-xs capitalize transition-colors duration-150 ${
                  prefs.density === d
                    ? "border-copper bg-copper/10 text-copper"
                    : "border-border bg-panel-elevated text-muted-foreground hover:text-foreground"
                }`}
              >
                {d}
              </button>
            ))}
          </div>
          <p className="mt-2 text-[10px] text-muted-foreground/60">
            Compact fits more on smaller displays. Comfy is easier on the eyes.
          </p>
        </ArcanePanel>

        {/* Motion */}
        <ArcanePanel title="MOTION" hint="animation and transition control">
          <Toggle
            label="Reduce motion"
            hint="Disables the reaction core animation and transitions."
            value={prefs.reducedMotion}
            onChange={(v) => setPrefs({ reducedMotion: v })}
          />
        </ArcanePanel>

        {/* Sidebar */}
        <ArcanePanel title="SIDEBAR" hint="layout behavior">
          <Toggle
            label="Start collapsed"
            hint="Show only icons on launch."
            value={prefs.sidebarCollapsed}
            onChange={(v) => setPrefs({ sidebarCollapsed: v })}
          />
        </ArcanePanel>

        {/* About / System info */}
        <ArcanePanel title="SYSTEM" hint="build information">
          <div className="border border-border bg-panel-inner p-2.5">
            <dl className="grid grid-cols-[100px_1fr] gap-y-1.5 font-mono text-[10px]">
              <dt className="text-muted-foreground/60">BUILD</dt>
              <dd className="text-foreground">0.1.0 · shell</dd>
              <dt className="text-muted-foreground/60">RUNTIME</dt>
              <dd className="text-foreground">web · electron-ready</dd>
              <dt className="text-muted-foreground/60">NETWORK</dt>
              <dd className="text-positive">offline · local only</dd>
              <dt className="text-muted-foreground/60">LICENSE</dt>
              <dd className="text-foreground">internal</dd>
            </dl>
          </div>
        </ArcanePanel>
      </div>
    </>
  );
}

function Toggle({
  label,
  hint,
  value,
  onChange,
}: {
  label: string;
  hint?: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex items-start justify-between gap-4">
      <div>
        <div className="text-xs text-foreground">{label}</div>
        {hint && <div className="mt-0.5 text-[10px] text-muted-foreground/60">{hint}</div>}
      </div>
      <button
        role="switch"
        aria-checked={value}
        onClick={() => onChange(!value)}
        className={`relative h-5 w-9 shrink-0 border transition-colors duration-150 ${
          value ? "border-copper bg-copper/20" : "border-border bg-panel-elevated"
        }`}
      >
        <span
          className={`absolute top-0.5 h-3.5 w-3.5 transition-transform duration-150 ${
            value ? "translate-x-4 bg-copper" : "translate-x-0.5 bg-muted-foreground/50"
          }`}
        />
      </button>
    </label>
  );
}
