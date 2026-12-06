import { describe, expect, it } from "vitest";
import { getFocusLoopTargetIndex } from "./focusLoop";

describe("getFocusLoopTargetIndex", () => {
  it("wraps forward Tab from the final control to the first", () => {
    expect(getFocusLoopTargetIndex(4, 3, false)).toBe(0);
  });

  it("wraps Shift+Tab from the first control and the dialog container to the final control", () => {
    expect(getFocusLoopTargetIndex(4, 0, true)).toBe(3);
    expect(getFocusLoopTargetIndex(4, -1, true)).toBe(3);
  });

  it("does not trap ordinary in-dialog movement or empty dialogs", () => {
    expect(getFocusLoopTargetIndex(4, 1, false)).toBeNull();
    expect(getFocusLoopTargetIndex(0, -1, true)).toBeNull();
  });
});
