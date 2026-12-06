export type LiveCoordinates = { latitude: number; longitude: number; accuracyMeters?: number };
export type LocationFailure = "unsupported" | "permission_denied" | "unavailable" | "timeout";

export function watchBrowserLocation(onLocation: (location: LiveCoordinates) => void, onFailure: (failure: LocationFailure) => void) {
  if (!navigator.geolocation) {
    onFailure("unsupported");
    return () => undefined;
  }

  const watchId = navigator.geolocation.watchPosition(
    position => onLocation({ latitude: position.coords.latitude, longitude: position.coords.longitude, accuracyMeters: position.coords.accuracy }),
    error => onFailure(error.code === error.PERMISSION_DENIED ? "permission_denied" : error.code === error.TIMEOUT ? "timeout" : "unavailable"),
    { enableHighAccuracy: true, maximumAge: 8_000, timeout: 12_000 },
  );

  return () => navigator.geolocation.clearWatch(watchId);
}
