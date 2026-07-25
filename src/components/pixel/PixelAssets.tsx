import type { CSSProperties } from "react";

type PixelIconProps = {
  size?: number;
  className?: string;
};

const crispStyle = { shapeRendering: "crispEdges" } as CSSProperties;

export function PixelFlask({ size = 32, className = "" }: PixelIconProps) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      width={size}
      height={size}
      viewBox="0 0 16 16"
      style={crispStyle}
    >
      <path fill="currentColor" d="M6 1h4v1H9v4l4 6v2H3v-2l4-6V2H6V1Zm2 2v4l-2 3h4L8 7V3Z" />
      <path fill="var(--cyan)" d="M5 11h6v2H5zM6 9h1v1H6zm3-1h1v1H9z" />
      <path fill="var(--copper)" d="M4 14h8v1H4z" />
    </svg>
  );
}

export function PixelBalance({ size = 32, className = "" }: PixelIconProps) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      width={size}
      height={size}
      viewBox="0 0 16 16"
      style={crispStyle}
    >
      <path fill="currentColor" d="M7 1h2v2h5v1H9v8h3v1H4v-1h3V4H2V3h5V1Z" />
      <path fill="var(--copper)" d="M2 5h1v2H2zm11 0h1v2h-1zM1 7h4v1H1zm10 0h4v1h-4z" />
      <path fill="var(--cyan)" d="M2 8h2v1H2zm10 0h2v1h-2zM7 3h2v1H7z" />
    </svg>
  );
}

export function PixelMolecule({ size = 32, className = "" }: PixelIconProps) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      width={size}
      height={size}
      viewBox="0 0 16 16"
      style={crispStyle}
    >
      <path fill="currentColor" d="M3 3h3v3H3zm7 7h3v3h-3zM4 10h2v2H4zm6-6h2v2h-2z" />
      <path fill="var(--copper)" d="m6 5 1-1 5 6-1 1zM5 9h1v2H5zm1-2h1v2H6z" />
      <path fill="var(--cyan)" d="M4 4h1v1H4zm7 7h1v1h-1zM10 4h2v2h-2z" />
    </svg>
  );
}

export function PixelThermometer({ size = 32, className = "" }: PixelIconProps) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      width={size}
      height={size}
      viewBox="0 0 16 16"
      style={crispStyle}
    >
      <path
        fill="currentColor"
        d="M6 1h4v8.17a3 3 0 1 1-4 0V1Zm1 1v6.59l-.35.28a2 2 0 1 0 2.7 0L9 8.59V2H7Z"
      />
      <path fill="var(--danger)" d="M7 9v3.17a1.5 1.5 0 1 0 2 0V9H7Z" />
      <path fill="var(--cyan)" d="M7 3h2v1H7zm0 2h2v1H7z" />
    </svg>
  );
}

export function PixelSpark({ size = 16, className = "" }: PixelIconProps) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      width={size}
      height={size}
      viewBox="0 0 8 8"
      style={crispStyle}
    >
      <path fill="currentColor" d="M3 0h2v3h3v2H5v3H3V5H0V3h3V0Z" />
      <path fill="var(--cyan)" d="M3 3h2v2H3z" />
    </svg>
  );
}

