import { afterEach, describe, expect, it, vi } from "vitest";
import { watchBrowserLocation } from "./geolocation";

describe("watchBrowserLocation", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("streams a granted browser location and clears the watcher on cleanup", () => {
    const clearWatch = vi.fn();
    vi.stubGlobal("navigator", { geolocation: { watchPosition: (success: PositionCallback) => { success({ coords: { latitude: 28.6139, longitude: 77.209, accuracy: 8 } } as GeolocationPosition); return 34; }, clearWatch } });
    const onLocation = vi.fn();
    const stop = watchBrowserLocation(onLocation, vi.fn());
    expect(onLocation).toHaveBeenCalledWith({ latitude: 28.6139, longitude: 77.209, accuracyMeters: 8 });
    stop();
    expect(clearWatch).toHaveBeenCalledWith(34);
  });

  it("reports a permission denial so the portal can use its saved-area fallback", () => {
    vi.stubGlobal("navigator", { geolocation: { watchPosition: (_success: PositionCallback, failure: PositionErrorCallback) => { failure({ code: 1, PERMISSION_DENIED: 1, TIMEOUT: 3 } as GeolocationPositionError); return 9; }, clearWatch: vi.fn() } });
    const onFailure = vi.fn();
    watchBrowserLocation(vi.fn(), onFailure);
    expect(onFailure).toHaveBeenCalledWith("permission_denied");
  });

  it("reports unavailable geolocation on devices without the browser API", () => {
    vi.stubGlobal("navigator", {});
    const onFailure = vi.fn();
    watchBrowserLocation(vi.fn(), onFailure);
    expect(onFailure).toHaveBeenCalledWith("unsupported");
  });
});
