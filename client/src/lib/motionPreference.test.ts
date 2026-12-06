/** @vitest-environment jsdom */
import { beforeEach, describe, expect, it } from "vitest";
import { applyMotionPreference, MOTION_PREFERENCE_STORAGE_KEY, readMotionPreference, saveMotionPreference } from "./motionPreference";

describe("motion-preference controls", () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.removeAttribute("data-safevoyage-motion");
  });

  it("defaults to the operating-system motion preference when no override is saved", () => {
    expect(readMotionPreference()).toBe("system");
  });

  it("stores and applies the explicit reduced-motion override", () => {
    saveMotionPreference("reduce");
    expect(window.localStorage.getItem(MOTION_PREFERENCE_STORAGE_KEY)).toBe("reduce");
    expect(document.documentElement.dataset.safevoyageMotion).toBe("reduce");
    expect(readMotionPreference()).toBe("reduce");
  });

  it("can return to the operating-system motion preference", () => {
    applyMotionPreference("reduce");
    saveMotionPreference("system");
    expect(document.documentElement.dataset.safevoyageMotion).toBe("system");
    expect(readMotionPreference()).toBe("system");
  });
});
