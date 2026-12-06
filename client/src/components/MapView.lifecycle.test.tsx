/** @vitest-environment jsdom */
import React from "react";
import { render, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { loadGoogleMapsMock } = vi.hoisted(() => ({ loadGoogleMapsMock: vi.fn() }));

vi.mock("@/lib/mapsLoader", () => ({ loadGoogleMaps: loadGoogleMapsMock }));

import { MapView } from "./Map";

describe("MapView lifecycle", () => {
  beforeEach(() => {
    loadGoogleMapsMock.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("creates a map only after the asynchronous library is available while the container is mounted", async () => {
    const MapConstructor = vi.fn();
    loadGoogleMapsMock.mockResolvedValue({ Map: MapConstructor });
    const onReady = vi.fn();

    render(<MapView className="map-under-test" initialCenter={{ lat: 12.9716, lng: 77.5946 }} onMapReady={onReady} />);

    await waitFor(() => expect(MapConstructor).toHaveBeenCalledTimes(1));
    expect((MapConstructor.mock.calls[0]?.[0] as HTMLElement).classList.contains("map-under-test")).toBe(true);
    expect(onReady).toHaveBeenCalledTimes(1);
  });

  it("does not instantiate a map or report an error after unmounting during an in-flight library request", async () => {
    let resolveLibraries!: (value: { Map: ReturnType<typeof vi.fn> }) => void;
    loadGoogleMapsMock.mockReturnValue(new Promise(resolve => { resolveLibraries = resolve; }));
    const MapConstructor = vi.fn();
    const onError = vi.fn();
    const { unmount } = render(<MapView initialCenter={{ lat: 12.9716, lng: 77.5946 }} onMapError={onError} />);

    unmount();
    resolveLibraries({ Map: MapConstructor });
    await Promise.resolve();
    await Promise.resolve();

    expect(MapConstructor).not.toHaveBeenCalled();
    expect(onError).not.toHaveBeenCalled();
  });

  it("reports a quiet fallback through its callback when Maps cannot load", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const onError = vi.fn();
    loadGoogleMapsMock.mockRejectedValue(new Error("offline maps"));

    render(<MapView initialCenter={{ lat: 12.9716, lng: 77.5946 }} onMapError={onError} />);

    await waitFor(() => expect(onError).toHaveBeenCalledTimes(1));
    expect(consoleError).not.toHaveBeenCalled();
  });
});
