export function getFocusLoopTargetIndex(total: number, activeIndex: number, shiftKey: boolean) {
  if (!total) return null;
  if (shiftKey && activeIndex <= 0) return total - 1;
  if (!shiftKey && activeIndex === total - 1) return 0;
  return null;
}
