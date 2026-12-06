import { describe, expect, it } from "vitest";
import { resolveTouristMapDisplay } from "./mapFallback";

const live = { lat: 28.6139, lng: 77.209 };
const saved = { center: { lat: 28.6144, lng: 77.2102 } };

describe("resolveTouristMapDisplay", () => {
  it("keeps the interactive map for a live permitted location", () => {
    expect(resolveTouristMapDisplay({ mapAvailable: true, locationUnavailable: false, currentLocation: live, offlinePacket: saved })).toEqual({ useFallback: false, location: live, source: "live" });
  });

  it("uses the saved packet UI when geolocation permission is denied", () => {
    expect(resolveTouristMapDisplay({ mapAvailable: true, locationUnavailable: true, currentLocation: live, offlinePacket: saved })).toEqual({ useFallback: true, location: saved.center, source: "saved_packet" });
  });

  it("uses an explicit estimated-location fallback if neither map access nor saved packet is available", () => {
    expect(resolveTouristMapDisplay({ mapAvailable: false, locationUnavailable: false, currentLocation: live })).toEqual({ useFallback: true, location: live, source: "estimated" });
  });
});
