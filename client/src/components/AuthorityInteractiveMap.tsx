import { MapView } from "@/components/Map";
import { loadGoogleMaps } from "@/lib/mapsLoader";
import { LocateFixed, Maximize2, MapPinned, Minus, Plus, Radio, RotateCcw } from "lucide-react";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";

type Zone = {
  id: number;
  name: string;
  type: "safe" | "caution" | "red" | "restricted";
  description: string | null;
  latitude: number;
  longitude: number;
  radiusMeters: number;
};

export type AuthorityTouristSignal = {
  user: { id: number; name?: string | null };
  location: { latitude: number; longitude: number; capturedAt?: Date | string | null };
};

type Coordinate = { lat: number; lng: number };

export const authorityInteractiveMapOptions = {
  gestureHandling: "greedy",
  scrollwheel: true,
  zoomControl: true,
  fullscreenControl: true,
  mapTypeControl: true,
} as const;

export const authorityZoneMapStyle: Record<Zone["type"], { fillColor: string; strokeColor: string }> = {
  safe: { fillColor: "#367A6F", strokeColor: "#285E55" },
  caution: { fillColor: "#C9A24A", strokeColor: "#8A6B1F" },
  red: { fillColor: "#C87863", strokeColor: "#8D4C3D" },
  restricted: { fillColor: "#C9A24A", strokeColor: "#7D6119" },
};

export type AuthorityMapMarker = { id: string; position: Coordinate; title: string; priority: boolean };

export function buildAuthorityMapMarkers(tourists: AuthorityTouristSignal[], focus?: Coordinate, focusLabel = "Selected live signal"): AuthorityMapMarker[] {
  const markers = tourists.map(({ user, location }) => ({
    id: `tourist-${user.id}`,
    position: { lat: location.latitude, lng: location.longitude },
    title: user.name || "Live tourist signal",
    priority: false,
  }));
  const focusAlreadyPresent = focus && markers.some(marker => marker.position.lat === focus.lat && marker.position.lng === focus.lng);
  if (focus && !focusAlreadyPresent) markers.unshift({ id: "selected-signal", position: focus, title: focusLabel, priority: true });
  return markers;
}

export function buildAuthorityStaticMapUrl(center: Coordinate, zones: Zone[], markers: AuthorityMapMarker[], zoom: number) {
  const search = new URLSearchParams({
    lat: center.lat.toFixed(6),
    lng: center.lng.toFixed(6),
    zoom: String(zoom),
    zones: JSON.stringify(zones.map(zone => ({ lat: zone.latitude, lng: zone.longitude, radius: zone.radiusMeters, type: zone.type }))),
    markers: JSON.stringify(markers.map(marker => ({ lat: marker.position.lat, lng: marker.position.lng, priority: marker.priority }))),
  });
  return `/api/maps/static?${search.toString()}`;
}

