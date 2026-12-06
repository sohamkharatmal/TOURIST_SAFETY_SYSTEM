import React from "react";
import { Crosshair, MapPin, Radio, Timer } from "lucide-react";
import { getLiveSignalState, liveSignalCopy } from "@/lib/liveSignal";

type SignalRow = { user?: { name?: string | null }; location?: { latitude: number; longitude: number; accuracyMeters?: number | null; capturedAt?: Date | string | null } };

const toneClasses = { teal: "bg-teal-50 text-teal-700", sky: "bg-sky-50 text-sky-700", amber: "bg-amber-50 text-amber-700", slate: "bg-slate-100 text-slate-600" };

export function LiveSignalSummary({ row }: { row?: SignalRow }) {
  const state = getLiveSignalState(row?.location?.capturedAt);
  const copy = liveSignalCopy(state);
  const location = row?.location;
  return <div className="rounded-2xl border border-teal-100 bg-[linear-gradient(135deg,#f0fdfa,white)] p-4"><div className="flex items-start justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[.14em] text-teal-700">Selected live traveler</p><p className="mt-1 text-base font-bold text-[#123841]">{row?.user?.name || "Awaiting traveler signal"}</p></div><span className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-bold ${toneClasses[copy.tone]}`}><Radio size={12} className={state === "live" ? "animate-pulse" : ""} />{copy.label}</span></div><p className="mt-2 text-xs text-slate-500">{copy.detail}</p>{location ? <div className="mt-4 grid gap-2 text-xs"><div className="flex items-center gap-2 rounded-xl bg-white/80 px-3 py-2 text-slate-600"><MapPin size={14} className="text-teal-600" /><span className="font-mono">{location.latitude.toFixed(5)}, {location.longitude.toFixed(5)}</span></div><div className="grid grid-cols-2 gap-2"><div className="rounded-xl bg-white/80 px-3 py-2 text-slate-600"><p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-slate-400"><Crosshair size={11} /> Accuracy</p><p className="mt-1 font-semibold">{location.accuracyMeters ? `± ${Math.round(location.accuracyMeters)}m` : "Not reported"}</p></div><div className="rounded-xl bg-white/80 px-3 py-2 text-slate-600"><p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-slate-400"><Timer size={11} /> Updated</p><p className="mt-1 font-semibold">{location.capturedAt ? new Date(location.capturedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }) : "—"}</p></div></div><a href={`https://maps.google.com/?q=${location.latitude},${location.longitude}`} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center justify-center rounded-xl bg-[#0b2d36] px-3 py-2 font-bold text-white transition-colors hover:bg-[#10414d]">Open live coordinate in Maps</a></div> : null}</div>;
}
