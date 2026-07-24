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

  const animClass = prefs.reducedMotion ? "" : "";

  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      {/* Pulse rings */}
      {!prefs.reducedMotion && (
        <>
          <div
            className="pulse-ring absolute rounded-full border border-cyan/20"
            style={{ width: size * 0.75, height: size * 0.75 }}
          />
          <div
            className="pulse-ring absolute rounded-full border border-cyan/10"
            style={{ width: size * 0.75, height: size * 0.75, animationDelay: "1s" }}
          />
        </>
      )}

      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="relative">
        <defs>
          <radialGradient id="core-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#54D6E6" stopOpacity="0.4" />
            <stop offset="60%" stopColor="#54D6E6" stopOpacity="0.05" />
            <stop offset="100%" stopColor="#54D6E6" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Outer dashed orbit */}
        <circle cx={c} cy={c} r={r} fill="none" stroke="#2B3435" strokeDasharray="2 4" />
        {/* Inner solid ring */}
        <circle cx={c} cy={c} r={size * 0.3} fill="none" stroke="#2B3435" />
        {/* Core glow */}
        <circle cx={c} cy={c} r={size * 0.18} fill="url(#core-glow)" />
        {/* Center dot */}
        <circle
          cx={c}
          cy={c}
          r={3}
          fill="#54D6E6"
          className={prefs.reducedMotion ? "" : "flicker"}
        />

        {/* Orbiting particles */}
        <g
          className={prefs.reducedMotion ? "" : "orbit"}
          style={{ transformOrigin: `${c}px ${c}px` }}
        >
          {particles.map((p, i) => (
            <circle key={i} cx={p.x} cy={p.y} r={2} fill={i % 2 ? "#B97A3D" : "#E9E1D0"} />
          ))}
        </g>
        <g
          className={prefs.reducedMotion ? "" : "orbit-rev"}
          style={{ transformOrigin: `${c}px ${c}px` }}
        >
          <circle cx={c + size * 0.42} cy={c} r={2.5} fill="#54D6E6" />
          <circle cx={c - size * 0.42} cy={c} r={1.5} fill="#9DCE72" />
        </g>

        {/* Corner calibration ticks */}
        {[
          [8, 8],
          [size - 8, 8],
          [8, size - 8],
          [size - 8, size - 8],
        ].map(([x, y], i) => (
          <g key={i} stroke="#2B3435">
            <line x1={x - 4} y1={y} x2={x + 4} y2={y} />
            <line x1={x} y1={y - 4} x2={x} y2={y + 4} />
          </g>
        ))}
      </svg>

      {/* Labels */}
      <div className="absolute bottom-1 left-1 font-mono text-[8px] tracking-[0.2em] text-muted-foreground/40">
        RXN-CORE
      </div>
      <div className="absolute bottom-1 right-1 font-mono text-[8px] tracking-[0.2em] text-cyan">
        ONLINE
      </div>
    </div>
  );
}
