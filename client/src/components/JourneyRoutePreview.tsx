import { LocateFixed, MapPinned, Route, ShieldAlert, WifiOff } from "lucide-react";
import React, { useEffect, useMemo, useState } from "react";
import { trpc } from "@/lib/trpc";

type SavedRoute = { savedAt: string; mapUrl: string; summary: string; distance: string; duration: string; selectedAlternative: number; redZoneCount: number };
const routeStorageKey = "safevoyage-offline-route-preview";
const routeCacheName = "safevoyage-route-maps-v1";

export function getRoutePreviewMessage(status: "idle" | "loading" | "ready" | "unavailable" | "offline") {
  if (status === "idle") return "Enter a destination to preview a feasible route.";
  if (status === "loading") return "Selecting the safest available driving route…";
  if (status === "offline") return "Offline route snapshot shown. Live GPS remains available from your device.";
  if (status === "unavailable") return "A route could not be mapped. Confirm the destination and follow official local route guidance.";
  return null;
}

export function buildStaticRouteMapUrl(input: { start: { latitude: number; longitude: number }; end: { latitude: number; longitude: number }; routePolyline: string; zones: Array<{ latitude: number; longitude: number; radiusMeters: number }> }) {
  const query = new URLSearchParams({
    lat: String(input.start.latitude), lng: String(input.start.longitude), destinationLat: String(input.end.latitude), destinationLng: String(input.end.longitude), route: input.routePolyline,
    zones: JSON.stringify(input.zones.map(zone => ({ lat: zone.latitude, lng: zone.longitude, radius: zone.radiusMeters }))),
  });
  return `/api/maps/static?${query.toString()}`;
}

function loadSavedRoute() {
  try { const raw = localStorage.getItem(routeStorageKey); return raw ? JSON.parse(raw) as SavedRoute : null; } catch { return null; }
}

