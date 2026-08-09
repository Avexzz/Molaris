import type { CSSProperties, ReactNode } from "react";
import type { GhsPictogram } from "@/lib/chemistry/ghs";

/**
 * The nine GHS pictograms, drawn in the house style.
 *
 * The real ones are a red-bordered diamond standing on a corner with a black
 * symbol on white. These keep that silhouette — the shape is the fastest thing
 * to recognize across a bench — but render the diamond and symbol as pixels on
 * a 16x16 grid so they sit beside the rest of the sprites without looking
 * pasted in from a datasheet.
 *
 * These are decoration for a local planning tool, not a substitute for the
 * labelling on the bottle.
 */

type SpriteProps = {
  size?: number;
  className?: string;
};

const crispStyle = { shapeRendering: "crispEdges" } as CSSProperties;

/** The red diamond that every pictogram sits inside. */
function Diamond({ size = 20, className = "", children }: SpriteProps & { children: ReactNode }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      width={size}
      height={size}
      viewBox="0 0 16 16"
      style={crispStyle}
    >
      {/* White field, stepped one pixel per row into a diamond */}
      <g fill="var(--panel-inner, #0d1117)">
        <rect x="7" y="1" width="2" height="1" />
        <rect x="6" y="2" width="4" height="1" />
        <rect x="5" y="3" width="6" height="1" />
        <rect x="4" y="4" width="8" height="1" />
        <rect x="3" y="5" width="10" height="1" />
        <rect x="2" y="6" width="12" height="1" />
        <rect x="1" y="7" width="14" height="2" />
        <rect x="2" y="9" width="12" height="1" />
        <rect x="3" y="10" width="10" height="1" />
        <rect x="4" y="11" width="8" height="1" />
        <rect x="5" y="12" width="6" height="1" />
        <rect x="6" y="13" width="4" height="1" />
        <rect x="7" y="14" width="2" height="1" />
      </g>
      {/* Red border, one pixel wide, following the same steps */}
      <g fill="var(--danger)">
        <rect x="7" y="0" width="2" height="1" />
        <rect x="5" y="1" width="2" height="1" />
        <rect x="9" y="1" width="2" height="1" />
        <rect x="4" y="2" width="2" height="1" />
        <rect x="10" y="2" width="2" height="1" />
        <rect x="3" y="3" width="2" height="1" />
        <rect x="11" y="3" width="2" height="1" />
        <rect x="2" y="4" width="2" height="1" />
        <rect x="12" y="4" width="2" height="1" />
        <rect x="1" y="5" width="2" height="1" />
        <rect x="13" y="5" width="2" height="1" />
        <rect x="0" y="6" width="2" height="1" />
        <rect x="14" y="6" width="2" height="1" />
        <rect x="0" y="7" width="1" height="2" />
        <rect x="15" y="7" width="1" height="2" />
        <rect x="0" y="9" width="2" height="1" />
        <rect x="14" y="9" width="2" height="1" />
        <rect x="1" y="10" width="2" height="1" />
        <rect x="13" y="10" width="2" height="1" />
        <rect x="2" y="11" width="2" height="1" />
        <rect x="12" y="11" width="2" height="1" />
        <rect x="3" y="12" width="2" height="1" />
        <rect x="11" y="12" width="2" height="1" />
        <rect x="4" y="13" width="2" height="1" />
        <rect x="10" y="13" width="2" height="1" />
        <rect x="5" y="14" width="2" height="1" />
        <rect x="9" y="14" width="2" height="1" />
        <rect x="7" y="15" width="2" height="1" />
      </g>
      <g fill="currentColor">{children}</g>
    </svg>
  );
}

/** Exploding bomb. */
export function GhsExplosive(props: SpriteProps) {
  return (
    <Diamond {...props}>
      <path d="M7 5h2v1H7zM6 6h4v3H6zM7 9h2v1H7z" />
      <path d="M5 4h1v1H5zm5 0h1v1h-1zM4 7h1v1H4zm7 0h1v1h-1zM5 10h1v1H5zm5 0h1v1h-1z" />
    </Diamond>
  );
}

/** Flame. */
export function GhsFlammable(props: SpriteProps) {
  return (
    <Diamond {...props}>
      <path d="M8 3h1v2H8zM7 5h2v1H7zM6 6h1v3H6zM9 6h1v3H9zM7 9h2v2H7z" />
      <path d="M5 10h6v1H5z" />
    </Diamond>
  );
}

