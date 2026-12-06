import { cn } from "@/lib/utils";
import type { PortalNavItem } from "./PortalShell";
import React from "react";

export function PortalNavControl({ item, active, onActivate }: { item: PortalNavItem; active: boolean; onActivate: () => void }) {
  const Icon = item.icon;
  return <button type="button" onClick={onActivate} aria-current={active ? "page" : undefined} className={cn("group flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left text-sm font-semibold transition-all duration-200", active ? "border-emerald-300 bg-gradient-to-r from-emerald-200 via-teal-100 to-cyan-100 text-[#123f36] shadow-[0_9px_20px_rgba(27,117,91,.14)]" : "border-transparent text-[#496861] hover:border-emerald-900/8 hover:bg-white/85 hover:text-[#143f37]")}><Icon size={18} className={cn("text-[#6b8781] transition-transform duration-200 group-hover:scale-110", active && "text-emerald-700")} /><span className="flex-1">{item.label}</span>{active ? <span className="h-2 w-2 rounded-full bg-emerald-600 shadow-[0_0_0_4px_rgba(5,150,105,.14)]" aria-hidden="true" /> : null}{item.badge ? <span className="grid min-w-5 place-items-center rounded-full bg-rose-400 px-1.5 py-0.5 text-[10px] font-bold text-rose-950">{item.badge}</span> : null}</button>;
}
