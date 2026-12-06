// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

const navigate = vi.fn();
const submitRegistration = vi.fn();
const registrationCallbacks: { onSuccess?: () => void } = {};
const getRegistrationSuccessCallback = (): (() => void) | undefined => registrationCallbacks.onSuccess;

vi.mock("@/_core/hooks/useAuth", () => ({
  useAuth: () => ({
    loading: false,
    user: { id: 44, name: "Aarav Tourist", role: "user" },
  }),
}));

vi.mock("@/lib/trpc", () => ({
  trpc: {
    tourist: {
      registrationStatus: { useQuery: () => ({ data: { complete: false, profile: null } }) },
      completeRegistration: { useMutation: (options: { onSuccess?: () => void }) => {
        registrationCallbacks.onSuccess = options.onSuccess;
        return { mutate: submitRegistration, isPending: false };
      } },
    },
  },
}));

vi.mock("wouter", () => ({ useLocation: () => ["/register", navigate] }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import TouristRegistration from "./TouristRegistration";

describe("Tourist registration safety profile", () => {
  afterEach(() => cleanup());

  it("presents the required profile, medical, emergency, language, and demo-verification controls", () => {
    render(<TouristRegistration />);

    expect(screen.getByRole("heading", { name: "Traveler safety profile" })).toBeTruthy();
    expect(screen.getByPlaceholderText("Your preferred full name")).toBeTruthy();
    expect(screen.getByPlaceholderText("for example, arya_travels")).toBeTruthy();
    expect(screen.getAllByPlaceholderText("+91 00000 00000")).toHaveLength(2);
    expect(screen.getByPlaceholderText("Area, city, state, country")).toBeTruthy();
    expect(screen.getByPlaceholderText("For example, O+")).toBeTruthy();
    expect(screen.getByPlaceholderText(/Conditions, medication/)).toBeTruthy();
    expect(screen.getByPlaceholderText(/Food, medicines/)).toBeTruthy();
    expect(screen.getByPlaceholderText("Full name")).toBeTruthy();
    expect(screen.getByText("Demo verification for this prototype")).toBeTruthy();
    expect(screen.getByText("12345")).toBeTruthy();
  });

  it("submits a verified safety profile and hands the Tourist back to their dashboard after success", () => {
    navigate.mockClear();
    submitRegistration.mockClear();
    delete registrationCallbacks.onSuccess;
    render(<TouristRegistration />);

    fireEvent.change(screen.getByPlaceholderText("Your preferred full name"), { target: { value: "Aarav Mehta" } });
    fireEvent.change(screen.getByPlaceholderText("for example, arya_travels"), { target: { value: "aarav_travels" } });
    fireEvent.change(screen.getAllByPlaceholderText("+91 00000 00000")[0], { target: { value: "+91 98765 43210" } });
    fireEvent.change(screen.getByPlaceholderText("12345"), { target: { value: "12345" } });
    fireEvent.change(screen.getByPlaceholderText("Area, city, state, country"), { target: { value: "Pune, Maharashtra, India" } });
    fireEvent.change(screen.getByPlaceholderText("Full name"), { target: { value: "Mira Mehta" } });
    fireEvent.change(screen.getByPlaceholderText("Parent, friend, spouse…"), { target: { value: "Parent" } });
    fireEvent.change(screen.getAllByPlaceholderText("+91 00000 00000")[1], { target: { value: "+91 90000 00000" } });
    fireEvent.submit(screen.getByRole("button", { name: "Complete traveler registration" }).closest("form")!);

    expect(submitRegistration).toHaveBeenCalledWith(expect.objectContaining({
      displayName: "Aarav Mehta",
      travelerHandle: "aarav_travels",
      otpCode: "12345",
      emergencyContact: expect.objectContaining({ phone: "+91 90000 00000" }),
    }));

    const onRegistrationSuccess = getRegistrationSuccessCallback();
    if (!onRegistrationSuccess) throw new Error("Expected registration success callback");
    onRegistrationSuccess();
    expect(navigate).toHaveBeenCalledWith("/tourist", { replace: true });
  });
});
