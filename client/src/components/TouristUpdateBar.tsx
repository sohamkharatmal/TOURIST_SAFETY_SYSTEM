import React from "react";
import { BellRing, Check, Radio } from "lucide-react";
import { Button } from "@/components/ui/button";

export type TouristUpdate = {
  id: number;
  title: string;
  content: string;
  readAt?: Date | string | null;
};

export function TouristUpdateBar({ updates, onAcknowledge, acknowledging }: { updates: TouristUpdate[]; onAcknowledge: (id: number) => void; acknowledging?: boolean }) {
  const latest = updates.find(update => !update.readAt) || updates[0];
  const unread = updates.filter(update => !update.readAt).length;
  if (!latest) {
    return <section aria-label="Live safety updates" className="sv-update-bar sv-update-bar-idle mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-teal-200 bg-teal-50 px-4 py-3 text-teal-950"><div className="flex items-center gap-3"><span className="grid h-8 w-8 place-items-center rounded-xl bg-white text-teal-700"><Radio size={16} /></span><div><p className="text-xs font-bold">Live safety updates enabled</p><p className="text-xs text-teal-800/80">New zone, SOS, and responder updates will appear here automatically.</p></div></div><span className="text-[11px] font-bold uppercase tracking-wide text-teal-700">Monitoring</span></section>;
  }
  return <section aria-live="polite" aria-label="Live safety updates" className="sv-update-bar mb-5 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-[0_8px_22px_rgba(19,50,59,.05)] sm:flex-row sm:items-center sm:justify-between"><div className="flex min-w-0 items-start gap-3"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-teal-50 text-teal-700"><BellRing size={16} /></span><div className="min-w-0"><div className="flex items-center gap-2"><p className="truncate text-xs font-bold text-slate-900">{latest.title}</p>{unread > 0 ? <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">{unread} new</span> : <span className="text-[10px] font-bold text-slate-400">Acknowledged</span>}</div><p className="mt-0.5 truncate text-xs text-slate-500">{latest.content}</p></div></div>{!latest.readAt ? <Button size="sm" disabled={acknowledging} onClick={() => onAcknowledge(latest.id)} className="h-8 shrink-0 rounded-lg bg-[#0b2d36] px-3 text-xs hover:bg-[#10414d]"><Check size={14} />{acknowledging ? "Updating…" : "Acknowledge"}</Button> : null}</section>;
}
