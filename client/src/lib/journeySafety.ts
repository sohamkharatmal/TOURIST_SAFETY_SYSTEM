export type JourneySafetyZone = { id: number; name: string; type: "safe" | "caution" | "red" | "restricted" };

export type JourneySafetyInput = {
  zones: JourneySafetyZone[];
  safetyScore: number;
  threatLevel: string;
  weatherStatus: "clear" | "caution" | "high_risk" | "unavailable";
};

export function buildJourneySafetyPlan(input: JourneySafetyInput) {
  const avoidZones = input.zones.filter(zone => zone.type === "red" || zone.type === "restricted");
  const cautionZones = input.zones.filter(zone => zone.type === "caution");
  const safeZones = input.zones.filter(zone => zone.type === "safe");
  const weatherCaution = input.weatherStatus === "caution" || input.weatherStatus === "high_risk";
  const constrained = avoidZones.length > 0 || cautionZones.length > 0 || input.safetyScore < 60 || input.threatLevel === "high" || weatherCaution;
  const status = input.weatherStatus === "high_risk" || input.threatLevel === "high" || input.safetyScore < 40
    ? "review_required"
    : constrained ? "caution" : "preferred";

  const routeLabel = status === "preferred"
    ? "Preferred safety corridor"
    : status === "caution" ? `Caution-aware route${cautionZones.length ? ` • Proceed carefully: ${cautionZones.map(zone => zone.name).join(", ")}` : ""}` : "Route review required";
  const advisory = avoidZones.length
    ? `Avoid ${avoidZones.map(zone => zone.name).join(", ")}; remain on marked public routes and share your journey with a trusted contact.`
    : cautionZones.length
      ? `Proceed carefully near ${cautionZones.map(zone => zone.name).join(", ")}; keep to marked routes and follow Authority notices.`
      : weatherCaution
      ? "Choose established public routes, allow extra time, and reassess conditions before departure."
      : safeZones.length
        ? `Prioritise marked approaches near ${safeZones.map(zone => zone.name).join(", ")} and continue live location sharing.`
        : "Remain on marked public routes, keep live location sharing active, and refresh your safety assessment before departure.";

  return { status, routeLabel, advisory, avoidZones, cautionZones, safeZones };
}
