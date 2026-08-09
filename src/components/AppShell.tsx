import { useEffect, type ReactNode } from "react";
import { TopBar } from "./TopBar";
import { Sidebar } from "./Sidebar";
import { CommandPalette } from "./CommandPalette";
import { BootSequence } from "./BootSequence";
import { usePreferences } from "@/lib/preferences";
import { probeAssets } from "@/lib/visual-assets";

export function AppShell({ children }: { children: ReactNode }) {
  const [prefs] = usePreferences();

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.density = prefs.density;
    root.dataset.reducedMotion = String(prefs.reducedMotion);
  }, [prefs.density, prefs.reducedMotion]);

  useEffect(() => {
    probeAssets();
  }, []);

  return (
    <div className="app-shell flex h-screen flex-col overflow-hidden bg-background text-foreground">
      <div className="ambient-glow" aria-hidden="true">
        <div className="ambient-blob ambient-blob-cyan" />
        <div className="ambient-blob ambient-blob-violet" />
        <div className="ambient-blob ambient-blob-copper" />
      </div>
      <TopBar />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar />
        <main className="relative flex-1 overflow-y-auto">
          <div className="pointer-events-none absolute inset-0 tech-grid opacity-20" />
          <div className="fade-in relative mx-auto max-w-[1400px] px-6 py-6">{children}</div>
        </main>
      </div>
      <CommandPalette />
      <BootSequence />
    </div>
  );
}
