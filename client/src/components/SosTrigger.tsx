import { Siren } from "lucide-react";
import React from "react";

export function SosTrigger({ onTrigger }: { onTrigger: () => void }) {
  return <button type="button" aria-label="Open SOS emergency confirmation" onClick={onTrigger} className="sv-sos-trigger sos-card group relative flex min-h-[150px] items-center justify-between overflow-hidden rounded-[26px] bg-gradient-to-br from-[#ff655f] to-[#d9414b] px-5 text-left text-white shadow-[0_18px_38px_rgba(213,65,75,.28)]"><div className="relative z-10"><p className="text-[10px] font-bold uppercase tracking-[.16em] text-rose-100">Immediate help</p><h2 className="mt-2 font-display text-2xl font-bold">Send SOS</h2><p className="mt-1 max-w-[140px] text-xs leading-relaxed text-rose-100">Activates siren and alerts the authority desk.</p></div><div className="sos-button relative z-10 grid h-20 w-20 place-items-center rounded-full border-8 border-white/30 bg-white text-[#d9414b] shadow-xl transition-transform duration-200 group-hover:scale-105 group-active:scale-95"><Siren size={31} strokeWidth={2.3} /></div></button>;
}
