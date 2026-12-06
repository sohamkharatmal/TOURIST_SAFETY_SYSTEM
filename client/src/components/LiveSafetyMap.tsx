import { MapView } from "@/components/Map";
import { loadGoogleMaps } from "@/lib/mapsLoader";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { LocateFixed, MapPin, RotateCcw } from "lucide-react";

type Zone = { id: number; name: string; type: "safe" | "caution" | "red" | "restricted"; description: string | null; latitude: number; longitude: number; radiusMeters: number };
type Position = { lat: number; lng: number; accuracyMeters?: number };
type GpsStatus = "locating" | "live" | "permission_denied" | "unavailable" | "timeout" | "unsupported";

function getStaticMapUrl(center: { lat: number; lng: number }) {
  const params = new URLSearchParams({ lat: String(center.lat), lng: String(center.lng), zoom: "14" });
  return `/api/maps/static?${params.toString()}`;
}

const statusCopy: Record<GpsStatus, { title: string; detail: string }> = {
  locating: { title: "Waiting for device location", detail: "Allow location access to load your live safety map." },
  live: { title: "Live location active", detail: "Your position is shared only through the protected safety workflow." },
  permission_denied: { title: "Location permission is off", detail: "Enable location access in your browser settings, then try again." },
  unavailable: { title: "Location temporarily unavailable", detail: "Move to an area with a clearer GPS signal and try again." },
  timeout: { title: "Location request timed out", detail: "Try locating again when the device has a stronger signal." },
  unsupported: { title: "Location is unavailable in this browser", detail: "Use a supported browser to share a live safety location." },
};

