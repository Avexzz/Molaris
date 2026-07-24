import { Minus, Square, X, Wifi } from "lucide-react";
import { desktop, isElectron } from "@/lib/desktop";
import { useEffect, useState } from "react";
import { StatusLamp } from "./StatusLamp";

export function TopBar() {
  const [electron, setElectron] = useState(false);
  useEffect(() => {
    setElectron(isElectron());
  }, []);

  return (
    <header
      className="relative flex h-9 select-none items-center justify-between border-b border-border bg-panel/90 pl-3 pr-1 text-xs"
      style={{ WebkitAppRegion: "drag" } as React.CSSProperties}
    >
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <div className="grid h-4 w-4 place-items-center">
            <svg width="12" height="12" viewBox="0 0 12 12" className="text-copper">
              <polygon
                points="6,0 12,6 6,12 0,6"
                fill="none"
                stroke="currentColor"
                strokeWidth="0.8"
              />
              <circle cx="6" cy="6" r="2" fill="none" stroke="currentColor" strokeWidth="0.6" />
            </svg>
          </div>
          <span className="font-mono text-[11px] font-semibold tracking-[0.2em] text-foreground">
            MOLARIS
          </span>
          <span className="font-mono text-[9px] tracking-[0.15em] text-copper">ARCANE LAB OS</span>
          <span className="font-mono text-[8px] tracking-wider text-muted-foreground/50">
            v0.2.0
          </span>
        </div>
      </div>

      <div className="absolute left-1/2 -translate-x-1/2">
        <div className="flex items-center gap-2 rounded-sm border border-border/50 bg-panel-elevated/50 px-3 py-0.5 font-mono text-[10px] tracking-widest text-muted-foreground">
          <StatusLamp color="green" size={4} />
          <span>LOCAL SYSTEM</span>
          <span className="text-border">/</span>
          <span className="flex items-center gap-1">
            <Wifi className="h-2.5 w-2.5" /> OFFLINE
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <span className="font-mono text-[10px] tracking-widest text-muted-foreground">
          {electron ? "DESKTOP" : "WEB"}
        </span>

        {electron && (
          <div
            className="flex items-center"
            style={{ WebkitAppRegion: "no-drag" } as React.CSSProperties}
          >
            <WindowButton onClick={() => desktop.minimize()} label="Minimize">
              <Minus className="h-3 w-3" />
            </WindowButton>
            <WindowButton onClick={() => desktop.maximize()} label="Maximize">
              <Square className="h-2.5 w-2.5" />
            </WindowButton>
            <WindowButton onClick={() => desktop.close()} label="Close" danger>
              <X className="h-3 w-3" />
            </WindowButton>
          </div>
        )}
      </div>

      <div className="absolute bottom-0 left-0 h-px w-full bg-copper/25" />
      <div className="pointer-events-none absolute left-1 top-1/2 h-1 w-1 -translate-y-1/2 rounded-full border border-border bg-panel-elevated" />
      <div className="pointer-events-none absolute right-[calc(100%-4rem)] top-1/2 h-1 w-1 -translate-y-1/2 rounded-full border border-border bg-panel-elevated" />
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
      className={`grid h-9 w-11 place-items-center text-muted-foreground transition-colors duration-150 hover:text-foreground ${
        danger ? "hover:bg-danger/80 hover:text-white" : "hover:bg-panel-elevated"
      }`}
    >
      {children}
    </button>
  );
}
