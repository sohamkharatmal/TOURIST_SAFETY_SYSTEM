import { describe, expect, it } from "vitest";
import { buildStaticRouteMapUrl, getRoutePreviewMessage } from "./JourneyRoutePreview";

describe("JourneyRoutePreview", () => {
  it("provides a clear prompt until the traveler enters a destination", () => {
    expect(getRoutePreviewMessage("idle")).toBe("Enter a destination to preview a feasible route.");
  });

  it("keeps travelers on conservative official guidance when live mapping is unavailable", () => {
    expect(getRoutePreviewMessage("unavailable")).toContain("follow official local route guidance");
    expect(getRoutePreviewMessage("ready")).toBeNull();
  });

  it("builds a same-origin static map request with route, destination, and restricted-zone overlays", () => {
    const url = buildStaticRouteMapUrl({ start: { latitude: 19.076, longitude: 72.8777 }, end: { latitude: 19.11, longitude: 72.9 }, routePolyline: "abc123", zones: [{ latitude: 19.09, longitude: 72.89, radiusMeters: 400 }] });
    expect(url).toContain("/api/maps/static?");
    expect(url).toContain("destinationLat=19.11");
    expect(url).toContain("route=abc123");
    expect(decodeURIComponent(url)).toContain('"radius":400');
  });

  it("clearly identifies an offline saved-route view while keeping the route guidance conservative", () => {
    expect(getRoutePreviewMessage("offline")).toContain("Offline route snapshot shown");
  });
});
