import { describe, expect, it } from "vitest";
import { getRiskScanPresentation } from "./riskScanPresentation";

describe("risk scan presentation", () => {
  it("keeps an unavailable scan as stable inline guidance with an explicit retry", () => {
    expect(getRiskScanPresentation({ hasLiveRisk: false, fallbackActive: true, refreshing: false })).toEqual({
      showFallback: true,
      notice: "Live AI assessment is temporarily unavailable. Conservative guidance is active; use the retry action when you are ready.",
      actionLabel: "Retry AI assessment",
    });
  });

  it("does not show fallback guidance when a live scan is available", () => {
    expect(getRiskScanPresentation({ hasLiveRisk: true, fallbackActive: false, refreshing: false })).toEqual({
      showFallback: false,
      notice: "Live AI assessment is temporarily unavailable. Conservative guidance is active; use the retry action when you are ready.",
      actionLabel: "Refresh AI assessment",
    });
  });
});
