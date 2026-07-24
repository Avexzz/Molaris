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