/** Flame over a circle. */
export function GhsOxidizing(props: SpriteProps) {
  return (
    <Diamond {...props}>
      <path d="M8 3h1v2H8zM7 5h1v1H7zM9 5h1v1H9z" />
      <path d="M6 8h4v1H6zM5 9h1v2H5zm5 0h1v2h-1zM6 11h4v1H6z" />
    </Diamond>
  );
}

/** Gas cylinder. */
export function GhsCompressedGas(props: SpriteProps) {
  return (
    <Diamond {...props}>
      <path d="M7 3h2v1H7zM6 4h4v8H6z" />
      <path d="M5 5h1v6H5zm5 0h1v6h-1z" />
    </Diamond>
  );
}

/** Corrosion: two drops eating a surface and a hand. */
export function GhsCorrosive(props: SpriteProps) {
  return (
    <Diamond {...props}>
      <path d="M4 3h1v3H4zM5 6h2v1H5z" />
      <path d="M10 3h1v3h-1zM9 6h2v1H9z" />
      <path d="M3 8h10v1H3zM4 9h2v1H4zm5 0h3v1H9z" />
    </Diamond>
  );
}

/** Skull and crossbones. */
export function GhsToxic(props: SpriteProps) {
  return (
    <Diamond {...props}>
      <path d="M6 4h4v4H6zM7 8h2v1H7z" />
      <path d="M5 10h6v1H5zM4 9h1v1H4zm7 0h1v1h-1zM4 11h1v1H4zm7 0h1v1h-1z" />
      <path fill="var(--panel-inner, #0d1117)" d="M6 5h1v2H6zm3 0h1v2H9z" />
    </Diamond>
  );
}

/** Exclamation mark. */
export function GhsHarmful(props: SpriteProps) {
  return (
    <Diamond {...props}>
      <path d="M7 4h2v5H7zM7 10h2v2H7z" />
    </Diamond>
  );
}

/** Health hazard: the starburst over a torso. */
export function GhsHealthHazard(props: SpriteProps) {
  return (
    <Diamond {...props}>
      <path d="M6 4h4v8H6zM5 6h1v4H5zm5 0h1v4h-1z" />
      <path fill="var(--copper)" d="M7 5h2v2H7zM6 6h4v1H6z" />
    </Diamond>
  );
}

/** Environmental: a dead fish and a bare tree. */
export function GhsEnvironmental(props: SpriteProps) {
  return (
    <Diamond {...props}>
      <path d="M4 5h1v4H4zM3 6h1v2H3zM5 6h1v2H5z" />
      <path d="M9 4h1v6H9zM8 5h1v1H8zm2 0h1v1h-1zM7 6h1v1H7zm4 0h1v1h-1z" />
      <path d="M3 11h10v1H3z" />
    </Diamond>
  );
}

const BY_PICTOGRAM: Record<GhsPictogram, (props: SpriteProps) => ReactNode> = {
  explosive: GhsExplosive,
  flammable: GhsFlammable,
  oxidizing: GhsOxidizing,
  "compressed-gas": GhsCompressedGas,
  corrosive: GhsCorrosive,
  toxic: GhsToxic,
  harmful: GhsHarmful,
  "health-hazard": GhsHealthHazard,
  environmental: GhsEnvironmental,
};

/** Renders one pictogram by code. */
export function GhsPictogramIcon({
  pictogram,
  size = 20,
  className = "",
}: SpriteProps & { pictogram: GhsPictogram }) {
  const Component = BY_PICTOGRAM[pictogram];
  return <Component size={size} className={className} />;
}

/**
 * A row of pictograms with accessible names. The label comes from the caller so
 * this component holds no strings of its own.
 */
export function GhsPictogramRow({
  pictograms,
  label,
  size = 20,
  className = "",
}: SpriteProps & { pictograms: readonly GhsPictogram[]; label: (p: GhsPictogram) => string }) {
  if (pictograms.length === 0) return null;

  return (
    <ul className={`flex flex-wrap items-center gap-1 ${className}`}>
      {pictograms.map((pictogram) => (
        <li key={pictogram} title={label(pictogram)} className="text-foreground">
          <GhsPictogramIcon pictogram={pictogram} size={size} />
          <span className="sr-only">{label(pictogram)}</span>
        </li>
      ))}
    </ul>
  );
}
