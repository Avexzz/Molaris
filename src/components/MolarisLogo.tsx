export function MolarisLogo({ size = 20 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ shapeRendering: "crispEdges" }}
    >
      {/* Flask body */}
      <path d="M7 2h6v4l3 8H4l3-8V2z" fill="none" stroke="currentColor" strokeWidth="1" />
      {/* Flask neck */}
      <line x1="8" y1="2" x2="12" y2="2" stroke="currentColor" strokeWidth="1" />
      {/* Liquid level */}
      <path d="M5.5 11h9l-1.5 3H7l-1.5-3z" fill="currentColor" opacity="0.15" />
      {/* Bubbles */}
      <rect x="9" y="9" width="1" height="1" fill="currentColor" opacity="0.4" />
      <rect x="11" y="8" width="1" height="1" fill="currentColor" opacity="0.3" />
      {/* Molecular bonds */}
      <circle
        cx="4"
        cy="6"
        r="1.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="0.5"
        opacity="0.5"
      />
      <circle
        cx="16"
        cy="6"
        r="1.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="0.5"
        opacity="0.5"
      />
      <line x1="5.5" y1="6" x2="7" y2="6" stroke="currentColor" strokeWidth="0.5" opacity="0.5" />
      <line x1="13" y1="6" x2="14.5" y2="6" stroke="currentColor" strokeWidth="0.5" opacity="0.5" />
      {/* Sparkle */}
      <rect x="9" y="4" width="1" height="1" fill="currentColor" opacity="0.6" />
    </svg>
  );
}
