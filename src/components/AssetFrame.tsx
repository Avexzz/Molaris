import { useEffect, useState, type ReactNode } from "react";
import { usePreferences } from "@/lib/preferences";

type AssetFrameProps = {
  src?: string;
  alt?: string;
  width?: number;
  height?: number;
  className?: string;
  /** Shown when src is missing or fails to load */
  fallback?: ReactNode;
  /** If true, image will use pixelated rendering */
  pixelated?: boolean;
  /** Decorative assets get pointer-events: none */
  decorative?: boolean;
};

export function AssetFrame({
  src,
  alt = "",
  width = 120,
  height = 120,
  className = "",
  fallback,
  pixelated = false,
  decorative = false,
}: AssetFrameProps) {
  const [prefs] = usePreferences();
  const [loaded, setLoaded] = useState<boolean | null>(null);

  useEffect(() => {
    if (!src) {
      setLoaded(false);
      return;
    }
    const img = new Image();
    img.onload = () => setLoaded(true);
    img.onerror = () => setLoaded(false);
    img.src = src;
  }, [src]);

  // Reduce Motion: skip decorative assets entirely
  if (decorative && prefs.reducedMotion) return null;

  // No src or failed to load → show fallback
  if (!src || loaded === false) {
    return (
      <div
        className={`relative flex items-center justify-center border border-border bg-panel-elevated ${className}`}
        style={{ width, height }}
      >
        {fallback ?? <DefaultFallback width={width} height={height} />}
      </div>
    );
  }

  // Still loading → show placeholder
  if (loaded === null) {
    return (
      <div
        className={`relative flex items-center justify-center border border-border bg-panel-elevated ${className}`}
        style={{ width, height }}
      />
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      width={width}
      height={height}
      className={`border border-border bg-panel-elevated ${className}`}
      style={{
        objectFit: "contain",
        imageRendering: pixelated ? "pixelated" : "auto",
        pointerEvents: decorative ? "none" : "auto",
      }}
    />
  );
}

function DefaultFallback({ width, height }: { width: number; height: number }) {
  return (
    <svg width={width * 0.6} height={height * 0.6} viewBox="0 0 48 48" className="opacity-30">
      {/* Simple alchemical circle */}
      <circle cx="24" cy="24" r="20" fill="none" stroke="currentColor" strokeWidth="0.5" />
      <circle
        cx="24"
        cy="24"
        r="12"
        fill="none"
        stroke="currentColor"
        strokeWidth="0.5"
        strokeDasharray="2 3"
      />
      <circle cx="24" cy="24" r="4" fill="none" stroke="currentColor" strokeWidth="0.5" />
      {/* Cross lines */}
      <line
        x1="24"
        y1="4"
        x2="24"
        y2="44"
        stroke="currentColor"
        strokeWidth="0.3"
        strokeDasharray="1 2"
      />
      <line
        x1="4"
        y1="24"
        x2="44"
        y2="24"
        stroke="currentColor"
        strokeWidth="0.3"
        strokeDasharray="1 2"
      />
      {/* Diagonal lines */}
      <line
        x1="10"
        y1="10"
        x2="38"
        y2="38"
        stroke="currentColor"
        strokeWidth="0.3"
        strokeDasharray="1 2"
      />
      <line
        x1="38"
        y1="10"
        x2="10"
        y2="38"
        stroke="currentColor"
        strokeWidth="0.3"
        strokeDasharray="1 2"
      />
    </svg>
  );
}