function AuthorityImageMapFallback({ center, zones, markers, onRetry, className }: { center: Coordinate; zones: Zone[]; markers: AuthorityMapMarker[]; onRetry: () => void; className?: string }) {
  const [viewport, setViewport] = useState(center);
  const [zoom, setZoom] = useState(13);
  const [imageUnavailable, setImageUnavailable] = useState(false);
  useEffect(() => { setViewport(center); }, [center.lat, center.lng]);
  const changeZoom = useCallback((delta: number) => setZoom(value => Math.min(18, Math.max(4, value + delta))), []);
  const move = useCallback((latitude: number, longitude: number) => {
    const span = 0.11 / Math.pow(2, Math.max(0, zoom - 10));
    setViewport(value => ({ lat: Math.max(-85, Math.min(85, value.lat + latitude * span)), lng: Math.max(-179.9, Math.min(179.9, value.lng + longitude * span)) }));
  }, [zoom]);
  const mapUrl = buildAuthorityStaticMapUrl(viewport, zones, markers, zoom);
  return <div className={`relative overflow-hidden bg-[#eaf6f3] ${className || ""}`} role="region" aria-label="Interactive Authority safety map fallback">
    {imageUnavailable ? <div className="grid h-full place-items-center p-6 text-center"><div className="max-w-sm rounded-2xl border border-white/90 bg-white/95 p-5 shadow-[0_12px_30px_rgba(20,81,77,.13)]"><MapPinned className="mx-auto text-teal-600" /><p className="mt-3 font-semibold text-slate-800">Map image is temporarily unavailable</p><button type="button" onClick={() => setImageUnavailable(false)} className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#0b2d36] px-4 py-2 text-sm font-bold text-white hover:bg-[#10414d]"><RotateCcw size={16} /> Reload map</button></div></div> : <img src={mapUrl} alt="Authority safety map showing live tourist markers and user-defined safety zones" onError={() => setImageUnavailable(true)} className="h-full w-full object-cover" />}
    <div className="pointer-events-none absolute left-4 top-4 max-w-[calc(100%-2rem)] rounded-2xl border border-white/80 bg-white/95 px-3 py-2 shadow-sm backdrop-blur"><p className="text-[9px] font-bold uppercase tracking-[.16em] text-teal-700">Authority map · resilient view</p><p className="mt-0.5 flex items-center gap-1.5 text-xs font-semibold text-[#153c45]"><Radio size={14} className="text-teal-600" /> {markers.length} live signal{markers.length === 1 ? "" : "s"} · {zones.length} active zone{zones.length === 1 ? "" : "s"}</p><p className="mt-1 text-[10px] text-slate-500">Pan or zoom same-origin safety-map views while the live canvas reconnects.</p></div>
    <div className="absolute bottom-4 left-4 flex gap-2"><button type="button" onClick={() => changeZoom(1)} aria-label="Zoom in" className="grid h-11 w-11 place-items-center rounded-xl border border-white/80 bg-white/95 text-[#153c45] shadow-sm hover:bg-teal-50"><Plus size={17} /></button><button type="button" onClick={() => changeZoom(-1)} aria-label="Zoom out" className="grid h-11 w-11 place-items-center rounded-xl border border-white/80 bg-white/95 text-[#153c45] shadow-sm hover:bg-teal-50"><Minus size={17} /></button></div>
    <div className="absolute bottom-4 right-4 flex gap-2"><button type="button" onClick={() => setViewport(center)} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/80 bg-white/95 px-3 text-xs font-bold text-[#153c45] shadow-sm hover:bg-teal-50"><LocateFixed size={15} /> Focus</button><button type="button" onClick={onRetry} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#0b2d36] px-3 text-xs font-bold text-white shadow-sm hover:bg-[#10414d]"><RotateCcw size={15} /> Live map</button></div>
    <div className="absolute left-1/2 top-1/2 grid -translate-x-1/2 -translate-y-1/2 grid-cols-3 gap-1"><span /><button type="button" onClick={() => move(1, 0)} aria-label="Pan north" className="grid h-9 w-9 place-items-center rounded-lg bg-white/95 text-xs font-bold shadow-sm hover:bg-teal-50">↑</button><span /><button type="button" onClick={() => move(0, -1)} aria-label="Pan west" className="grid h-9 w-9 place-items-center rounded-lg bg-white/95 text-xs font-bold shadow-sm hover:bg-teal-50">←</button><span /><button type="button" onClick={() => move(0, 1)} aria-label="Pan east" className="grid h-9 w-9 place-items-center rounded-lg bg-white/95 text-xs font-bold shadow-sm hover:bg-teal-50">→</button><span /><button type="button" onClick={() => move(-1, 0)} aria-label="Pan south" className="grid h-9 w-9 place-items-center rounded-lg bg-white/95 text-xs font-bold shadow-sm hover:bg-teal-50">↓</button><span /></div>
  </div>;
}

export function AuthorityInteractiveMap({
  center,
  tourists,
  zones,
  label = "Selected live signal",
  className,
}: {
  center?: Coordinate;
  tourists: AuthorityTouristSignal[];
  zones: Zone[];
  label?: string;
  className?: string;
}) {
  const mapRef = useRef<google.maps.Map | null>(null);
  const markersRef = useRef(new Map<string, google.maps.Marker>());
  const circlesRef = useRef<google.maps.Circle[]>([]);
  const initialBoundsApplied = useRef(false);
  const [ready, setReady] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
  const mapCenter = center ?? (tourists[0] ? { lat: tourists[0].location.latitude, lng: tourists[0].location.longitude } : zones[0] ? { lat: zones[0].latitude, lng: zones[0].longitude } : undefined);
  const markers = useMemo(() => buildAuthorityMapMarkers(tourists, center, label), [tourists, center?.lat, center?.lng, label]);

  const fitToActiveSafetyArea = useCallback(() => {
    const map = mapRef.current;
    if (!map || !window.google?.maps) return;
    const points = [...markers.map(marker => marker.position), ...zones.map(zone => ({ lat: zone.latitude, lng: zone.longitude }))];
    if (!points.length) return;
    if (points.length === 1) {
      map.setZoom(15);
      map.panTo(points[0]);
      return;
    }
    const bounds = new google.maps.LatLngBounds();
    points.forEach(point => bounds.extend(point));
    map.fitBounds(bounds, 54);
  }, [markers, zones]);

  useEffect(() => {
    if (!ready || initialBoundsApplied.current) return;
    initialBoundsApplied.current = true;
    fitToActiveSafetyArea();
  }, [fitToActiveSafetyArea, ready]);

  useEffect(() => {
    let disposed = false;
    const map = mapRef.current;
    if (!ready || !map) return;
    void loadGoogleMaps().then(() => {
      if (disposed) return;
      const activeIds = new Set(markers.map(marker => marker.id));
      markersRef.current.forEach((marker, id) => {
        if (!activeIds.has(id)) {
          marker.setMap(null);
          markersRef.current.delete(id);
        }
      });
      markers.forEach(markerInput => {
        const color = markerInput.priority ? "#e33e4b" : "#0f9c8a";
        const existing = markersRef.current.get(markerInput.id);
        if (existing) {
          existing.setMap(map);
          existing.setPosition(markerInput.position);
          existing.setTitle(markerInput.title);
          return;
        }
        markersRef.current.set(markerInput.id, new google.maps.Marker({
          map,
          position: markerInput.position,
          title: markerInput.title,
          icon: {
            path: google.maps.SymbolPath.CIRCLE,
            scale: markerInput.priority ? 10 : 8,
            fillColor: color,
            fillOpacity: 1,
            strokeColor: "#ffffff",
            strokeWeight: 3,
          },
        }));
      });
    }).catch(() => undefined);
    return () => { disposed = true; };
  }, [markers, ready]);

  useEffect(() => {
    let disposed = false;
    const map = mapRef.current;
    if (!ready || !map) return;
    void loadGoogleMaps().then(({ Circle }) => {
      if (disposed) return;
      circlesRef.current.forEach(circle => circle.setMap(null));
      circlesRef.current = zones.map(zone => {
        const style = authorityZoneMapStyle[zone.type];
        return new Circle({
          map,
          center: { lat: zone.latitude, lng: zone.longitude },
          radius: zone.radiusMeters,
          fillColor: style.fillColor,
          strokeColor: style.strokeColor,
          fillOpacity: 0.18,
          strokeOpacity: 0.82,
          strokeWeight: 2,
          clickable: false,
        });
      });
    }).catch(() => undefined);
    return () => {
      disposed = true;
      circlesRef.current.forEach(circle => circle.setMap(null));
    };
  }, [ready, zones]);

  useEffect(() => () => {
    markersRef.current.forEach(marker => marker.setMap(null));
    circlesRef.current.forEach(circle => circle.setMap(null));
  }, []);

  const resetToFocus = useCallback(() => {
    if (!mapRef.current || !mapCenter) return;
    mapRef.current.setZoom(15);
    mapRef.current.panTo(mapCenter);
  }, [mapCenter?.lat, mapCenter?.lng]);

  const retry = useCallback(() => {
    mapRef.current = null;
    initialBoundsApplied.current = false;
    setReady(false);
    setUnavailable(false);
    setRetryKey(value => value + 1);
  }, []);

  if (!mapCenter) {
    return <div className={`relative grid h-full place-items-center overflow-hidden bg-[#eaf6f3] p-6 text-center ${className || ""}`} role="status" aria-live="polite" style={{ backgroundImage: "linear-gradient(rgba(12, 103, 96, .10) 1px, transparent 1px), linear-gradient(90deg, rgba(12, 103, 96, .10) 1px, transparent 1px)", backgroundSize: "26px 26px" }}><div className="max-w-sm rounded-2xl border border-white/90 bg-white/95 p-5 shadow-[0_12px_30px_rgba(20,81,77,.13)]"><MapPinned className="mx-auto text-teal-600" /><p className="mt-3 font-semibold text-slate-800">Waiting for live safety signals</p><p className="mt-1 text-sm leading-relaxed text-slate-500">Tourist GPS markers and published zones will appear here as soon as they are available.</p></div></div>;
  }

  if (unavailable) return <AuthorityImageMapFallback center={mapCenter} zones={zones} markers={markers} onRetry={retry} className={className} />;

  return <div className={`relative overflow-hidden bg-[#eaf6f3] ${className || ""}`} role="region" aria-label="Interactive Authority safety map">
    <MapView key={retryKey} className="h-full w-full" initialCenter={mapCenter} initialZoom={13} onMapError={() => setUnavailable(true)} onMapReady={map => { map.setOptions(authorityInteractiveMapOptions); mapRef.current = map; setReady(true); }} />
    <div className="pointer-events-none absolute left-4 top-4 max-w-[calc(100%-2rem)] rounded-2xl border border-white/80 bg-white/95 px-3 py-2 shadow-sm backdrop-blur"><p className="text-[9px] font-bold uppercase tracking-[.16em] text-teal-700">Interactive Authority map</p><p className="mt-0.5 flex items-center gap-1.5 text-xs font-semibold text-[#153c45]"><Radio size={14} className="text-teal-600" /> {markers.length} live signal{markers.length === 1 ? "" : "s"} · {zones.length} active zone{zones.length === 1 ? "" : "s"}</p><p className="mt-1 text-[10px] text-slate-500">Drag to pan, use the wheel or controls to zoom.</p></div>
    <div className="pointer-events-none absolute bottom-4 left-4 flex flex-wrap gap-1.5"><span className="rounded-full bg-rose-100 px-2 py-1 text-[10px] font-bold text-rose-700">Red / restricted</span><span className="rounded-full bg-amber-100 px-2 py-1 text-[10px] font-bold text-amber-800">Caution</span><span className="rounded-full bg-emerald-100 px-2 py-1 text-[10px] font-bold text-emerald-700">Safe</span></div>
    <div className="absolute bottom-4 right-4 flex gap-2"><button type="button" onClick={fitToActiveSafetyArea} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/80 bg-white/95 px-3 text-xs font-bold text-[#153c45] shadow-sm hover:bg-teal-50"><Maximize2 size={15} /> Show all</button><button type="button" onClick={resetToFocus} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/80 bg-white/95 px-3 text-xs font-bold text-[#153c45] shadow-sm hover:bg-teal-50"><LocateFixed size={15} /> Focus</button></div>
  </div>;
}
