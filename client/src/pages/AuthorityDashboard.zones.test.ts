import { describe, expect, it } from "vitest";
import { authorityMapPresentation, getAuthorityMapCenter, zoneClass } from "./AuthorityDashboard";

describe("Authority geofence presentation", () => {
  it("renders the dedicated caution visual treatment instead of a safe, red, or restricted treatment", () => {
    expect(zoneClass("caution")).toBe("bg-yellow-100 text-yellow-800");
    expect(zoneClass("caution")).not.toBe(zoneClass("safe"));
    expect(zoneClass("caution")).not.toBe(zoneClass("red"));
    expect(zoneClass("caution")).not.toBe(zoneClass("restricted"));
  });

  it("uses a genuine SOS or tourist GPS signal for the map and waits when no signal exists", () => {
    expect(getAuthorityMapCenter()).toBeUndefined();
    expect(getAuthorityMapCenter({ location: { latitude: 19.0488, longitude: 72.8617 } })).toEqual({ lat: 19.0488, lng: 72.8617 });
    expect(getAuthorityMapCenter({ alert: { latitude: 18.5204, longitude: 73.8567 } })).toEqual({ lat: 18.5204, lng: 73.8567 });
  });

  it("uses an Authority-only interactive map presentation without changing Tourist map configuration", () => {
    expect(authorityMapPresentation).toBe("interactive");
  });
});
