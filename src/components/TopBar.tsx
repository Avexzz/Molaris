import { Minus, Square, X } from "lucide-react";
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
          <span className="font-mono text-[8px] tracking-[0.12em] text-copper/70">v0.3.1</span>
        </div>
      </div>

      {/* Center: status */}
      <div className="absolute left-1/2 -translate-x-1/2">
        <div className="flex items-center gap-2 border border-border/40 bg-panel-elevated/60 px-3 py-0.5 font-mono text-[9px] tracking-widest text-muted-foreground/70">
          <StatusLamp color="green" size={3} />
          <span>LOCAL</span>
          <span className="text-border">/</span>
          <span className="text-positive">OFFLINE</span>
        </div>
      </div>

      {/* Right: mode + window controls */}
      <div className="flex items-center gap-2">
        <span className="font-mono text-[9px] tracking-widest text-muted-foreground/40">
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
