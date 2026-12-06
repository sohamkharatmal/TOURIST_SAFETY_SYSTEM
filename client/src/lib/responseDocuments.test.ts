import { afterEach, describe, expect, it, vi } from "vitest";
import { printResponseDocument } from "./responseDocuments";

describe("printResponseDocument", () => {
  afterEach(() => { vi.restoreAllMocks(); Reflect.deleteProperty(globalThis, "window"); });

  it("creates a printable, escaped response handoff without auto-dispatching an emergency", () => {
    const write = vi.fn();
    const close = vi.fn();
    const open = vi.fn().mockReturnValue({ document: { write, close } });
    Object.defineProperty(globalThis, "window", { configurable: true, value: { open } });
    expect(printResponseDocument({ kind: "SOS Emergency Handoff", reference: "SOS-42", travelerName: "A < B", title: "SOS", description: "Need <help>", createdAt: new Date("2026-08-23T00:00:00Z") })).toBe(true);
    expect(write).toHaveBeenCalledWith(expect.stringContaining("A &lt; B"));
    expect(write).toHaveBeenCalledWith(expect.stringContaining("Need &lt;help&gt;"));
    expect(close).toHaveBeenCalled();
  });

  it("reports when a browser blocks the print window", () => {
    const open = vi.fn().mockReturnValue(null);
    Object.defineProperty(globalThis, "window", { configurable: true, value: { open } });
    expect(printResponseDocument({ kind: "E-FIR Incident Handoff", reference: "EFIR-9", title: "Incident", createdAt: new Date() })).toBe(false);
  });
});
