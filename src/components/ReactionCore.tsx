import { usePreferences } from "@/lib/preferences";

export function ReactionCore({ size = 220 }: { size?: number }) {
  const [prefs] = usePreferences();
  const c = size / 2;
  const r = size * 0.42;
  const particles = Array.from({ length: 6 }).map((_, i) => {
    const angle = (i / 6) * Math.PI * 2;
    return {
      x: c + Math.cos(angle) * (size * 0.32),
      y: c + Math.sin(angle) * (size * 0.32),
    };
  });

  const reduced = prefs.reducedMotion;

  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      {/* Outer calibration ring */}
      {!reduced && (
        <div
          className="pulse-ring absolute rounded-full border border-cyan/15"
          style={{ width: size * 0.82, height: size * 0.82 }}
        />
      )}

      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="relative"
        style={{ shapeRendering: "crispEdges" }}
      >
        <defs>
          <radialGradient id="core-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#64E6DF" stopOpacity="0.35" />
            <stop offset="50%" stopColor="#64E6DF" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#64E6DF" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="core-inner" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#64E6DF" stopOpacity="0.15" />
            <stop offset="100%" stopColor="#64E6DF" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Outer calibration circle - dashed */}
        <circle
          cx={c}
          cy={c}
          r={r}
          fill="none"
          stroke="#1E2D3D"
          strokeDasharray="1 3"
          strokeWidth="0.5"
        />

        {/* Calibration ticks around outer ring */}
        {Array.from({ length: 24 }).map((_, i) => {
          const angle = (i / 24) * Math.PI * 2;
          const inner = r - 4;
          const outer = r + 2;
          return (
            <line
              key={`tick-${i}`}
              x1={c + Math.cos(angle) * inner}
              y1={c + Math.sin(angle) * inner}
              x2={c + Math.cos(angle) * outer}
              y2={c + Math.sin(angle) * outer}
              stroke="#1E2D3D"
              strokeWidth={i % 6 === 0 ? "0.8" : "0.4"}
            />
          );
        })}

        {/* Middle ring */}
        <circle cx={c} cy={c} r={size * 0.3} fill="none" stroke="#1E2D3D" strokeWidth="0.5" />

        {/* Inner glow ring */}
        <circle
          cx={c}
          cy={c}
          r={size * 0.22}
          fill="url(#core-inner)"
          stroke="#1E2D3D"
          strokeWidth="0.3"
          strokeDasharray="2 2"
        />

        {/* Core glow */}
        <circle cx={c} cy={c} r={size * 0.15} fill="url(#core-glow)" />

        {/* Pixel segments around center */}
        {[0, 45, 90, 135, 180, 225, 270, 315].map((deg, i) => {
          const angle = (deg * Math.PI) / 180;
          const dist = size * 0.12;
          const x = c + Math.cos(angle) * dist;
          const y = c + Math.sin(angle) * dist;
          return (
            <rect
              key={`seg-${i}`}
              x={x - 1.5}
              y={y - 1.5}
              width={3}
              height={3}
              fill={i % 2 === 0 ? "#64E6DF" : "#C78657"}
              opacity={0.4}
            />
          );
        })}

        {/* Center dot */}
        <rect
          x={c - 2}
          y={c - 2}
          width={4}
          height={4}
          fill="#64E6DF"
          className={reduced ? "" : "flicker"}
        />

        {/* Orbiting particles */}
        <g className={reduced ? "" : "orbit"} style={{ transformOrigin: `${c}px ${c}px` }}>
          {particles.map((p, i) => (
            <rect
              key={i}
              x={p.x - 1.5}
              y={p.y - 1.5}
              width={3}
              height={3}
              fill={i % 2 ? "#C78657" : "#E4E7E7"}
              opacity={0.7}
            />
          ))}
        </g>
        <g className={reduced ? "" : "orbit-rev"} style={{ transformOrigin: `${c}px ${c}px` }}>
          <rect
            x={c + size * 0.42 - 2}
            y={c - 2}
            width={4}
            height={4}
            fill="#64E6DF"
            opacity={0.8}
          />
          <rect
            x={c - size * 0.42 - 1}
            y={c - 1}
            width={2}
            height={2}
            fill="#73C991"
            opacity={0.6}
          />
        </g>

        {/* Corner calibration marks */}
        {[
          [6, 6],
          [size - 6, 6],
          [6, size - 6],
          [size - 6, size - 6],
        ].map(([x, y], i) => (
          <g key={`corner-${i}`} stroke="#1E2D3D" strokeWidth="0.5">
            <line x1={x - 3} y1={y} x2={x + 3} y2={y} />
            <line x1={x} y1={y - 3} x2={x} y2={y + 3} />
          </g>
        ))}

        {/* Measurement marks on edges */}
        {[0.25, 0.5, 0.75].map((frac) => (
          <g key={`measure-${frac}`} stroke="#1E2D3D" strokeWidth="0.3">
            <line x1={size * frac} y1={2} x2={size * frac} y2={6} />
            <line x1={size * frac} y1={size - 6} x2={size * frac} y2={size - 2} />
            <line x1={2} y1={size * frac} x2={6} y2={size * frac} />
            <line x1={size - 6} y1={size * frac} x2={size - 2} y2={size * frac} />
          </g>
        ))}
      </svg>

      {/* Labels */}
      <div className="absolute bottom-1 left-1 font-mono text-[7px] tracking-[0.2em] text-muted-foreground/30">
        RXN-CORE
      </div>
      <div className="absolute bottom-1 right-1 font-mono text-[7px] tracking-[0.2em] text-cyan/60">
        ONLINE
      </div>
    </div>
  );
}
