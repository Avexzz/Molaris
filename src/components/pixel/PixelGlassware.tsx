import type { CSSProperties, ReactElement, ReactNode } from "react";
import type { GlasswareKind } from "@/lib/chemistry/glassware";
import type { PrepStepAction } from "@/lib/chemistry/prep";

/**
 * Glassware sprites for the recipe card.
 *
 * Each one is a 16x16 pixel drawing on the same three-colour palette as
 * `PixelAssets.tsx`: outline in `currentColor`, liquid in cyan, metal and marks
 * in copper. Drawn on whole-pixel coordinates with `crispEdges` so they stay
 * sharp at any integer scale.
 */

type SpriteProps = {
  size?: number;
  className?: string;
};

const crispStyle = { shapeRendering: "crispEdges" } as CSSProperties;

function Sprite({ size = 24, className = "", children }: SpriteProps & { children: ReactNode }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      width={size}
      height={size}
      viewBox="0 0 16 16"
      style={crispStyle}
    >
      {children}
    </svg>
  );
}

/** The one piece of glass that is accurate at exactly one mark. */
export function PixelVolumetricFlask(props: SpriteProps) {
  return (
    <Sprite {...props}>
      <path
        fill="currentColor"
        d="M6 1h4v1H6zM7 2h2v5H7zM6 7h4v1H6zM5 8h6v1H5zM4 9h8v5H4zM3 14h10v1H3z"
      />
      <path fill="var(--cyan)" d="M5 10h6v4H5zM8 4h1v3H8z" />
      {/* the graduation mark — the whole point of the vessel */}
      <path fill="var(--copper)" d="M6 5h3v1H6zM4 14h8v1H4z" />
    </Sprite>
  );
}

export function PixelVolumetricPipette(props: SpriteProps) {
  return (
    <Sprite {...props}>
      <path fill="currentColor" d="M7 1h2v3H7zM6 4h4v3H6zM5 7h6v3H5zM6 10h4v3H6zM7 13h2v2H7z" />
      <path fill="var(--cyan)" d="M6 8h4v2H6zM7 11h2v2H7zM7 6h2v1H7z" />
      <path fill="var(--copper)" d="M7 3h2v1H7z" />
    </Sprite>
  );
}

export function PixelBurette(props: SpriteProps) {
  return (
    <Sprite {...props}>
      <path fill="currentColor" d="M6 1h4v11H6zM7 12h2v2H7zM7 14h2v1H7z" />
      <path fill="var(--cyan)" d="M7 3h2v9H7z" />
      {/* scale ticks down the barrel, stopcock at the bottom */}
      <path fill="var(--copper)" d="M6 4h1v1H6zm0 2h1v1H6zm0 2h1v1H6zm0 2h1v1H6zM5 12h6v1H5z" />
    </Sprite>
  );
}

export function PixelGraduatedCylinder(props: SpriteProps) {
  return (
    <Sprite {...props}>
      <path fill="currentColor" d="M5 1h6v13H5zM4 14h8v1H4z" />
      <path fill="var(--cyan)" d="M6 6h4v8H6z" />
      <path fill="var(--copper)" d="M5 3h2v1H5zm0 2h2v1H5zm0 2h2v1H5zm0 2h2v1H5zm0 2h2v1H5z" />
    </Sprite>
  );
}

export function PixelMicropipette(props: SpriteProps) {
  return (
    <Sprite {...props}>
      <path fill="currentColor" d="M6 1h4v2H6zM6 3h4v6H6zM7 9h2v3H7zM7 12h2v3H7z" />
      <path fill="var(--copper)" d="M6 2h4v1H6zM5 5h6v1H5z" />
      {/* the volume window and the tip */}
      <path fill="var(--cyan)" d="M7 6h2v2H7zM7 13h2v2H7z" />
    </Sprite>
  );
}

export function PixelBeaker(props: SpriteProps) {
  return (
    <Sprite {...props}>
      <path fill="currentColor" d="M3 3h10v1H3zM4 4h8v10H4zM3 14h10v1H3z" />
      <path fill="var(--cyan)" d="M5 8h6v6H5z" />
      <path fill="var(--copper)" d="M4 6h2v1H4zm0 3h2v1H4zM11 3h2v1h-2z" />
    </Sprite>
  );
}

export function PixelSpatula(props: SpriteProps) {
  return (
    <Sprite {...props}>
      <path fill="currentColor" d="M10 2h4v1h-4zM9 3h4v1H9zM4 8h5v1H4zM3 9h5v2H3zM4 11h4v1H4z" />
      <path fill="var(--copper)" d="m8 4 4 0v1H8zM6 6h4v1H6zM7 5h4v1H7z" />
      <path fill="var(--cyan)" d="M5 9h2v1H5z" />
    </Sprite>
  );
}

export function PixelWatchGlass(props: SpriteProps) {
  return (
    <Sprite {...props}>
      <path fill="currentColor" d="M3 8h10v1H3zM4 9h8v1H4zM5 10h6v1H5z" />
      <path fill="var(--cyan)" d="M5 9h6v1H5z" />
      <path fill="var(--copper)" d="M6 6h4v2H6zM7 5h2v1H7z" />
    </Sprite>
  );
}

const BY_KIND: Record<GlasswareKind, (props: SpriteProps) => ReactElement> = {
  "volumetric-flask": PixelVolumetricFlask,
  "volumetric-pipette": PixelVolumetricPipette,
  burette: PixelBurette,
  "graduated-cylinder": PixelGraduatedCylinder,
  micropipette: PixelMicropipette,
};

/** Picks the sprite for a catalogue item's kind. */
export function PixelGlasswareIcon({
  kind,
  size = 24,
  className = "",
}: SpriteProps & { kind: GlasswareKind }) {
  const Component = BY_KIND[kind];
  return <Component size={size} className={className} />;
}

const BY_ACTION: Partial<Record<PrepStepAction, (props: SpriteProps) => ReactElement>> = {
  weigh: PixelWatchGlass,
  dissolve: PixelBeaker,
  "prefill-solvent": PixelBeaker,
  label: PixelSpatula,
};

/**
 * The sprite for a recipe step: its glassware when the engine chose a specific
 * piece, otherwise something that stands for the gesture.
 */
export function PixelStepIcon({
  action,
  kind,
  size = 24,
  className = "",
}: SpriteProps & { action: PrepStepAction; kind?: GlasswareKind }) {
  if (kind) return <PixelGlasswareIcon kind={kind} size={size} className={className} />;
  const Component = BY_ACTION[action] ?? PixelBeaker;
  return <Component size={size} className={className} />;
}
