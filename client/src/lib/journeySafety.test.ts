import { describe, expect, it } from "vitest";
import { buildJourneySafetyPlan } from "./journeySafety";

describe("buildJourneySafetyPlan", () => {
  it("treats red and restricted Authority zones as explicit route avoidance areas", () => {
    const plan = buildJourneySafetyPlan({
      zones: [{ id: 1, name: "Landslide perimeter", type: "red" }, { id: 2, name: "Riverside checkpoint", type: "restricted" }],
      safetyScore: 72,
      threatLevel: "moderate",
      weatherStatus: "clear",
    });
    expect(plan.status).toBe("caution");
    expect(plan.avoidZones.map(zone => zone.name)).toEqual(["Landslide perimeter", "Riverside checkpoint"]);
  });

  it("marks low-risk routes with a safe-zone signal as preferred", () => {
    const plan = buildJourneySafetyPlan({
      zones: [{ id: 3, name: "Visitor center", type: "safe" }],
      safetyScore: 86,
      threatLevel: "low",
      weatherStatus: "clear",
    });
    expect(plan.status).toBe("preferred");
    expect(plan.advisory).toContain("Visitor center");
  });

  it("treats caution zones as proceed-carefully guidance instead of hard route exclusions", () => {
    const plan = buildJourneySafetyPlan({
      zones: [{ id: 4, name: "Fog-prone ridge", type: "caution" }],
      safetyScore: 82,
      threatLevel: "low",
      weatherStatus: "clear",
    });
    expect(plan.status).toBe("caution");
    expect(plan.avoidZones).toEqual([]);
    expect(plan.cautionZones.map(zone => zone.name)).toEqual(["Fog-prone ridge"]);
    expect(plan.routeLabel).toContain("Proceed carefully: Fog-prone ridge");
    expect(plan.advisory).toContain("Proceed carefully");
  });
});
