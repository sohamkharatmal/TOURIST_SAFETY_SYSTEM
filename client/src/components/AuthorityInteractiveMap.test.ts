import { authorityInteractiveMapOptions, authorityZoneMapStyle, buildAuthorityMapMarkers, buildAuthorityStaticMapUrl } from "./AuthorityInteractiveMap";
import { describe, expect, it } from "vitest";

describe("AuthorityInteractiveMap contracts", () => {
  it("keeps pan, wheel zoom, visual zoom controls, and fullscreen controls enabled for responders", () => {
    expect(authorityInteractiveMapOptions).toMatchObject({ gestureHandling: "greedy", scrollwheel: true, zoomControl: true, fullscreenControl: true });
  });

  it("renders one marker for every live tourist and keeps an unlisted SOS focus visible", () => {
    const markers = buildAuthorityMapMarkers([{ user: { id: 12, name: "Soham" }, location: { latitude: 19.076, longitude: 72.8777 } }], { lat: 18.5204, lng: 73.8567 }, "SOS location");
    expect(markers).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: "tourist-12", title: "Soham", priority: false }),
      expect.objectContaining({ id: "selected-signal", title: "SOS location", priority: true }),
    ]));
  });

  it("uses distinct visible circle treatments for traveler-published red, restricted, caution, and safe zones", () => {
    expect(authorityZoneMapStyle.red).not.toEqual(authorityZoneMapStyle.safe);
    expect(authorityZoneMapStyle.restricted).not.toEqual(authorityZoneMapStyle.caution);
  });

  it("builds a same-origin fallback image with red-zone and live-tourist overlays when the live canvas is unavailable", () => {
    const url = buildAuthorityStaticMapUrl({ lat: 19.076, lng: 72.8777 }, [{ id: 1, name: "Restricted road", type: "red", description: null, latitude: 19.08, longitude: 72.88, radiusMeters: 500 }], [{ id: "tourist-12", position: { lat: 19.076, lng: 72.8777 }, title: "Soham", priority: false }], 14);
    expect(url).toContain("/api/maps/static?");
    expect(decodeURIComponent(url)).toContain('"type":"red"');
    expect(decodeURIComponent(url)).toContain('"priority":false');
    expect(url).toContain("zoom=14");
  });
});
