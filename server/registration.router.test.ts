import { beforeEach, describe, expect, it, vi } from "vitest";
import type { TrpcContext } from "./_core/context";

const mocks = vi.hoisted(() => ({
  getTouristRegistrationStatus: vi.fn(),
  completeTouristRegistration: vi.fn(),
}));

vi.mock("./db", () => ({
  getTouristRegistrationStatus: mocks.getTouristRegistrationStatus,
  completeTouristRegistration: mocks.completeTouristRegistration,
}));
vi.mock("./_core/llm", () => ({ invokeLLM: vi.fn() }));
vi.mock("./_core/notification", () => ({ notifyOwner: vi.fn() }));
vi.mock("./sosEmail", () => ({ sendSosEmergencyEmails: vi.fn() }));

import { appRouter } from "./routers";

const contextFor = (role: "user" | "admin"): TrpcContext => ({
  user: {
    id: role === "user" ? 44 : 1,
    openId: `${role}-registration-test`,
    name: role === "user" ? "Aarav Tourist" : "Authority Desk",
    email: `${role}@safevoyage.test`,
    loginMethod: "manus",
    role,
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  },
  req: { protocol: "https", headers: {} } as TrpcContext["req"],
  res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
}) as TrpcContext;

const registration = {
  displayName: "Aarav Mehta",
  travelerHandle: "aarav_travels",
  phone: "+91 98765 43210",
  address: "Pune, Maharashtra, India",
  bloodGroup: "O+",
  medicalNotes: "None",
  allergies: "None",
  language: "English",
  otpCode: "12345",
  emergencyContact: { name: "Mira Mehta", relationship: "Parent", phone: "+91 90000 00000", email: "mira@example.test" },
};

describe("Tourist registration protection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getTouristRegistrationStatus.mockResolvedValue({ complete: false, profile: null });
    mocks.completeTouristRegistration.mockResolvedValue({ profile: { id: 19 }, emergencyContact: { id: 21 }, handleTaken: false });
  });

  it("requires the labelled demo code before persisting a traveler safety profile", async () => {
    const caller = appRouter.createCaller(contextFor("user"));
    await expect(caller.tourist.completeRegistration({ ...registration, otpCode: "00000" })).rejects.toMatchObject({ code: "BAD_REQUEST" });
    expect(mocks.completeTouristRegistration).not.toHaveBeenCalled();

    await expect(caller.tourist.completeRegistration(registration)).resolves.toMatchObject({ verification: "demo", handleTaken: false });
    expect(mocks.completeTouristRegistration).toHaveBeenCalledWith(44, registration);
  });

  it("keeps traveler registration unavailable to Authority accounts", async () => {
    const authority = appRouter.createCaller(contextFor("admin"));
    await expect(authority.tourist.registrationStatus()).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(authority.tourist.completeRegistration(registration)).rejects.toMatchObject({ code: "FORBIDDEN" });
  });
});
