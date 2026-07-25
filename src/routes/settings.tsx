import { createFileRoute } from "@tanstack/react-router";
import { ArcanePanel, PageHeader } from "@/components/ArcanePanel";
import { usePreferences, type Density } from "@/lib/preferences";
import { useTranslation, type Language } from "@/lib/i18n";
import { APP_VERSION } from "@/lib/version";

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
  const { t, setLanguage } = useTranslation();

  return (
    <>
      <PageHeader
        title={t((d) => d.settings.pageTitle)}
        description={t((d) => d.settings.pageDescription)}
      />

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Language */}
        <ArcanePanel
          title={t((d) => d.settings.language)}
          hint={t((d) => d.settings.languageHint)}
          variant="instrument"
        >
          <div className="grid grid-cols-2 gap-1.5">
            {(["en", "pt"] as Language[]).map((lng) => (
              <button
                key={lng}
                onClick={() => setLanguage(lng)}
                className={`border px-3 py-2 text-xs transition-colors duration-150 ${
                  prefs.language === lng
                    ? "border-copper bg-copper/10 text-copper"
                    : "border-border bg-panel-elevated text-muted-foreground hover:text-foreground"
                }`}
              >
                {t((d) => d.settings.languageOptions[lng])}
              </button>
            ))}
          </div>
          <p className="mt-2 text-[10px] text-muted-foreground/60">
            {t((d) => d.settings.languageBody)}
          </p>
        </ArcanePanel>

        {/* Density controls */}
        <ArcanePanel
          title={t((d) => d.settings.density)}
          hint={t((d) => d.settings.densityHint)}
          variant="cartridge"
        >
          <div className="grid grid-cols-3 gap-1.5">
            {(["compact", "cozy", "comfy"] as Density[]).map((dens) => (
              <button
                key={dens}
                onClick={() => setPrefs({ density: dens })}
                className={`border px-3 py-2 text-xs capitalize transition-colors duration-150 ${
                  prefs.density === dens
                    ? "border-copper bg-copper/10 text-copper"
                    : "border-border bg-panel-elevated text-muted-foreground hover:text-foreground"
                }`}
              >
                {t((d) => d.settings.densityOptions[dens])}
              </button>
            ))}
          </div>
          <p className="mt-2 text-[10px] text-muted-foreground/60">
            {t((d) => d.settings.densityBody)}
          </p>
        </ArcanePanel>

        {/* Motion */}
        <ArcanePanel
          title={t((d) => d.settings.motion)}
          hint={t((d) => d.settings.motionHint)}
          variant="specimen"
        >
          <Toggle
            label={t((d) => d.settings.reducedMotion)}
            hint={t((d) => d.settings.reducedMotionBody)}
            value={prefs.reducedMotion}
            onChange={(v) => setPrefs({ reducedMotion: v })}
          />
        </ArcanePanel>

        {/* Sidebar */}
        <ArcanePanel
          title={t((d) => d.settings.sidebar)}
          hint={t((d) => d.settings.sidebarHint)}
          variant="specimen"
        >
          <Toggle
            label={t((d) => d.settings.startCollapsed)}
            hint={t((d) => d.settings.startCollapsedBody)}
            value={prefs.sidebarCollapsed}
            onChange={(v) => setPrefs({ sidebarCollapsed: v })}
          />
        </ArcanePanel>

        {/* About / System info */}
        <ArcanePanel
          title={t((d) => d.settings.system)}
          hint={t((d) => d.settings.systemHint)}
          variant="ledger"
        >
          <div className="border border-border bg-panel-inner p-2.5">
            <dl className="grid grid-cols-[100px_1fr] gap-y-1.5 font-mono text-[10px]">
              <dt className="text-muted-foreground/60">{t((d) => d.settings.build)}</dt>
              <dd className="text-foreground">{t((d) => d.settings.buildValue(APP_VERSION))}</dd>
              <dt className="text-muted-foreground/60">{t((d) => d.settings.runtime)}</dt>
              <dd className="text-foreground">{t((d) => d.settings.runtimeValue)}</dd>
              <dt className="text-muted-foreground/60">{t((d) => d.settings.network)}</dt>
              <dd className="text-positive">{t((d) => d.settings.networkValue)}</dd>
              <dt className="text-muted-foreground/60">{t((d) => d.settings.license)}</dt>
              <dd className="text-foreground">{t((d) => d.settings.licenseValue)}</dd>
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
          className={`absolute left-0.5 top-0.5 h-3.5 w-3.5 transition-transform duration-150 ${
            value ? "translate-x-4 bg-copper" : "translate-x-0 bg-muted-foreground/50"
          }`}
        />
      </button>
    </label>
  );
}
