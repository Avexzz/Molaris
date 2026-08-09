// Typed manifest for local raster/vector assets.
// All paths are relative to the public/ directory and work with both
// Vite dev server and Electron file:// loading.
// Assets are optional — every consumer must handle absence gracefully.

// One entry, because one file exists. The other ten ids named PNGs that were
// never drawn; their consumers now render lucide icons or CSS frames instead,
// which is why nothing here has to describe an icon or an empty state anymore.
export type AssetId = "transmutationApparatus";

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
  {
    id: "transmutationApparatus",
    path: "/assets/pixel/transmutation-apparatus-sprite.png",
    label: "Four-frame transmutation apparatus",
    available: true,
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
        // res.ok is not enough: Vite's SPA fallback answers a missing file with
        // 200 and index.html, so every absent asset used to probe as present.
        // The content-type is what actually distinguishes them — a real sprite
        // comes back image/png, a fallback comes back text/html.
        const type = res.headers.get("content-type") ?? "";
        entry.available = res.ok && type.startsWith("image/");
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
