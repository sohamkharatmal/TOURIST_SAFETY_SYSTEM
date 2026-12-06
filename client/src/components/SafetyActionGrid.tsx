import { FileText, MapPinned, Route, ShieldCheck, UsersRound } from "lucide-react";
import { motion } from "framer-motion";
import React from "react";

type ActionId = "journey" | "identity" | "contacts" | "reports" | "settings";

const actions: Array<{ id: ActionId; label: string; detail: string; icon: typeof Route; tone: string }> = [
  { id: "journey", label: "Plan journey", detail: "Share your intended route", icon: Route, tone: "bg-teal-50 text-teal-700" },
  { id: "identity", label: "Safety identity", detail: "View verified travel record", icon: ShieldCheck, tone: "bg-cyan-50 text-cyan-700" },
  { id: "contacts", label: "Emergency contacts", detail: "Prepare your response circle", icon: UsersRound, tone: "bg-rose-50 text-rose-700" },
  { id: "reports", label: "File E-FIR", detail: "Report a non-SOS incident", icon: FileText, tone: "bg-amber-50 text-amber-700" },
  { id: "settings", label: "Offline & language", detail: "Save your safety packet", icon: MapPinned, tone: "bg-violet-50 text-violet-700" },
];

export function SafetyActionGrid({ onSelect }: { onSelect: (id: ActionId) => void }) {
  return <section aria-label="Essential safety actions" className="sv-action-grid mt-5 rounded-[26px] border border-slate-200 bg-white p-4 shadow-[0_12px_30px_rgba(19,50,59,.045)] sm:p-5">
    <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-xs font-bold uppercase tracking-[.14em] text-teal-700">Travel safety toolkit</p><h2 className="mt-1 font-display text-xl font-bold text-[#102f39]">Every essential action, ready when you need it.</h2></div><p className="text-xs text-slate-500">Your authority desk receives SOS, GPS, and zone updates.</p></div>
    <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-5">{actions.map((action, index) => { const Icon = action.icon; return <motion.button key={action.id} type="button" onClick={() => onSelect(action.id)} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .18, delay: index * .035 }} className="sv-tool-action group flex min-h-22 items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50 p-3 text-left transition-colors hover:border-teal-200 hover:bg-teal-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"><span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${action.tone}`}><Icon size={17} /></span><span className="min-w-0"><span className="block text-sm font-bold text-slate-800">{action.label}</span><span className="mt-0.5 block text-xs leading-snug text-slate-500">{action.detail}</span></span></motion.button>; })}</div>
  </section>;
}
