/** @vitest-environment jsdom */
import React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { mapViewProps } = vi.hoisted(() => ({ mapViewProps: [] as Array<{ initialCenter: { lat: number; lng: number }; onMapError?: () => void }> }));

vi.mock("@/components/Map", () => ({
  MapView: (props: { initialCenter: { lat: number; lng: number }; onMapError?: () => void }) => {
    mapViewProps.push(props);
    return <button type="button" onClick={props.onMapError}>Simulate map failure</button>;
  },
}));

import { LiveSafetyMap } from "./LiveSafetyMap";

describe("LiveSafetyMap GPS-only states", () => {
  beforeEach(() => { mapViewProps.length = 0; });
  afterEach(() => cleanup());

  it("does not mount an interactive map before browser GPS provides a coordinate", () => {
    render(<LiveSafetyMap zones={[]} tracking={false} gpsStatus="locating" onRequestLocation={vi.fn()} />);

    expect(screen.getByRole("status").textContent).toContain("Waiting for device location");
    expect(screen.getByRole("button", { name: "Use my current location" })).not.toBeNull();
    expect(mapViewProps).toHaveLength(0);
  });

  it("keeps a genuine interactive map available for authority-published zones while GPS reconnects", () => {
    render(<LiveSafetyMap zones={[{ id: 4, name: "Published safety zone", type: "caution", description: null, latitude: 25.601, longitude: 91.884, radiusMeters: 500 }]} tracking={false} gpsStatus="unavailable" onRequestLocation={vi.fn()} />);

    expect(mapViewProps).toHaveLength(1);
    expect(mapViewProps[0].initialCenter).toEqual({ lat: 25.601, lng: 91.884 });
    expect(screen.getByText("Authority-published safety zones")).not.toBeNull();
    expect(screen.getByText("GPS is temporarily unavailable; no location marker is shown.")).not.toBeNull();
  });

  it("mounts the interactive map only around the verified GPS coordinate", () => {
    render(<LiveSafetyMap center={{ lat: 19.0492, lng: 72.8611 }} zones={[]} tracking accuracyMeters={12} onRequestLocation={vi.fn()} />);

    expect(mapViewProps).toHaveLength(1);
    expect(mapViewProps[0].initialCenter).toEqual({ lat: 19.0492, lng: 72.8611 });
    expect(screen.getByRole("button", { name: "My location" })).not.toBeNull();
  });

  it("renders the prior static GPS map presentation when the Tourist dashboard requests it", () => {
    render(<LiveSafetyMap center={{ lat: 19.0492, lng: 72.8611 }} zones={[]} tracking accuracyMeters={12} presentation="static" />);

    const mapImage = screen.getByRole("img", { name: /static safety map centered/i });
    expect(mapImage.getAttribute("src")).toContain("/api/maps/static?lat=19.0492&lng=72.8611&zoom=14");
    expect(screen.getByText("Static GPS map — live monitoring remains active")).not.toBeNull();
    expect(mapViewProps).toHaveLength(0);
  });

  it("shows an accessible no-map error panel without rendering static imagery and retries location", () => {
    const onRequestLocation = vi.fn();
    render(<LiveSafetyMap center={{ lat: 19.0492, lng: 72.8611 }} zones={[]} tracking onRequestLocation={onRequestLocation} />);

    fireEvent.click(screen.getByRole("button", { name: "Simulate map failure" }));

    expect(screen.getByRole("status").textContent).toContain("Interactive map is temporarily unavailable");
    expect(screen.queryByRole("img")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Retry interactive map" }));
    expect(onRequestLocation).toHaveBeenCalledTimes(1);
    expect(mapViewProps).toHaveLength(2);
  });

  it("explains a denied location permission and offers a location retry", () => {
    const onRequestLocation = vi.fn();
    render(<LiveSafetyMap zones={[]} gpsStatus="permission_denied" onRequestLocation={onRequestLocation} />);

    expect(screen.getByRole("status").textContent).toContain("Location permission is off");
    fireEvent.click(screen.getByRole("button", { name: "Use my current location" }));
    expect(onRequestLocation).toHaveBeenCalledTimes(1);
    expect(mapViewProps).toHaveLength(0);
  });
});
