export type MotionPreference = "system" | "reduce";

export const MOTION_PREFERENCE_STORAGE_KEY = "safevoyage-motion-preference";

export function readMotionPreference(): MotionPreference {
  if (typeof window === "undefined") return "system";
  try {
    return window.localStorage.getItem(MOTION_PREFERENCE_STORAGE_KEY) === "reduce" ? "reduce" : "system";
  } catch {
    return "system";
  }
}

export function applyMotionPreference(preference: MotionPreference) {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.safevoyageMotion = preference;
}

export function saveMotionPreference(preference: MotionPreference) {
  applyMotionPreference(preference);
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(MOTION_PREFERENCE_STORAGE_KEY, preference);
  } catch {
    // Keep the active in-memory preference even when browser storage is unavailable.
  }
}
