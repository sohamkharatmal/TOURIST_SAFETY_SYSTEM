import type { DirectionsResult } from "./_core/map";
import { describe, expect, it } from "vitest";
import { selectSafestRoute } from "./routeSafety";

describe("selectSafestRoute", () => {
  it("ranks an alternative that avoids a red zone ahead of a shorter unsafe alternative", () => {
    const routes = [
      { summary: "Unsafe shortcut", overview_polyline: { points: "??" }, legs: [{ distance: { text: "1 km", value: 1_000 }, duration: { text: "2 mins", value: 120 }, end_location: { lat: 0, lng: 0 } }] },
      { summary: "Safer main road", overview_polyline: { points: "_ibE_ibE" }, legs: [{ distance: { text: "2 km", value: 2_000 }, duration: { text: "5 mins", value: 300 }, end_location: { lat: 1, lng: 1 } }] },
    ] as unknown as DirectionsResult["routes"];
    const selected = selectSafestRoute(routes, [{ id: 7, type: "red", latitude: 0, longitude: 0, radiusMeters: 250 }]);
    expect(selected?.index).toBe(1);
    expect(selected?.route.summary).toBe("Safer main road");
  });
});