export function JourneyRoutePreview({ startLabel, destination, location }: { startLabel: string; destination: string; location: { lat: number; lng: number } | null }) {
  const [offline, setOffline] = useState(() => !navigator.onLine);
  const [savedRoute, setSavedRoute] = useState<SavedRoute | null>(() => loadSavedRoute());
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const input = useMemo(() => ({ latitude: Number((location?.lat || 0).toFixed(5)), longitude: Number((location?.lng || 0).toFixed(5)), startLabel: startLabel.trim() || "Current location", destination: destination.trim() || "Pending destination" }), [destination, location, startLabel]);
  const canRequest = Boolean(location && destination.trim() && !offline);
  const preview = trpc.tourist.routePreview.useQuery(input, { enabled: canRequest, staleTime: 45_000, refetchOnWindowFocus: false, retry: 1 });
  const ready = preview.data?.status === "ready" ? preview.data : null;
  const freshMapUrl = ready ? buildStaticRouteMapUrl({ start: ready.start, end: ready.end, routePolyline: ready.routePolyline, zones: ready.redZones }) : null;
  const mapUrl = freshMapUrl || savedRoute?.mapUrl || null;
  const details = ready ? { summary: ready.summary, distance: ready.distance, duration: ready.duration, selectedAlternative: ready.selectedAlternative, redZoneCount: ready.redZones.length } : savedRoute;

  useEffect(() => { const update = () => setOffline(!navigator.onLine); window.addEventListener("online", update); window.addEventListener("offline", update); return () => { window.removeEventListener("online", update); window.removeEventListener("offline", update); }; }, []);
  useEffect(() => {
    if (!ready || !freshMapUrl) return;
    const packet: SavedRoute = { savedAt: new Date().toISOString(), mapUrl: freshMapUrl, summary: ready.summary, distance: ready.distance, duration: ready.duration, selectedAlternative: ready.selectedAlternative, redZoneCount: ready.redZones.length };
    setSavedRoute(packet); localStorage.setItem(routeStorageKey, JSON.stringify(packet));
    void fetch(freshMapUrl).then(response => response.ok && "caches" in window ? caches.open(routeCacheName).then(cache => cache.put(freshMapUrl, response.clone())) : undefined).catch(() => undefined);
  }, [freshMapUrl, ready]);
  useEffect(() => {
    if (!mapUrl) { setImageUrl(null); return; }
    let objectUrl: string | null = null; let cancelled = false;
    const setOfflineImage = async () => {
      if (!offline || !("caches" in window)) { setImageUrl(mapUrl); return; }
      const cached = await caches.match(mapUrl);
      if (!cached || cancelled) { if (!cancelled) setImageUrl(null); return; }
      objectUrl = URL.createObjectURL(await cached.blob()); if (!cancelled) setImageUrl(objectUrl);
    };
    void setOfflineImage();
    return () => { cancelled = true; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [mapUrl, offline]);

  const status = !destination.trim() || !location ? "idle" : offline && savedRoute ? "offline" : preview.isLoading ? "loading" : ready ? "ready" : "unavailable";
  return <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_12px_35px_rgba(19,50,59,.05)]">
    <div className="flex items-start justify-between gap-4 p-5"><div><p className="font-bold">Feasible route preview</p><p className="mt-1 text-xs leading-relaxed text-slate-500">A static safety map shows the selected route from your start to destination, with Authority red and restricted perimeters overlaid.</p></div><MapPinned size={19} className="shrink-0 text-teal-600" /></div>
    <div className="relative h-[292px] border-y border-slate-100 bg-teal-50">
      {imageUrl ? <img src={imageUrl} alt="Static selected route map from your start to destination, with red and restricted Authority zones" className="h-full w-full object-cover" onError={() => setImageUrl(null)} /> : <div className="flex h-full items-center justify-center p-6 text-center"><div className="max-w-sm rounded-2xl border border-teal-100 bg-white/95 p-5 shadow-sm"><MapPinned className="mx-auto text-teal-700" size={20} /><p className="mt-3 text-sm font-bold text-slate-800">{offline ? "Offline map snapshot unavailable" : "Preparing static route map"}</p><p className="mt-1 text-xs leading-relaxed text-slate-500">{offline ? "Reconnect once to save this route for later offline review." : "The map appears after a destination and verified device location are available."}</p></div></div>}
      {details ? <div className="absolute left-3 top-3 flex max-w-[calc(100%-1.5rem)] flex-wrap gap-2"><span className="rounded-full bg-[#07303a]/90 px-2.5 py-1 text-[10px] font-bold text-white">S Start</span><span className="rounded-full bg-[#174f73]/90 px-2.5 py-1 text-[10px] font-bold text-white">D Destination</span>{details.redZoneCount ? <span className="rounded-full bg-rose-700/90 px-2.5 py-1 text-[10px] font-bold text-white">{details.redZoneCount} red / restricted zone{details.redZoneCount === 1 ? "" : "s"}</span> : null}</div> : null}
      {location ? <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-3 rounded-xl border border-white/80 bg-white/95 px-3 py-2 text-[11px] font-semibold text-[#14513f] shadow-sm backdrop-blur"><span className="flex min-w-0 items-center gap-1.5"><LocateFixed size={14} className="shrink-0 text-teal-700" />Live GPS: {location.lat.toFixed(5)}, {location.lng.toFixed(5)}</span>{offline ? <span className="flex shrink-0 items-center gap-1 text-amber-700"><WifiOff size={13} /> Offline</span> : null}</div> : null}
    </div>
    <div className="grid gap-2 p-4 sm:grid-cols-4"><div className="rounded-xl bg-teal-50 px-3 py-2"><p className="text-[9px] font-bold uppercase tracking-[.12em] text-teal-700">Selected safe route</p><p className="mt-1 truncate text-xs font-semibold text-[#14513f]">{details?.summary || "Pending destination"}</p></div><div className="rounded-xl bg-slate-50 px-3 py-2"><p className="text-[9px] font-bold uppercase tracking-[.12em] text-slate-400">Distance</p><p className="mt-1 text-xs font-semibold text-[#14513f]">{details?.distance || "—"}</p></div><div className="rounded-xl bg-slate-50 px-3 py-2"><p className="text-[9px] font-bold uppercase tracking-[.12em] text-slate-400">Estimated travel</p><p className="mt-1 text-xs font-semibold text-[#14513f]">{details?.duration || "—"}</p></div><div className="rounded-xl bg-slate-50 px-3 py-2"><p className="text-[9px] font-bold uppercase tracking-[.12em] text-slate-400">Safety selection</p><p className="mt-1 flex items-center gap-1 text-xs font-semibold text-[#14513f]"><Route size={13} />{details ? `Alternative ${details.selectedAlternative} selected` : "Awaiting route"}</p></div></div>
    {details ? <p className="px-4 pb-3 text-[10px] font-semibold text-slate-500">{ready ? "Current static map saved for offline review." : `Offline map snapshot saved ${savedRoute?.savedAt ? new Date(savedRoute.savedAt).toLocaleString() : "previously"}.`}</p> : null}
    {getRoutePreviewMessage(status) ? <div role="status" className="mx-4 mb-4 flex items-center gap-2 rounded-xl border border-teal-100 bg-teal-50 px-3 py-2 text-xs font-semibold text-[#14513f]">{status === "offline" ? <WifiOff size={14} /> : <ShieldAlert size={14} />}{getRoutePreviewMessage(status)}</div> : null}
  </div>;
}
