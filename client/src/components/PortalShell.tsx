import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { PortalNavControl } from "./PortalNavControl";
import { Bell, LogOut, Menu, ShieldCheck, X } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import React, { useEffect, useState } from "react";
import { useLocation } from "wouter";

export type PortalNavItem = { id: string; label: string; icon: LucideIcon; badge?: string | number };

export function PortalShell({
  role,
  navItems,
  activeId,
  onNavigate,
  onProfileOpen,
  onNotificationOpen,
  children,
}: {
  role: "Tourist" | "Authority";
  navItems: PortalNavItem[];
  activeId: string;
  onNavigate: (id: string) => void;
  onProfileOpen?: () => void;
  onNotificationOpen?: () => void;
  children: React.ReactNode;
}) {
  const { user, logout } = useAuth();
  const [, navigate] = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const initials = (user?.name || role).split(" ").slice(0, 2).map(word => word[0]).join("").toUpperCase();

  useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    const previousOverscroll = document.body.style.overscrollBehavior;
    document.body.style.overflow = "hidden";
    document.body.style.overscrollBehavior = "contain";
    return () => {
      document.body.style.overflow = previousOverflow;
      document.body.style.overscrollBehavior = previousOverscroll;
    };
  }, [isOpen]);

  const switchAccount = async () => {
    await logout();
    navigate("/", { replace: true });
  };

  const navigation = (
    <nav className="sv-portal-nav flex h-full flex-col border-r border-emerald-950/10 bg-[radial-gradient(circle_at_12%_0%,rgba(88,220,195,.2),transparent_22rem),linear-gradient(180deg,#fbfffe_0%,#eef8f5_100%)] px-3 py-5 text-[#123d35]">
      <div className="mb-8 flex items-center gap-3 px-2">
        <div className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-teal-300 to-cyan-500 text-[#06212c] shadow-[0_12px_28px_rgba(14,189,190,.28)]">
          <ShieldCheck size={22} strokeWidth={2.6} />
        </div>
        <div>
          <p className="font-display text-lg font-bold tracking-tight text-[#103c35]">SafeVoyage</p>
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-700/70">Safety network</p>
        </div>
      </div>

      <div className="mb-3 flex items-center justify-between px-2"><span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#4d6b64]">{role} portal</span><span className="rounded-full border border-emerald-700/15 bg-emerald-100/70 px-2 py-1 text-[9px] font-bold uppercase tracking-[.12em] text-emerald-800">Connected</span></div>
      <div className="space-y-1">
        {navItems.map(item => <PortalNavControl key={item.id} item={item} active={item.id === activeId} onActivate={() => { onNavigate(item.id); setIsOpen(false); }} />)}
      </div>

      <div className="mt-auto rounded-2xl border border-emerald-950/10 bg-white/80 p-3 shadow-[0_16px_34px_rgba(14,66,55,.12)]">
        <div className="mb-3 flex items-center gap-2.5">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-cyan-200 to-teal-400 text-xs font-extrabold text-[#07303b]">{initials}</div>
          <div className="min-w-0">{role === "Tourist" && onProfileOpen ? <button type="button" onClick={onProfileOpen} className="block max-w-full truncate rounded text-left text-xs font-semibold text-[#173f37] underline-offset-4 transition-colors hover:text-emerald-700 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600" aria-label="Open your complete safety profile">{user?.name || "Safety account"}</button> : <p className="truncate text-xs font-semibold text-[#173f37]">{user?.name || "Safety account"}</p>}<p className="text-[11px] text-[#5b736e]">{role === "Tourist" && onProfileOpen ? "Open profile · return to secure entry to change account" : `${role} access · return to secure entry to change account`}</p></div>
        </div>
        <div className="mb-2 flex items-center gap-1.5 px-2 text-[10px] text-emerald-700"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Protected session</div><button onClick={() => void switchAccount()} className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-xs font-semibold text-[#45655e] transition-colors hover:bg-emerald-100/70 hover:text-[#173f37]"><LogOut size={14} /> Switch account</button>
      </div>
    </nav>
  );

  return (
    <div className="sv-portal-shell relative min-h-screen overflow-x-hidden bg-[#f5f8f8] text-[#152d35]" data-portal-role={role.toLowerCase()}>
      <div className="sv-portal-desktop-layout">
      <aside className="sv-portal-sidebar hidden lg:block">{navigation}</aside>
      <div className="sv-portal-content min-w-0 flex-1">
        <header className="sv-portal-header sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200/80 bg-[#f9fbfb]/90 px-4 backdrop-blur-xl sm:px-7">
          <div className="flex items-center gap-3"><Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setIsOpen(current => !current)} aria-label={isOpen ? "Close navigation" : "Open navigation"} aria-expanded={isOpen}><Menu size={20} /></Button><div><p className="text-[10px] font-bold uppercase tracking-[.16em] text-teal-700">{role} safety workspace</p><p className="hidden text-sm font-medium text-slate-500 sm:block">Protected by live location intelligence</p></div></div>
          <div className="flex items-center gap-2 sm:gap-3"><span className="hidden items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-bold text-teal-800 sm:flex"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-teal-500" /> System live</span><button type="button" aria-label="View notifications" onClick={onNotificationOpen} className="relative grid h-9 w-9 place-items-center rounded-xl border border-slate-200 bg-white text-slate-500 transition-transform active:scale-95"><Bell size={16} /><span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-rose-500" /></button></div>
        </header>
        <main className="sv-portal-main mx-auto max-w-[1580px] p-3 sm:p-5 lg:p-6">{children}</main>
      </div>
      </div>
      <div data-mobile-nav-overlay className={cn("fixed inset-0 z-50 overscroll-contain transition-[visibility] duration-200 lg:hidden motion-reduce:transition-none", isOpen ? "visible" : "invisible")} aria-hidden={!isOpen}><button type="button" className={cn("absolute inset-0 z-0 bg-slate-950/40 backdrop-blur-sm transition-opacity duration-200 motion-reduce:transition-none", isOpen ? "opacity-100" : "opacity-0")} aria-label="Close navigation" onClick={() => setIsOpen(false)} /><aside className={cn("fixed left-0 top-0 z-10 h-dvh w-[290px] shadow-2xl transition-transform duration-200 ease-out motion-reduce:transition-none", isOpen ? "translate-x-0" : "-translate-x-full")}>{navigation}<button type="button" aria-label="Close navigation menu" onClick={() => setIsOpen(false)} className="absolute right-3 top-5 grid h-9 w-9 place-items-center rounded-xl bg-emerald-950/7 text-[#173f37] transition-colors hover:bg-emerald-950/12"><X size={17} /></button></aside></div>
    </div>
  );
}
