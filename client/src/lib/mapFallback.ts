export type MapPoint = { lat: number; lng: number };
export type SavedMapPacket = { center: MapPoint } | null | undefined;

export function resolveTouristMapDisplay(input: { mapAvailable: boolean; locationUnavailable: boolean; currentLocation: MapPoint; offlinePacket?: SavedMapPacket }) {
  const useFallback = !input.mapAvailable || input.locationUnavailable;
  const hasPacket = Boolean(input.offlinePacket);
  return {
    useFallback,
    location: useFallback && input.offlinePacket ? input.offlinePacket.center : input.currentLocation,
    source: useFallback ? (hasPacket ? "saved_packet" : "estimated") : "live",
  } as const;
}