export function LiveSafetyMap({
  center,
  zones,
  className,
  label = "Your live location",
  tracking = false,
  accuracyMeters,
  gpsStatus = tracking ? "live" : "locating",
  onRequestLocation,
  onMapError,
  presentation = "interactive",
}: {
  center?: Position;
  zones: Zone[];
  className?: string;
  label?: string;
  tracking?: boolean;
  accuracyMeters?: number;
  gpsStatus?: GpsStatus;
  onRequestLocation?: () => void;
  onMapError?: () => void;
  presentation?: "interactive" | "static";
}) {
  const mapRef = useRef<google.maps.Map | null>(null);
  const markerRef = useRef<google.maps.Marker | null>(null);
  const circlesRef = useRef<google.maps.Circle[]>([]);
  const [ready, setReady] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [staticMapFailed, setStaticMapFailed] = useState(false);
  const [mapRetryKey, setMapRetryKey] = useState(0);
  const [address, setAddress] = useState<string | null>(null);
  const publishedZoneCenter = zones[0] ? { lat: zones[0].latitude, lng: zones[0].longitude } : undefined;
  const mapCenter = center ?? publishedZoneCenter;
  const hasLiveGps = Boolean(center && tracking);

  useEffect(() => {
    let disposed = false;
    const map = mapRef.current;
    if (!ready || !map || !center || !tracking) return;
    void loadGoogleMaps().then(() => {
      if (disposed) return;
      map.panTo(center);
      if (!markerRef.current) {
        markerRef.current = new google.maps.Marker({
          map,
          position: center,
          title: label,
          icon: {
            path: google.maps.SymbolPath.CIRCLE,
            scale: 9,
            fillColor: "#0f9c8a",
            fillOpacity: 1,
            strokeColor: "#ffffff",
            strokeWeight: 3,
          },
        });
      } else {
        markerRef.current.setMap(map);
        markerRef.current.setPosition(center);
      }
    });
    return () => { disposed = true; };
  }, [center?.lat, center?.lng, label, ready, tracking]);

  useEffect(() => {
    if (tracking) return;
    if (markerRef.current) markerRef.current.setMap(null);
    markerRef.current = null;
  }, [tracking]);

  useEffect(() => {
    let disposed = false;
    const map = mapRef.current;
    if (!ready || !map) return;
    void loadGoogleMaps().then(({ Circle }) => {
      if (disposed) return;
      circlesRef.current.forEach(circle => circle.setMap(null));
      const style = { safe: { fillColor: "#24a883", strokeColor: "#138062" }, caution: { fillColor: "#f4bf4f", strokeColor: "#c89012" }, red: { fillColor: "#f1595f", strokeColor: "#d53843" }, restricted: { fillColor: "#e69b26", strokeColor: "#c3790e" } };
      circlesRef.current = zones.map(zone => new Circle({ map, center: { lat: zone.latitude, lng: zone.longitude }, radius: zone.radiusMeters, fillColor: style[zone.type].fillColor, strokeColor: style[zone.type].strokeColor, fillOpacity: .13, strokeOpacity: .65, strokeWeight: 1.5, clickable: false }));
    });
    return () => { disposed = true; circlesRef.current.forEach(circle => circle.setMap(null)); };
  }, [ready, zones]);

  useEffect(() => {
    let disposed = false;
    if (!ready || !center || !tracking) { setAddress(null); return; }
    void loadGoogleMaps().then(async () => {
      const response = await new google.maps.Geocoder().geocode({ location: center });
      if (!disposed) setAddress(response.results[0]?.formatted_address || "Address unavailable");
    }).catch(() => { if (!disposed) setAddress("Address lookup unavailable"); });
    return () => { disposed = true; };
  }, [center?.lat, center?.lng, ready, tracking]);

  const resetView = useCallback(() => {
    if (!mapRef.current || !mapCenter) return;
    mapRef.current.setZoom(hasLiveGps ? 16 : 13);
    mapRef.current.panTo(mapCenter);
  }, [hasLiveGps, mapCenter?.lat, mapCenter?.lng]);

  const retryInteractiveMap = useCallback(() => {
    mapRef.current = null;
    setReady(false);
    setUnavailable(false);
    setMapRetryKey(value => value + 1);
    onRequestLocation?.();
  }, [onRequestLocation]);

  const status = statusCopy[gpsStatus];
  if (!mapCenter) {
    return <div className={`relative flex h-full items-center justify-center overflow-hidden bg-[#eaf6f3] p-6 text-center ${className || ""}`} role="status" aria-live="polite" style={{ backgroundImage: "linear-gradient(rgba(12, 103, 96, .10) 1px, transparent 1px), linear-gradient(90deg, rgba(12, 103, 96, .10) 1px, transparent 1px)", backgroundSize: "26px 26px" }}>
      <div className="absolute h-48 w-48 rounded-full border border-teal-300/60 bg-teal-200/20" />
      <div className="relative max-w-sm rounded-2xl border border-white/90 bg-white/95 p-5 shadow-[0_12px_30px_rgba(20,81,77,.13)]"><div className="mx-auto grid h-11 w-11 place-items-center rounded-full bg-teal-600 text-white shadow-[0_0_0_8px_rgba(20,184,166,.16)]"><MapPin size={20} /></div><p className="mt-4 font-semibold text-slate-800">{status.title}</p><p className="mt-1 text-sm leading-relaxed text-slate-500">{status.detail}</p>{onRequestLocation ? <button type="button" onClick={onRequestLocation} className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#0b2d36] px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-[#10414d]"><LocateFixed size={16} /> Use my current location</button> : null}</div>
    </div>;
  }

  if (presentation === "static") {
    return <div className={`relative overflow-hidden bg-[#eaf6f3] ${className || ""}`} role="region" aria-label="Static GPS safety map">
      {!staticMapFailed ? <img src={getStaticMapUrl(mapCenter)} alt={`Static safety map centered at ${mapCenter.lat.toFixed(4)}, ${mapCenter.lng.toFixed(4)}`} className="h-full w-full object-cover" onError={() => setStaticMapFailed(true)} /> : <div className="relative flex h-full items-center justify-center overflow-hidden bg-[#eaf6f3] p-6 text-center" style={{ backgroundImage: "linear-gradient(rgba(12, 103, 96, .10) 1px, transparent 1px), linear-gradient(90deg, rgba(12, 103, 96, .10) 1px, transparent 1px)", backgroundSize: "26px 26px" }}><div className="absolute h-48 w-48 rounded-full border border-teal-300/60 bg-teal-200/20" /><div className="relative max-w-sm rounded-2xl border border-white/90 bg-white/95 p-5 shadow-[0_12px_30px_rgba(20,81,77,.13)]"><div className="mx-auto grid h-11 w-11 place-items-center rounded-full bg-teal-600 text-white shadow-[0_0_0_8px_rgba(20,184,166,.16)]"><MapPin size={20} /></div><p className="mt-4 font-semibold text-slate-800">Static GPS map is unavailable</p><p className="mt-1 text-sm leading-relaxed text-slate-500">Your GPS safety sharing and zone alerts remain active.</p><a href={`https://maps.google.com/?q=${mapCenter.lat},${mapCenter.lng}`} target="_blank" rel="noreferrer" className="mt-4 inline-flex rounded-xl bg-[#0b2d36] px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-[#10414d]">Open current location</a></div></div>}
      <div className="pointer-events-none absolute left-4 top-4 max-w-[calc(100%-2rem)] rounded-2xl border border-white/70 bg-white/95 px-3 py-2 shadow-sm backdrop-blur"><p className="text-[9px] font-bold uppercase tracking-[.16em] text-teal-700">Static GPS safety map</p><p className="mt-0.5 text-xs font-semibold text-[#153c45]">{hasLiveGps ? "Live coordinate snapshot" : "Authority-published safety zone snapshot"}</p><p className="mt-1 font-mono text-[10px] text-slate-500">{mapCenter.lat.toFixed(5)}, {mapCenter.lng.toFixed(5)}{hasLiveGps && accuracyMeters ? ` · ±${Math.round(accuracyMeters)}m` : ""}</p></div>
      <div className="pointer-events-none absolute bottom-4 left-1/2 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 rounded-xl border border-white/80 bg-white/95 px-3 py-2 text-center shadow-lg backdrop-blur"><p className="text-xs font-semibold text-slate-700">Static GPS map — live monitoring remains active</p><p className="mt-0.5 text-[11px] text-slate-500">Refreshes whenever a verified device location is received.</p></div>
    </div>;
  }

  if (unavailable) {
    return <div className={`relative flex h-full items-center justify-center overflow-hidden bg-[#eaf6f3] p-6 text-center ${className || ""}`} role="status" aria-live="polite" style={{ backgroundImage: "linear-gradient(rgba(12, 103, 96, .10) 1px, transparent 1px), linear-gradient(90deg, rgba(12, 103, 96, .10) 1px, transparent 1px)", backgroundSize: "26px 26px" }}>
      <div className="absolute h-48 w-48 rounded-full border border-teal-300/60 bg-teal-200/20" />
      <div className="relative max-w-sm rounded-2xl border border-white/90 bg-white/95 p-5 shadow-[0_12px_30px_rgba(20,81,77,.13)]"><div className="mx-auto grid h-11 w-11 place-items-center rounded-full bg-teal-600 text-white shadow-[0_0_0_8px_rgba(20,184,166,.16)]"><MapPin size={20} /></div><p className="mt-4 font-semibold text-slate-800">Interactive map is temporarily unavailable</p><p className="mt-1 text-sm leading-relaxed text-slate-500">Your GPS safety sharing and zone alerts remain active. Retry the interactive map when your connection is ready.</p><button type="button" onClick={retryInteractiveMap} className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#0b2d36] px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-[#10414d]"><RotateCcw size={16} /> Retry interactive map</button></div>
    </div>;
  }

  return <div className={`relative ${className || ""}`}><MapView key={mapRetryKey} className="sv-live-map h-full w-full" initialCenter={mapCenter} initialZoom={hasLiveGps ? 16 : 13} onMapError={() => { setUnavailable(true); onMapError?.(); }} onMapReady={map => { mapRef.current = map; setReady(true); }} />
    <div className="pointer-events-none absolute left-4 top-4 max-w-[calc(100%-2rem)] rounded-2xl border border-white/70 bg-white/95 px-3 py-2 shadow-sm backdrop-blur"><p className="text-[9px] font-bold uppercase tracking-[.16em] text-teal-700">{hasLiveGps ? "Live GPS location" : "Authority-published safety zones"}</p><p className="mt-0.5 truncate text-xs font-semibold text-[#153c45]">{hasLiveGps ? address || "Resolving your approximate address…" : "Interactive zone map available while GPS reconnects"}</p>{hasLiveGps && center ? <><p className="mt-1 font-mono text-[10px] text-slate-500">{center.lat.toFixed(5)}, {center.lng.toFixed(5)}{accuracyMeters ? ` · ±${Math.round(accuracyMeters)}m` : ""}</p>{accuracyMeters && accuracyMeters > 100 ? <p className="mt-1 text-[10px] font-semibold text-amber-700">GPS accuracy is currently low. Move to a clearer area if possible.</p> : null}</> : <p className="mt-1 text-[10px] text-slate-500">GPS is temporarily unavailable; no location marker is shown.</p>}</div>
    <div className="absolute bottom-4 right-4 flex gap-2">{onRequestLocation ? <button type="button" onClick={onRequestLocation} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/80 bg-white/95 px-3 text-xs font-bold text-[#153c45] shadow-sm transition-colors hover:bg-teal-50"><LocateFixed size={15} /> My location</button> : null}<button type="button" onClick={resetView} className="grid h-11 w-11 place-items-center rounded-xl border border-white/80 bg-white/95 text-[#153c45] shadow-sm transition-colors hover:bg-teal-50" aria-label={hasLiveGps ? "Reset map to your live location" : "Reset map to published safety zones"}><RotateCcw size={16} /></button></div>
  </div>;
}
