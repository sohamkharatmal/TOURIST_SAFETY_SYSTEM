/// <reference types="@types/google.maps" />

declare global {
  interface Window {
    google?: typeof google;
  }
}

const API_KEY = import.meta.env.VITE_FRONTEND_FORGE_API_KEY;
const FORGE_BASE_URL = import.meta.env.VITE_FRONTEND_FORGE_API_URL || "https://forge.butterfly-effect.dev";
const MAPS_PROXY_URL = `${FORGE_BASE_URL}/v1/maps/proxy`;
const MAP_SCRIPT_ID = "safevoyage-google-maps-api";
const MAP_CALLBACK_NAME = "__safevoyageGoogleMapsReady";
type MapsCallbackWindow = Window & typeof globalThis & { __safevoyageGoogleMapsReady?: () => void };

let mapScriptPromise: Promise<void> | null = null;
let mapLibrariesPromise: Promise<{ Map: typeof google.maps.Map; Circle: typeof google.maps.Circle }> | null = null;

function hasCoreMapsConstructors(maps: unknown): maps is { Map: typeof google.maps.Map; Circle: typeof google.maps.Circle } {
  return Boolean(maps) && typeof (maps as { Map?: unknown }).Map === "function" && typeof (maps as { Circle?: unknown }).Circle === "function";
}

export function loadMapScript() {
  if (hasCoreMapsConstructors(window.google?.maps)) return Promise.resolve();
  if (mapScriptPromise) return mapScriptPromise;

  const existing = document.getElementById(MAP_SCRIPT_ID) as HTMLScriptElement | null;
  mapScriptPromise = new Promise<void>((resolve, reject) => {
    const script = existing || document.createElement("script");
    let settled = false;
    const timeout = window.setTimeout(() => failed(), 15000);
    const cleanup = () => {
      window.clearTimeout(timeout);
      script.removeEventListener("load", loaded);
      script.removeEventListener("error", failed);
    };
    const complete = () => {
      if (settled) return;
      if (!hasCoreMapsConstructors(window.google?.maps)) return;
      settled = true;
      cleanup();
      if ((window as MapsCallbackWindow).__safevoyageGoogleMapsReady === complete) delete (window as MapsCallbackWindow).__safevoyageGoogleMapsReady;
      resolve();
      mapScriptPromise = null;
    };
    const failed = () => {
      if (settled) return;
      settled = true;
      cleanup();
      mapScriptPromise = null;
      // A proxy script that did not expose the core constructors cannot recover
      // in place. Removing it lets the next explicit retry create a fresh request.
      script.remove();
      reject(new Error("Google Maps could not be loaded"));
    };
    const loaded = () => window.queueMicrotask(complete);
    script.addEventListener("load", loaded, { once: true });
    script.addEventListener("error", failed, { once: true });
    (window as MapsCallbackWindow).__safevoyageGoogleMapsReady = complete;
    if (!existing) {
      script.id = MAP_SCRIPT_ID;
      script.src = `${MAPS_PROXY_URL}/maps/api/js?key=${API_KEY}&v=weekly&loading=async&callback=${MAP_CALLBACK_NAME}&libraries=places,geometry`;
      script.async = true;
      document.head.appendChild(script);
      return;
    }
    complete();
  });
  return mapScriptPromise;
}

export function loadGoogleMaps() {
  if (mapLibrariesPromise) return mapLibrariesPromise;
  mapLibrariesPromise = (async () => {
    await loadMapScript();
    const maps = window.google?.maps;
    if (!hasCoreMapsConstructors(maps)) {
      throw new Error("Google Maps constructors are unavailable");
    }
    return { Map: maps.Map, Circle: maps.Circle };
  })().catch((error) => {
    mapLibrariesPromise = null;
    throw error;
  });
  return mapLibrariesPromise;
}
