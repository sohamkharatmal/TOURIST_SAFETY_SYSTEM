import { describe, expect, it } from "vitest";
import { getLiveSignalState, liveSignalCopy } from "./liveSignal";

describe("live signal status", () => {
  const now = new Date("2026-08-20T12:00:00.000Z").getTime();

  it("distinguishes live, recent, and stale GPS positions by their captured time", () => {
    expect(getLiveSignalState(new Date(now - 12_000), now)).toBe("live");
    expect(getLiveSignalState(new Date(now - 75_000), now)).toBe("recent");
    expect(getLiveSignalState(new Date(now - 121_000), now)).toBe("stale");
  });

  it("treats missing or malformed positions as awaiting safely", () => {
    expect(getLiveSignalState(null, now)).toBe("awaiting");
    expect(getLiveSignalState("not-a-date", now)).toBe("awaiting");
    expect(liveSignalCopy("live")).toMatchObject({ label: "Live GPS", tone: "teal" });
  });
});
