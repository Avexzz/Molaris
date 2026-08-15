import { describe, expect, it, vi, afterEach } from "vitest";

// probeAssets caches its result in a module-level flag, so each case has to
// start from a fresh module instance.
async function freshModule() {
  vi.resetModules();
  return import("../visual-assets");
}

function stubFetch(response: { ok: boolean; contentType: string | null } | Error) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => {
      if (response instanceof Error) throw response;
      return {
        ok: response.ok,
        headers: { get: () => response.contentType },
      } as unknown as Response;
    }),
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("probeAssets", () => {
  it("marks an asset available when the response is an image", async () => {
    stubFetch({ ok: true, contentType: "image/png" });
    const { probeAssets, isAssetAvailable } = await freshModule();
    await probeAssets();
    expect(isAssetAvailable("transmutationApparatus")).toBe(true);
  });

  it("rejects the SPA fallback, which answers 200 with index.html", async () => {
    // This is the regression: res.ok alone was true here, so every missing
    // asset probed as present.
    stubFetch({ ok: true, contentType: "text/html" });
    const { probeAssets, isAssetAvailable } = await freshModule();
    await probeAssets();
    expect(isAssetAvailable("transmutationApparatus")).toBe(false);
  });

  it("rejects a 404 even if it claims to be an image", async () => {
    stubFetch({ ok: false, contentType: "image/png" });
    const { probeAssets, isAssetAvailable } = await freshModule();
    await probeAssets();
    expect(isAssetAvailable("transmutationApparatus")).toBe(false);
  });

  it("treats a missing content-type header as not an image", async () => {
    stubFetch({ ok: true, contentType: null });
    const { probeAssets, isAssetAvailable } = await freshModule();
    await probeAssets();
    expect(isAssetAvailable("transmutationApparatus")).toBe(false);
  });

  it("survives a network failure without throwing", async () => {
    stubFetch(new Error("offline"));
    const { probeAssets, isAssetAvailable } = await freshModule();
    await expect(probeAssets()).resolves.toBeUndefined();
    expect(isAssetAvailable("transmutationApparatus")).toBe(false);
  });

  it("probes only once", async () => {
    stubFetch({ ok: true, contentType: "image/png" });
    const { probeAssets } = await freshModule();
    await probeAssets();
    await probeAssets();
    expect(vi.mocked(globalThis.fetch)).toHaveBeenCalledTimes(1);
  });
});
