import { getFocusLoopTargetIndex } from "@/lib/focusLoop";
import { X } from "lucide-react";
import React, { useEffect, useRef } from "react";

export function FocusModal({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  const panelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const priorFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    panelRef.current?.focus();
    return () => priorFocus?.focus();
  }, []);
  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") { event.preventDefault(); onClose(); return; }
    if (event.key !== "Tab" || !panelRef.current) return;
    const focusable = Array.from(panelRef.current.querySelectorAll<HTMLElement>('button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled])'));
    if (!focusable.length) return;
    const targetIndex = getFocusLoopTargetIndex(focusable.length, focusable.indexOf(document.activeElement as HTMLElement), event.shiftKey);
    if (targetIndex !== null) { event.preventDefault(); focusable[targetIndex]?.focus(); }
  };
  return <div data-testid="focus-modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }} className="sv-focus-modal fixed inset-0 z-[60] grid place-items-center bg-slate-950/45 p-4 backdrop-blur-sm"><div ref={panelRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Safety response dialog" onKeyDown={handleKeyDown} className="sv-focus-modal-panel relative w-full max-w-md rounded-[28px] bg-white p-6 shadow-2xl"><button type="button" aria-label="Close dialog" onClick={onClose} className="absolute right-5 top-5 rounded-lg p-1 text-slate-400 hover:bg-slate-100"><X size={18} /></button>{children}</div></div>;
}
