import { describe, expect, it, beforeEach, vi } from "vitest";
import type { TrpcContext } from "./_core/context";

const mocks = vi.hoisted(() => ({
  createIncidentReport: vi.fn(),
  createNotification: vi.fn(),
  getAdminIds: vi.fn(),
  getTouristFullProfile: vi.fn(),
  listIncidentResponseUpdates: vi.fn(),
  respondToIncident: vi.fn(),
}));

vi.mock("./db", () => ({
  createIncidentReport: mocks.createIncidentReport,
  createNotification: mocks.createNotification,
  getAdminIds: mocks.getAdminIds,
  getTouristFullProfile: mocks.getTouristFullProfile,
  listIncidentResponseUpdates: mocks.listIncidentResponseUpdates,
  respondToIncident: mocks.respondToIncident,
}));

import { appRouter } from "./routers";

function contextFor(role: "user" | "admin"): TrpcContext {
  return {
    user: {
      id: role === "admin" ? 9 : 4,
      openId: `${role}-open-id`,
      name: role === "admin" ? "Authority Desk" : "Aarav Tourist",
      email: `${role}@safevoyage.test`,
      loginMethod: "manus",
      role,
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    },
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
  } as TrpcContext;
}

describe("calamity reporting and response workflow", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.createIncidentReport.mockResolvedValue({ id: 41, userId: 4, responseStage: "reported" });
    mocks.getAdminIds.mockResolvedValue([9, 12]);
    mocks.createNotification.mockResolvedValue(undefined);
    mocks.respondToIncident.mockResolvedValue({ id: 41, userId: 4, responseStage: "assigned", responderTeam: "Hill Response Unit" });
    mocks.getTouristFullProfile.mockResolvedValue({ user: { id: 4, name: "Aarav Tourist" }, profile: { bloodGroup: "O+" }, contacts: [] });
    mocks.listIncidentResponseUpdates.mockResolvedValue([]);
  });

  it("lets a tourist submit a categorized calamity report and notifies the authority desk", async () => {
    const caller = appRouter.createCaller(contextFor("user"));
    const input = { title: "Landslide blocks mountain approach", description: "Fresh debris has fully blocked the marked road near the east approach.", category: "landslide" as const, severity: "high" as const, latitude: 30.3165, longitude: 78.0322, locationLabel: "East approach road" };

    await expect(caller.tourist.createIncidentReport(input)).resolves.toMatchObject({ id: 41, responseStage: "reported" });
    expect(mocks.createIncidentReport).toHaveBeenCalledWith(4, input);
    expect(mocks.createNotification).toHaveBeenCalledWith([9, 12], expect.objectContaining({ title: "New high calamity report" }));
  });

  it("keeps authority response controls protected and notifies the reporting tourist", async () => {
    const response = { incidentReportId: 41, stage: "assigned" as const, responderTeam: "Hill Response Unit", notes: "Road assessment crew has departed." };

    await expect(appRouter.createCaller(contextFor("user")).authority.respondToIncident(response)).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(appRouter.createCaller(contextFor("admin")).authority.respondToIncident(response)).resolves.toMatchObject({ id: 41, responseStage: "assigned" });
    expect(mocks.respondToIncident).toHaveBeenCalledWith(9, 41, response);
    expect(mocks.createNotification).toHaveBeenCalledWith([4], expect.objectContaining({ title: "Response update: assigned" }));
  });

  it("allows only authority accounts to inspect a complete tourist safety profile", async () => {
    await expect(appRouter.createCaller(contextFor("user")).authority.touristProfile({ userId: 4 })).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(appRouter.createCaller(contextFor("admin")).authority.touristProfile({ userId: 4 })).resolves.toMatchObject({ profile: { bloodGroup: "O+" } });
  });
});
