import { useEffect, useMemo, useState } from "react";
import { APP_BUILD_CODE, APP_VERSION } from "@/lib/version";
import { isElectron } from "@/lib/desktop";
import { usePreferences } from "@/lib/preferences";
import { useTranslation } from "@/lib/i18n";
import { PixelFamiliar } from "@/components/pixel/PixelAssets";

/**
 * The CRT power-on the desktop shell opens with.
 *
 * It exists for one reason: the app should feel like an instrument you switched
 * on, not a page that loaded. So it names the engines as they come up, which
 * doubles as an honest statement of what is actually running locally.
 *
 * Three rules keep it from becoming an obstacle:
 *  - desktop only — a browser tab already has its own chrome
 *  - once per launch — sessionStorage, so a route change never replays it
 *  - `reducedMotion` skips it entirely, like every other animation here
 *
 * Click, any key, or the end of the line list dismisses it.
 */

const SEEN_KEY = "molaris.boot.seen";

/** Milliseconds between lines. Slow enough to read, short enough to sit through. */
const LINE_MS = 190;

export function BootSequence() {
  const { t } = useTranslation();
  const [prefs] = usePreferences();
  const [visible, setVisible] = useState(false);
  const [shown, setShown] = useState(0);

  const lines = useMemo(
    () => [
      t((d) => d.boot.core),
      t((d) => d.boot.elements),
      t((d) => d.boot.engines),
      t((d) => d.boot.prep),
      t((d) => d.boot.inventory),
      t((d) => d.boot.records),
      t((d) => d.boot.familiar),
      t((d) => d.boot.ready),
    ],
    [t],
  );

  // Decided once, on mount: the shell is either a desktop cold start or it isn't.
  useEffect(() => {
    if (prefs.reducedMotion) return;
    if (!isElectron()) return;
    try {
      if (sessionStorage.getItem(SEEN_KEY)) return;
      sessionStorage.setItem(SEEN_KEY, "1");
    } catch {
      // Private mode or a locked-down profile: show it, just don't remember.
    }
    setVisible(true);
  }, [prefs.reducedMotion]);

  useEffect(() => {
    if (!visible) return;
    if (shown >= lines.length) {
      const done = window.setTimeout(() => setVisible(false), 520);
      return () => window.clearTimeout(done);
    }
    const next = window.setTimeout(() => setShown((n) => n + 1), LINE_MS);
    return () => window.clearTimeout(next);
  }, [visible, shown, lines.length]);

  useEffect(() => {
    if (!visible) return;
    const dismiss = () => setVisible(false);
    window.addEventListener("keydown", dismiss);
    window.addEventListener("pointerdown", dismiss);
    return () => {
      window.removeEventListener("keydown", dismiss);
      window.removeEventListener("pointerdown", dismiss);
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      className="boot-overlay fixed inset-0 z-100 grid place-items-center bg-background"
      role="status"
      aria-label={t((d) => d.boot.label)}
    >
      <div className="boot-scanlines pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="relative w-full max-w-md px-8">
        <div className="flex items-center gap-3 border-b border-cyan/20 pb-3">
          <PixelFamiliar size={36} mood="thinking" />
          <div>
            <p className="font-mono text-sm tracking-[0.3em] text-cyan uppercase">
              {t((d) => d.boot.title)}
            </p>
            <p className="font-mono text-[10px] tracking-wider text-muted-foreground/60">
              v{APP_VERSION} · BUILD {APP_BUILD_CODE}
            </p>
          </div>
        </div>

        <ul className="mt-3 space-y-0.5">
          {lines.slice(0, shown).map((line) => (
            <li key={line} className="font-mono text-[11px] text-foreground/70">
              <span className="text-copper">·</span> {line}{" "}
              <span className="text-cyan/70">{t((d) => d.boot.ok)}</span>
            </li>
          ))}
        </ul>

        <p className="mt-4 font-mono text-[10px] text-muted-foreground/40">
          {t((d) => d.boot.skip)}
        </p>
      </div>
    </div>
  );
}
