import type { Express } from "express";
import { ENV } from "./env";

function coordinate(value: unknown, min: number, max: number) {
  const numberValue = Number(value);
  return Number.isFinite(numberValue) && numberValue >= min && numberValue <= max ? numberValue : null;
}

function parseZones(value: unknown) {
  if (typeof value !== "string" || value.length > 4_000) return [];
  try {
    const parsed = JSON.parse(value) as Array<{ lat?: unknown; lng?: unknown; radius?: unknown; type?: unknown }>;
    return parsed.slice(0, 5).flatMap(zone => {
      const lat = coordinate(zone.lat, -90, 90), lng = coordinate(zone.lng, -180, 180), radius = Number(zone.radius);
      const type: "safe" | "caution" | "red" | "restricted" = zone.type === "safe" || zone.type === "caution" || zone.type === "restricted" ? zone.type : "red";
      return lat === null || lng === null || !Number.isFinite(radius) || radius < 25 || radius > 30_000 ? [] : [{ lat, lng, radius, type }];
    });
  } catch { return []; }
}

function parseMarkers(value: unknown) {
  if (typeof value !== "string" || value.length > 4_000) return [];
  try {
    const parsed = JSON.parse(value) as Array<{ lat?: unknown; lng?: unknown; priority?: unknown }>;
    return parsed.slice(0, 15).flatMap(marker => {
      const lat = coordinate(marker.lat, -90, 90), lng = coordinate(marker.lng, -180, 180);
      return lat === null || lng === null ? [] : [{ lat, lng, priority: marker.priority === true }];
    });
  } catch { return []; }
}

function circlePath(lat: number, lng: number, radiusMeters: number) {
  const latitudeRadius = radiusMeters / 111_320;
  const longitudeRadius = radiusMeters / (111_320 * Math.max(Math.cos((lat * Math.PI) / 180), 0.15));
  return Array.from({ length: 9 }, (_, index) => {
    const angle = (index / 8) * Math.PI * 2;
    return `${(lat + Math.sin(angle) * latitudeRadius).toFixed(5)},${(lng + Math.cos(angle) * longitudeRadius).toFixed(5)}`;
  }).join("|");
}

export function registerMapImageProxy(app: Express) {
  app.get("/api/maps/static", async (req, res) => {
    const lat = coordinate(req.query.lat, -90, 90);
    const lng = coordinate(req.query.lng, -180, 180);
    const zoom = Math.min(18, Math.max(3, Number(req.query.zoom) || 14));
    const route = typeof req.query.route === "string" && req.query.route.length > 0 && req.query.route.length <= 4_000 ? req.query.route : null;
    const destinationLat = coordinate(req.query.destinationLat, -90, 90);
    const destinationLng = coordinate(req.query.destinationLng, -180, 180);
    const zones = parseZones(req.query.zones);
    const markers = parseMarkers(req.query.markers);

    if (lat === null || lng === null || !ENV.forgeApiUrl || !ENV.forgeApiKey || (route && (destinationLat === null || destinationLng === null))) {
      res.status(400).json({ error: "A valid coordinate is required for the map image." });
      return;
    }

    const upstream = new URL(`${ENV.forgeApiUrl.replace(/\/+$/, "")}/v1/maps/proxy/maps/api/staticmap`);
    upstream.searchParams.set("key", ENV.forgeApiKey);
    if (!route) { upstream.searchParams.set("center", `${lat},${lng}`); upstream.searchParams.set("zoom", String(zoom)); }
    upstream.searchParams.set("size", "640x420");
    upstream.searchParams.set("scale", "2");
    upstream.searchParams.set("maptype", "roadmap");
    if (markers.length) {
      markers.forEach(marker => upstream.searchParams.append("markers", `color:${marker.priority ? "0xe33e4b" : "0x0f9f8c"}|label:${marker.priority ? "!" : "T"}|${marker.lat},${marker.lng}`));
    } else {
      upstream.searchParams.set("markers", `color:0x0f9f8c|label:S|${lat},${lng}`);
    }
    if (route && destinationLat !== null && destinationLng !== null) {
      upstream.searchParams.append("markers", `color:0x174f73|label:D|${destinationLat},${destinationLng}`);
      upstream.searchParams.append("path", `weight:6|color:0x0f9f8c|enc:${route}`);
    }
    const zoneColors = { safe: "0x138062", caution: "0xc89012", red: "0xd53843", restricted: "0xc3790e" };
    zones.forEach(zone => {
      const color = zoneColors[zone.type];
      upstream.searchParams.append("path", `weight:2|color:${color}|fillcolor:${color}50|${circlePath(zone.lat, zone.lng, zone.radius)}`);
    });

    try {
      const response = await fetch(upstream, { headers: { Accept: "image/*" } });
      if (!response.ok) {
        throw new Error(`Static Maps upstream returned ${response.status}`);
      }
      const image = Buffer.from(await response.arrayBuffer());
      res.setHeader("Content-Type", response.headers.get("content-type") || "image/png");
      res.setHeader("Cache-Control", route ? "private, max-age=86400" : "private, max-age=60");
      res.send(image);
    } catch (error) {
      console.warn("[Maps] Static image relay unavailable", error);
      res.status(502).json({ error: "Static Maps image is temporarily unavailable." });
    }
  });
}
