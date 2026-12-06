// @vitest-environment jsdom
import React from "react";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { toastInfo, navigate, invalidate, locationMutate, locationMutationOptions, locationCallbacks, locationFailureCallbacks, safetyMapProps } = vi.hoisted(() => ({ toastInfo: vi.fn(), navigate: vi.fn(), invalidate: vi.fn(), locationMutate: vi.fn(), locationMutationOptions: [] as Array<{ onError?: (error: Error) => void; retry?: (failureCount: number, error: Error) => boolean; meta?: Record<string, unknown> }>, locationCallbacks: [] as Array<(location: { latitude: number; longitude: number; accuracyMeters?: number }) => void>, locationFailureCallbacks: [] as Array<(failure: "permission_denied" | "unavailable" | "timeout" | "unsupported") => void>, safetyMapProps: [] as Array<{ center?: { lat: number; lng: number }; tracking?: boolean; accuracyMeters?: number; gpsStatus?: string; onRequestLocation?: () => void }> }));

vi.mock("@/_core/hooks/useAuth", () => ({ useAuth: () => ({ user: { id: 300001, name: "Tourist Test", role: "user" }, loading: false }) }));
vi.mock("wouter", () => ({ useLocation: () => ["/tourist", navigate] }));
vi.mock("sonner", () => ({ toast: { info: toastInfo, success: vi.fn(), error: vi.fn() } }));
vi.mock("@/lib/geolocation", () => ({ watchBrowserLocation: (onLocation: (location: { latitude: number; longitude: number; accuracyMeters?: number }) => void, onFailure: (failure: "permission_denied" | "unavailable" | "timeout" | "unsupported") => void) => { locationCallbacks.push(onLocation); locationFailureCallbacks.push(onFailure); return () => undefined; } }));
vi.mock("@/components/LiveSafetyMap", () => ({ LiveSafetyMap: (props: { center?: { lat: number; lng: number }; tracking?: boolean; accuracyMeters?: number; gpsStatus?: string; onRequestLocation?: () => void }) => { safetyMapProps.push(props); return <div data-testid="safety-map" />; } }));
vi.mock("@/components/PortalShell", () => ({ PortalShell: ({ children }: { children: React.ReactNode }) => <main>{children}</main> }));
vi.mock("@/components/SafetyActionGrid", () => ({ SafetyActionGrid: () => <div data-testid="feature-actions" /> }));
vi.mock("@/components/SosTrigger", () => ({ SosTrigger: () => <button type="button">SOS</button> }));
vi.mock("framer-motion", () => ({ AnimatePresence: ({ children }: { children: React.ReactNode }) => <>{children}</>, motion: { section: ({ children }: { children: React.ReactNode }) => <section>{children}</section> } }));

vi.mock("@/lib/trpc", () => {
  const query = (data: unknown) => ({ data });
  const mutation = (handlers?: { onError?: () => void }) => ({ isPending: false, mutate: () => handlers?.onError?.(), mutateAsync: async () => undefined });
  return {
    trpc: {
      useUtils: () => ({ tourist: { latestRisk: { invalidate }, notifications: { invalidate }, journeys: { invalidate }, identity: { invalidate }, fullProfile: { invalidate }, contacts: { invalidate }, incidentReports: { invalidate } } }),
      tourist: {
        identity: { useQuery: () => query({ profile: null, ledger: [] }) },
        fullProfile: { useQuery: () => query({ profile: null, contacts: [] }) },
        contacts: { useQuery: () => query([]) },
        geofences: { useQuery: () => query([]) },
        latestLocation: { useQuery: () => query(null) },
        latestRisk: { useQuery: () => query(null) },
        weather: { useQuery: () => query(null) },
        journeys: { useQuery: () => query([]) },
        incidentReports: { useQuery: () => query([]) },
        notifications: { useQuery: () => query([]) },
        location: { useMutation: (options: { onError?: (error: Error) => void; retry?: (failureCount: number, error: Error) => boolean; meta?: Record<string, unknown> }) => { locationMutationOptions.push(options); return { isPending: false, mutate: locationMutate }; } },
        analyzeRisk: { useMutation: (handlers: { onError?: () => void }) => mutation(handlers) },
        sos: { useMutation: () => mutation() },
        createJourney: { useMutation: () => mutation() },
        addContact: { useMutation: () => mutation() },
        createIncidentReport: { useMutation: () => mutation() },
        uploadIncidentEvidence: { useMutation: () => mutation() },
        updateProfile: { useMutation: () => mutation() },
        markNotificationRead: { useMutation: () => mutation() },
      },
    },
  };
});

import TouristDashboard from "./TouristDashboard";

