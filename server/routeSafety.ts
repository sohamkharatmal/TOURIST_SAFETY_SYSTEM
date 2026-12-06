import type { DirectionsResult } from "./_core/map";

export type RouteZone = { id: number; type: "safe" | "caution" | "red" | "restricted"; latitude: number; longitude: number; radiusMeters: number };
type Point = { lat: number; lng: number };

function decodePolyline(encoded: string) {
  const points: Point[] = [];
  let index = 0; let lat = 0; let lng = 0;
  while (index < encoded.length) {
    let shift = 0; let result = 0; let byte: number;
    do { byte = encoded.charCodeAt(index++) - 63; result |= (byte & 0x1f) << shift; shift += 5; } while (byte >= 0x20 && index < encoded.length);
    lat += result & 1 ? ~(result >> 1) : result >> 1;
    shift = 0; result = 0;
    do { byte = encoded.charCodeAt(index++) - 63; result |= (byte & 0x1f) << shift; shift += 5; } while (byte >= 0x20 && index < encoded.length);
    lng += result & 1 ? ~(result >> 1) : result >> 1;
    points.push({ lat: lat / 1e5, lng: lng / 1e5 });
  }
  return points;
}

function distanceMeters(a: Point, b: Point) {
  const radians = (value: number) => (value * Math.PI) / 180;
  const dLat = radians(b.lat - a.lat), dLng = radians(b.lng - a.lng), latA = radians(a.lat), latB = radians(b.lat);
  const part = Math.sin(dLat / 2) ** 2 + Math.cos(latA) * Math.cos(latB) * Math.sin(dLng / 2) ** 2;
  return 6_371_000 * 2 * Math.atan2(Math.sqrt(part), Math.sqrt(1 - part));
}

export function selectSafestRoute(routes: DirectionsResult["routes"], zones: RouteZone[]) {
  return routes.map((route, index) => {
    const points = decodePolyline(route.overview_polyline?.points || "");
    const exposure = zones.reduce((total, zone) => {
      const hit = points.some(point => distanceMeters(point, { lat: zone.latitude, lng: zone.longitude }) <= zone.radiusMeters + 90);
      if (!hit) return total;
      return total + (zone.type === "restricted" ? 10_000 : zone.type === "red" ? 6_000 : zone.type === "caution" ? 1_000 : 0);
    }, 0);
    const leg = route.legs?.[0];
    return { index, route, exposure, distance: leg?.distance?.value ?? Number.MAX_SAFE_INTEGER, duration: leg?.duration?.value ?? Number.MAX_SAFE_INTEGER };
  }).sort((a, b) => a.exposure - b.exposure || a.duration - b.duration || a.distance - b.distance)[0] || null;
}
