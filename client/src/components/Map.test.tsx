/** @vitest-environment jsdom */
import { afterEach, describe, expect, it, vi } from "vitest";
import { loadGoogleMaps, loadMapScript } from "@/lib/mapsLoader";

afterEach(() => {
  document.getElementById("safevoyage-google-maps-api")?.remove();
  delete (window as Window & { google?: unknown }).google;
});

describe("shared Google Maps loader", () => {
  it("shares one script request across simultaneous map consumers", async () => {
    const first = loadMapScript();
    const second = loadMapScript();
    const script = document.getElementById("safevoyage-google-maps-api") as HTMLScriptElement;
    expect(script).toBeTruthy();
    expect(document.querySelectorAll("#safevoyage-google-maps-api")).toHaveLength(1);
    expect(script.src).toContain("callback=__safevoyageGoogleMapsReady");
    (window as Window & { google?: unknown }).google = { maps: { Map: class FakeMap {}, Circle: class FakeCircle {} } } as unknown as typeof google;
    (window as Window & { __safevoyageGoogleMapsReady?: () => void }).__safevoyageGoogleMapsReady?.();
    await expect(first).resolves.toBeUndefined();
    await expect(second).resolves.toBeUndefined();
  });

  it("waits for an existing script to expose the Maps API instead of treating its load event as a ready map", async () => {
    document.getElementById("safevoyage-google-maps-api")?.remove();
    const existing = document.createElement("script");
    existing.id = "safevoyage-google-maps-api";
    document.head.appendChild(existing);
    const pending = loadMapScript();
    let settled = false;
    void pending.then(() => { settled = true; });
    existing.dispatchEvent(new Event("load"));
    await Promise.resolve();
    expect(settled).toBe(false);
    (window as Window & { google?: unknown }).google = { maps: { Map: class FakeMap {}, Circle: class FakeCircle {} } } as unknown as typeof google;
    (window as Window & { __safevoyageGoogleMapsReady?: () => void }).__safevoyageGoogleMapsReady?.();
    await expect(pending).resolves.toBeUndefined();
  });

  it("removes a stale existing script after an error so an explicit map retry can create a fresh request", async () => {
    const existing = document.createElement("script");
    existing.id = "safevoyage-google-maps-api";
    document.head.appendChild(existing);

    const pending = loadMapScript();
    existing.dispatchEvent(new Event("error"));

    await expect(pending).rejects.toThrow("Google Maps could not be loaded");
    expect(document.getElementById("safevoyage-google-maps-api")).toBeNull();
  });

  it("uses the core Maps constructors exposed by the proxy script so a live location marker needs no map ID", async () => {
    class FakeMap {}
    class FakeCircle {}
    (window as Window & { google?: unknown }).google = { maps: { Map: FakeMap, Circle: FakeCircle } } as unknown as typeof google;

    const libraries = await loadGoogleMaps();

    expect(libraries.Map).toBe(FakeMap);
    expect(libraries.Circle).toBe(FakeCircle);
  });
});