export function PixelFamiliar({
  size = 48,
  className = "",
  reduced = false,
}: PixelIconProps & { reduced?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      width={size}
      height={size}
      viewBox="0 0 18 17"
      style={crispStyle}
    >
      <defs>
        <radialGradient id="familiar-glow" cx="50%" cy="45%" r="55%">
          <stop offset="0%" stopColor="var(--violet)" stopOpacity="0.45" />
          <stop offset="100%" stopColor="var(--violet)" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle
        cx="9"
        cy="8"
        r="8.5"
        fill="url(#familiar-glow)"
        className={reduced ? "" : "sparkle"}
        style={{ animationDuration: "5s" }}
      />
      <ellipse cx="9" cy="15.3" rx="5" ry="1.1" fill="#000" opacity="0.22" />
      <g className={reduced ? "" : "familiar-bob"}>
        {/* Body — a round, friendly blob */}
        <g fill="var(--violet)">
          <rect x="7" y="1" width="4" height="1" />
          <rect x="5" y="2" width="8" height="1" />
          <rect x="3" y="3" width="12" height="1" />
          <rect x="2" y="4" width="14" height="7" />
          <rect x="3" y="11" width="12" height="1" />
          <rect x="5" y="12" width="8" height="1" />
          <rect x="7" y="13" width="4" height="1" />
        </g>
        {/* Copper ear tuft */}
        <rect x="8" y="0" width="2" height="1" fill="var(--copper-light)" />
        {/* Shine */}
        <rect x="4" y="3" width="2" height="2" fill="var(--cyan)" opacity="0.4" />
        {/* Eyes, with a glossy highlight */}
        <g className={reduced ? "" : "blink"}>
          <rect x="5" y="6" width="2" height="2" fill="#0a1018" />
          <rect x="11" y="6" width="2" height="2" fill="#0a1018" />
          <rect x="5" y="6" width="1" height="1" fill="#eef6f5" opacity="0.9" />
          <rect x="11" y="6" width="1" height="1" fill="#eef6f5" opacity="0.9" />
        </g>
        {/* Blush */}
        <rect x="3" y="8" width="1" height="1" fill="var(--copper-light)" opacity="0.75" />
        <rect x="14" y="8" width="1" height="1" fill="var(--copper-light)" opacity="0.75" />
        {/* Content little smile */}
        <rect x="8" y="9" width="2" height="1" fill="#0a1018" />
        {/* Alchemical collar with two rune motes */}
        <rect x="3" y="11" width="12" height="1" fill="var(--copper)" opacity="0.9" />
        <rect x="5" y="11" width="1" height="1" fill="var(--cyan)" />
        <rect x="12" y="11" width="1" height="1" fill="var(--cyan)" />
      </g>
    </svg>
  );
}

// Hand-drawn 5x7 bitmap font, just enough glyphs for the MOLARIS wordmark.
const WORDMARK_FONT: Record<string, string[]> = {
  M: ["10001", "11011", "10101", "10001", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  I: ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
};
const WORDMARK_GLYPH_W = 5;
const WORDMARK_GLYPH_H = 7;

export function PixelWordmark({
  text,
  pixel = 2,
  gap = 1,
  color = "currentColor",
  className = "",
}: {
  text: string;
  pixel?: number;
  gap?: number;
  color?: string;
  className?: string;
}) {
  const letters = text.toUpperCase().split("");
  const advance = (WORDMARK_GLYPH_W + gap) * pixel;
  const width = letters.length * advance - gap * pixel;
  const height = WORDMARK_GLYPH_H * pixel;

  return (
    <svg
      aria-hidden="true"
      className={className}
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={crispStyle}
    >
      {letters.map((ch, li) => {
        const glyph = WORDMARK_FONT[ch];
        if (!glyph) return null;
        const ox = li * advance;
        return (
          <g key={`${ch}-${li}`}>
            {glyph.flatMap((row, ry) =>
              [...row].map((bit, rx) =>
                bit === "1" ? (
                  <rect
                    key={`${ry}-${rx}`}
                    x={ox + rx * pixel}
                    y={ry * pixel}
                    width={pixel}
                    height={pixel}
                    fill={color}
                  />
                ) : null,
              ),
            )}
          </g>
        );
      })}
    </svg>
  );
}

export function TransmutationApparatus({
  size = 176,
  active = false,
  className = "",
}: PixelIconProps & { active?: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={`transmutation-apparatus ${active ? "is-active" : ""} ${className}`}
      style={{ "--apparatus-size": `${size}px` } as CSSProperties}
    />
  );
}
