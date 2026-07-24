// Typed manifest for local raster/vector assets.
// All paths are relative to the public/ directory and work with both
// Vite dev server and Electron file:// loading.
// Assets are optional — every consumer must handle absence gracefully.

export type AssetId =
  | "bootLogo"
  | "transmutationLoop"
  | "transmutationApparatus"
  | "emptyEquation"
  | "emptyNotes"
  | "emptyTimers"
  | "molarMassIcon"
  | "dilutionIcon"
  | "stoichiometryIcon"
  | "periodicTableIcon"
  | "elementSpecimen";

export type AssetEntry = {
  id: AssetId;
  /** Path relative to public/ */
  path: string;
  /** Human label for devtools */
  label: string;
  /** True once the file actually exists on disk */
  available: boolean;
};

const MANIFEST: AssetEntry[] = [
  { id: "bootLogo", path: "/assets/boot-logo.png", label: "Boot logo", available: false },
  {
    id: "transmutationLoop",
    path: "/assets/transmutation-loop.gif",
    label: "Transmutation loop",
    available: false,
  },
  {
    id: "transmutationApparatus",
    path: "/assets/pixel/transmutation-apparatus-sprite.png",
    label: "Four-frame transmutation apparatus",
    available: true,
  },
  {
    id: "emptyEquation",
    path: "/assets/empty-equation.png",
    label: "Empty equation state",
    available: false,
  },
  {
    id: "emptyNotes",
    path: "/assets/empty-notes.png",
    label: "Empty notes state",
    available: false,
  },
  {
    id: "emptyTimers",
    path: "/assets/empty-timers.png",
    label: "Empty timers state",
    available: false,
  },
  {
    id: "molarMassIcon",
    path: "/assets/icons/molar-mass.png",
    label: "Molar mass icon",
    available: false,
  },
  {
    id: "dilutionIcon",
    path: "/assets/icons/dilution.png",
    label: "Dilution icon",
    available: false,
  },
  {
    id: "stoichiometryIcon",
    path: "/assets/icons/stoichiometry.png",
    label: "Stoichiometry icon",
    available: false,
  },
  {
    id: "periodicTableIcon",
    path: "/assets/icons/periodic-table.png",
    label: "Periodic table icon",
    available: false,
  },
  {
    id: "elementSpecimen",
    path: "/assets/element-specimen.png",
    label: "Element specimen frame",
    available: false,
  },
];

let checked = false;

/** Probe the asset manifest once at startup. Sets .available on each entry. */
export async function probeAssets(): Promise<void> {
  if (checked) return;
  checked = true;
  await Promise.allSettled(
    MANIFEST.map(async (entry) => {
      try {
        const res = await fetch(entry.path, { method: "HEAD" });
        entry.available = res.ok;
      } catch {
        entry.available = false;
      }
    }),
  );
}

export function getAsset(id: AssetId): AssetEntry | undefined {
  return MANIFEST.find((a) => a.id === id);
}

export function isAssetAvailable(id: AssetId): boolean {
  return getAsset(id)?.available ?? false;
}