describe("TouristDashboard risk scan failure", () => {
  beforeEach(() => { toastInfo.mockClear(); navigate.mockClear(); invalidate.mockClear(); locationMutate.mockClear(); locationMutationOptions.length = 0; locationCallbacks.length = 0; locationFailureCallbacks.length = 0; safetyMapProps.length = 0; localStorage.clear(); });
  afterEach(() => cleanup());

  it("renders the SOS approval update before the greeting, location link, map, SOS, risk, and feature actions", () => {
    render(<TouristDashboard />);
    const greeting = screen.getByRole("heading", { name: /Hello Tourist/ });
    const map = screen.getByTestId("safety-map");
    const sos = screen.getByRole("button", { name: "SOS" });
    const risk = screen.getByText("AI route risk");
    const actions = screen.getByTestId("feature-actions");
    const updateBar = document.querySelector(".sv-tourist-overview > .sv-update-bar");

    expect(map.closest(".sv-top-safety-grid")).not.toBeNull();
    expect(sos.closest(".sv-top-safety-sos")).not.toBeNull();
    expect(risk.closest(".sv-risk-score-card")).not.toBeNull();
    expect(updateBar!.compareDocumentPosition(greeting) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(greeting.compareDocumentPosition(map) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(map.compareDocumentPosition(sos) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(sos.compareDocumentPosition(risk) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(updateBar).not.toBeNull();
    expect(updateBar!.compareDocumentPosition(actions) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(risk.compareDocumentPosition(actions) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("shows stable inline conservative guidance and a retry action without emitting a toast", async () => {
    render(<TouristDashboard />);
    act(() => { locationCallbacks[0]({ latitude: 19.0492, longitude: 72.8611, accuracyMeters: 12 }); });
    expect(screen.getByRole("heading", { name: /Hello Tourist/ })).not.toBeNull();
    const status = await screen.findByRole("status");
    await waitFor(() => expect(status.textContent).toContain("Live AI assessment is temporarily unavailable"));
    expect(screen.getByRole("button", { name: "Retry AI assessment" })).not.toBeNull();
    expect(toastInfo).not.toHaveBeenCalled();
  });

  it("keeps the map empty before GPS, then forwards the actual browser coordinate and accuracy", async () => {
    render(<TouristDashboard />);

    expect(safetyMapProps.at(-1)).toMatchObject({ center: undefined, tracking: false, gpsStatus: "locating" });
    act(() => { locationCallbacks[0]({ latitude: 19.0492, longitude: 72.8611, accuracyMeters: 12 }); });

    await waitFor(() => expect(safetyMapProps.at(-1)).toMatchObject({ center: { lat: 19.0492, lng: 72.8611 }, tracking: true, accuracyMeters: 12, gpsStatus: "live" }));
  });

  it("does not enqueue overlapping live-GPS mutations while an earlier upload is unresolved", () => {
    render(<TouristDashboard />);
    expect(locationCallbacks).toHaveLength(1);

    act(() => { locationCallbacks[0]({ latitude: 19.0492, longitude: 72.8611, accuracyMeters: 12 }); });
    act(() => { locationCallbacks[0]({ latitude: 19.0493, longitude: 72.8612, accuracyMeters: 11 }); });

    expect(locationMutate).toHaveBeenCalledTimes(1);
    expect(locationMutate).toHaveBeenCalledWith(
      { latitude: 19.0492, longitude: 72.8611, accuracyMeters: 12 },
      expect.objectContaining({ onSettled: expect.any(Function) }),
    );
  });

  it("keeps the live map usable and marks background sharing for recovery after a transient network failure", async () => {
    render(<TouristDashboard />);
    act(() => { locationCallbacks[0]({ latitude: 19.0492, longitude: 72.8611, accuracyMeters: 12 }); });

    const options = locationMutationOptions[0];
    expect(options.meta).toMatchObject({ safevoyageBackgroundLocation: true });
    expect(options.retry?.(0, new Error("NetworkError when attempting to fetch resource."))).toBe(true);
    expect(options.retry?.(1, new Error("NetworkError when attempting to fetch resource."))).toBe(false);
    expect(options.retry?.(0, new Error("Forbidden"))).toBe(false);

    act(() => { options.onError?.(new Error("NetworkError when attempting to fetch resource.")); });

    await waitFor(() => expect(screen.getByText(/Secure sharing will retry/)).not.toBeNull());
    expect(safetyMapProps.at(-1)).toMatchObject({ center: { lat: 19.0492, lng: 72.8611 }, tracking: true, gpsStatus: "live" });
    expect(toastInfo).not.toHaveBeenCalled();
  });
});
