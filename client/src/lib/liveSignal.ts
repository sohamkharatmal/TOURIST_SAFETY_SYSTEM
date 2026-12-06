export type LiveSignalState = "live" | "recent" | "stale" | "awaiting";

export function getLiveSignalState(capturedAt: Date | string | null | undefined, now = Date.now()): LiveSignalState {
  if (!capturedAt) return "awaiting";
  const timestamp = new Date(capturedAt).getTime();
  if (!Number.isFinite(timestamp)) return "awaiting";
  const age = Math.max(0, now - timestamp);
  if (age <= 20_000) return "live";
  if (age <= 120_000) return "recent";
  return "stale";
}

export function liveSignalCopy(state: LiveSignalState) {
  const copy = {
    live: { label: "Live GPS", detail: "Location is actively updating", tone: "teal" },
    recent: { label: "Recent GPS", detail: "Last signal arrived within two minutes", tone: "sky" },
    stale: { label: "Signal stale", detail: "Awaiting a fresh location update", tone: "amber" },
    awaiting: { label: "GPS awaiting", detail: "No location signal received yet", tone: "slate" },
  } as const;
  return copy[state];
}
