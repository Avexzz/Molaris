import { Minus, Square, X, Languages } from "lucide-react";
import { desktop, isElectron } from "@/lib/desktop";
import { useEffect, useState } from "react";
import { StatusLamp } from "./StatusLamp";
import { useTranslation } from "@/lib/i18n";
import { APP_VERSION } from "@/lib/version";

export function TopBar() {
  const [electron, setElectron] = useState(false);
  const { t, lang, setLanguage } = useTranslation();
  useEffect(() => {
    setElectron(isElectron());
  }, []);

  return (
    <header
      className="relative flex h-9 select-none items-center justify-between border-b border-border bg-panel pl-3 pr-1 text-xs"
      style={{ WebkitAppRegion: "drag" } as React.CSSProperties}
    >
      {/* Left: branding */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <span className="font-mono text-[11px] font-semibold tracking-[0.18em] text-foreground">
            MOLARIS
          </span>
          <span className="h-3 w-px bg-border" />
          <span className="font-mono text-[8px] tracking-[0.12em] text-copper/70">
            v{APP_VERSION}
          </span>
        </div>
      </div>

      {/* Center: status */}
      <div className="absolute left-1/2 -translate-x-1/2">
        <div className="flex items-center gap-2 border border-border/40 bg-panel-elevated/60 px-3 py-0.5 font-mono text-[9px] tracking-widest text-muted-foreground/70">
          <StatusLamp color="green" size={3} />
          <span>{t((d) => d.topbar.local)}</span>
          <span className="text-border">/</span>
          <span className="text-positive">{t((d) => d.topbar.offline)}</span>
        </div>
      </div>

      {/* Right: language + mode + window controls */}
      <div
        className="flex items-center gap-1"
        style={{ WebkitAppRegion: "no-drag" } as React.CSSProperties}
      >
        <button
          type="button"
          onClick={() => setLanguage(lang === "en" ? "pt" : "en")}
          title={t((d) => d.topbar.language)}
          aria-label={t((d) => d.topbar.language)}
          className="flex items-center gap-1 border border-transparent px-1.5 py-1 font-mono text-[9px] tracking-widest text-muted-foreground/60 transition-colors hover:border-border hover:text-cyan"
        >
          <Languages className="h-3 w-3" />
          {lang.toUpperCase()}
        </button>

        <span className="mx-1 h-3 w-px bg-border" />

        <span className="font-mono text-[9px] tracking-widest text-muted-foreground/40">
          {electron ? t((d) => d.topbar.desktop) : t((d) => d.topbar.web)}
        </span>

        {electron && (
          <div
            className="flex items-center"
            style={{ WebkitAppRegion: "no-drag" } as React.CSSProperties}
          >
            <WindowButton onClick={() => desktop.minimize()} label={t((d) => d.topbar.minimize)}>
              <Minus className="h-3 w-3" />
            </WindowButton>
            <WindowButton onClick={() => desktop.maximize()} label={t((d) => d.topbar.maximize)}>
              <Square className="h-2.5 w-2.5" />
            </WindowButton>
            <WindowButton onClick={() => desktop.close()} label={t((d) => d.topbar.close)} danger>
              <X className="h-3 w-3" />
            </WindowButton>
          </div>
        )}
      </div>

      {/* Bottom copper line */}
      <div className="absolute bottom-0 left-0 h-px w-full bg-copper/30" />
    </header>
  );
}

function WindowButton({
  children,
  onClick,
  label,
  danger,
}: {
  children: React.ReactNode;
  onClick: () => void;
  label: string;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={`grid h-9 w-10 place-items-center text-muted-foreground/50 transition-colors duration-100 hover:text-foreground ${
        danger ? "hover:bg-danger/70 hover:text-white" : "hover:bg-panel-elevated"
      }`}
    >
      {children}
    </button>
  );
}
