export function getRiskScanPresentation(input: { hasLiveRisk: boolean; fallbackActive: boolean; refreshing: boolean }) {
  const showFallback = input.fallbackActive || !input.hasLiveRisk;
  return {
    showFallback,
    notice: input.refreshing
      ? "Updating your safety assessment. Conservative guidance remains active until the result is ready."
      : "Live AI assessment is temporarily unavailable. Conservative guidance is active; use the retry action when you are ready.",
    actionLabel: input.refreshing ? "Refreshing assessment…" : input.fallbackActive ? "Retry AI assessment" : "Refresh AI assessment",
  };
}
