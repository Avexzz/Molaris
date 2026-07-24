import { useEffect, useState } from "react";
import { usePreferences } from "@/lib/preferences";

const ASSET = "/assets/transmutation-loop.gif";

export function TransmutationDetail({
  size = 96,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  const [prefs] = usePreferences();
  const [present, setPresent] = useState<boolean | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(ASSET, { method: "HEAD" })
      .then((res) => {
        if (!cancelled) setPresent(res.ok);
      })
      .catch(() => {
        if (!cancelled) setPresent(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!present || prefs.reducedMotion) return null;

  return (
    <img
      src={ASSET}
      alt=""
      aria-hidden
      width={size}
      height={size}
      className={`pointer-events-none select-none opacity-70 ${className}`}
      style={{ background: "transparent", imageRendering: "pixelated" }}
    />
  );
}
