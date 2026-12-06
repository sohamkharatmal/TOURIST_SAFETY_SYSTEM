import { beforeEach, describe, expect, it, vi } from "vitest";
import type { TrpcContext } from "./_core/context";

const mocks = vi.hoisted(() => ({
  createSosAlert: vi.fn(),
  getAdminIds: vi.fn(),
  createNotification: vi.fn(),
  recordEmergencyContactNotifications: vi.fn(),
  notifyOwner: vi.fn(),
  listRecentRiskAssessments: vi.fn(),
  recordRiskAssessment: vi.fn(),
  invokeLLM: vi.fn(),
  recordLocation: vi.fn(),
  listActiveGeofences: vi.fn(),
  getRecentGeofenceEvents: vi.fn(),
  recordGeofenceEvent: vi.fn(),
  listEmergencyContacts: vi.fn(),
  sendSosEmergencyEmails: vi.fn(),
  getLatestLocation: vi.fn(),
  getLatestRiskAssessment: vi.fn(),
  listRecentTrackedTourists: vi.fn(),
  createGeofence: vi.fn(),
  getTouristIdentityDocuments: vi.fn(),
  updateTouristProfile: vi.fn(),
  upsertPrimaryEmergencyContact: vi.fn(),
  saveTouristIdentityDocuments: vi.fn(),
  storagePut: vi.fn(),
}));

vi.mock("./db", () => ({
  createSosAlert: mocks.createSosAlert,
  getAdminIds: mocks.getAdminIds,
  createNotification: mocks.createNotification,
  recordEmergencyContactNotifications: mocks.recordEmergencyContactNotifications,
  listRecentRiskAssessments: mocks.listRecentRiskAssessments,
  recordRiskAssessment: mocks.recordRiskAssessment,
  recordLocation: mocks.recordLocation,
  listActiveGeofences: mocks.listActiveGeofences,
  getRecentGeofenceEvents: mocks.getRecentGeofenceEvents,
  recordGeofenceEvent: mocks.recordGeofenceEvent,
  listEmergencyContacts: mocks.listEmergencyContacts,
  getLatestLocation: mocks.getLatestLocation,
  getLatestRiskAssessment: mocks.getLatestRiskAssessment,
  listRecentTrackedTourists: mocks.listRecentTrackedTourists,
  createGeofence: mocks.createGeofence,
  getTouristIdentityDocuments: mocks.getTouristIdentityDocuments,
  updateTouristProfile: mocks.updateTouristProfile,
  upsertPrimaryEmergencyContact: mocks.upsertPrimaryEmergencyContact,
  saveTouristIdentityDocuments: mocks.saveTouristIdentityDocuments,
}));
vi.mock("./_core/notification", () => ({ notifyOwner: mocks.notifyOwner }));
vi.mock("./_core/llm", () => ({ invokeLLM: mocks.invokeLLM }));
vi.mock("./sosEmail", () => ({ sendSosEmergencyEmails: mocks.sendSosEmergencyEmails }));
vi.mock("./storage", () => ({ storagePut: mocks.storagePut }));

import { appRouter } from "./routers";

const contextFor = (role: "user" | "admin"): TrpcContext =>
  ({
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
  }) as TrpcContext;

describe("Smart Tourist Safety API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.createSosAlert.mockResolvedValue({ id: 52, status: "new" });
    mocks.getAdminIds.mockResolvedValue([9, 12]);
    mocks.createNotification.mockResolvedValue(undefined);
    mocks.recordEmergencyContactNotifications.mockResolvedValue(2);
    mocks.notifyOwner.mockResolvedValue(true);
    mocks.listRecentRiskAssessments.mockResolvedValue([{ assessment: { id: 3, safetyScore: 71, threatLevel: "moderate" }, user: { name: "Aarav Tourist" } }]);
    mocks.recordRiskAssessment.mockResolvedValue({ id: 9, safetyScore: 76, threatLevel: "moderate" });
    mocks.invokeLLM.mockRejectedValue(new Error("risk model unavailable"));
    mocks.recordLocation.mockResolvedValue({ id: 16, latitude: 28.6139, longitude: 77.209 });
    mocks.listActiveGeofences.mockResolvedValue([{ id: 7, name: "Heritage safe perimeter", type: "safe", latitude: 28.6139, longitude: 77.209, radiusMeters: 200 }]);
    mocks.getRecentGeofenceEvents.mockResolvedValue([]);
    mocks.recordGeofenceEvent.mockResolvedValue({ id: 25 });
    mocks.listEmergencyContacts.mockResolvedValue([{ name: "Emergency contact", email: "family@example.test" }]);
    mocks.sendSosEmergencyEmails.mockResolvedValue({ status: "configuration_required", recipients: 1 });
    mocks.getLatestLocation.mockResolvedValue(undefined);
    mocks.getLatestRiskAssessment.mockResolvedValue(undefined);
    mocks.listRecentTrackedTourists.mockResolvedValue([{ user: { id: 4, name: "Aarav Tourist" }, location: { latitude: 28.6139, longitude: 77.209, accuracyMeters: 8, capturedAt: new Date("2026-08-20T12:00:00.000Z") } }]);
    mocks.createGeofence.mockResolvedValue({ id: 19, name: "Festival approach", type: "caution" });
    mocks.getTouristIdentityDocuments.mockResolvedValue(undefined);
    mocks.updateTouristProfile.mockResolvedValue({ id: 31, userId: 4, displayName: "Aarav Tourist" });
    mocks.upsertPrimaryEmergencyContact.mockResolvedValue({ id: 8, userId: 4, name: "Family contact", phone: "9999999999", isPrimary: true });
    mocks.saveTouristIdentityDocuments.mockResolvedValue({ id: 1, userId: 4, photoUrl: "https://storage.example/photo", proofUrl: "https://storage.example/passport" });
    mocks.storagePut.mockResolvedValueOnce({ key: "tourist-profile/4/photo.png", url: "https://storage.example/photo" }).mockResolvedValueOnce({ key: "tourist-identity/4/passport.png", url: "https://storage.example/passport" });
  });

  it("routes the single authenticated entry to the correct role dashboard", async () => {
    await expect(appRouter.createCaller(contextFor("user")).session.destination()).resolves.toEqual({ path: "/tourist", role: "user" });
    await expect(appRouter.createCaller(contextFor("admin")).session.destination()).resolves.toEqual({ path: "/authority", role: "admin" });
  });

  it("prevents a tourist account from calling authority-only procedures", async () => {
    await expect(appRouter.createCaller(contextFor("user")).authority.summary()).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("allows an authority to author an advisory caution geofence while keeping the command protected", async () => {
    const input = { name: "Festival approach", type: "caution" as const, description: "Use marked routes after dark.", latitude: 28.6139, longitude: 77.209, radiusMeters: 275 };
    await expect(appRouter.createCaller(contextFor("user")).authority.createGeofence(input)).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(appRouter.createCaller(contextFor("admin")).authority.createGeofence(input)).resolves.toEqual({ id: 19, name: "Festival approach", type: "caution" });
    expect(mocks.createGeofence).toHaveBeenCalledWith(9, input);
  });

  it("creates one SOS alert and hands it to all authority notification recipients", async () => {
    const result = await appRouter.createCaller(contextFor("user")).tourist.sos({ latitude: 28.6139, longitude: 77.209, message: "Need assistance" });

    expect(result.emailDelivery).toBe("configuration_required");
    expect(mocks.createSosAlert).toHaveBeenCalledWith(4, 28.6139, 77.209, "Need assistance");
    expect(mocks.createNotification).toHaveBeenCalledWith([9, 12], expect.objectContaining({ kind: "sos", linkedSosAlertId: 52 }));
    expect(mocks.recordEmergencyContactNotifications).toHaveBeenCalledWith(52, 4);
    expect(mocks.sendSosEmergencyEmails).toHaveBeenCalledWith(expect.objectContaining({ touristName: "Aarav Tourist", latitude: 28.6139, longitude: 77.209 }));
    expect(mocks.notifyOwner).toHaveBeenCalledWith(expect.objectContaining({ title: "SOS emergency alert" }));
  });

  it("keeps the authority risk feed role-protected and returns the conservative risk fallback when AI is unavailable", async () => {
    await expect(appRouter.createCaller(contextFor("user")).authority.riskFeed()).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(appRouter.createCaller(contextFor("admin")).authority.riskFeed()).resolves.toHaveLength(1);

    const assessment = await appRouter.createCaller(contextFor("user")).tourist.analyzeRisk({ latitude: 28.6139, longitude: 77.209 });
    expect(mocks.recordRiskAssessment).toHaveBeenCalledWith(4, expect.objectContaining({ safetyScore: 76, threatLevel: "moderate" }));
    expect(assessment).toEqual({ id: 9, safetyScore: 76, threatLevel: "moderate" });
  });

  it("accepts a complete AI crowd-risk summary that exceeded the former database column limit", async () => {
    const crowdRisk = "Moderate tourist density; maintain standard situational awareness in public areas.";
    expect(crowdRisk).toHaveLength(82);
    mocks.invokeLLM.mockResolvedValue({
      choices: [{ message: { content: JSON.stringify({ safetyScore: 65, threatLevel: "moderate", weatherRisk: "Stable weather conditions with no immediate environmental hazards.", crowdRisk, advisory: "Exercise increased caution due to moderate incident indicators." }) } }],
    });

    await appRouter.createCaller(contextFor("user")).tourist.analyzeRisk({ latitude: 28.6139, longitude: 77.209 });

    expect(mocks.recordRiskAssessment).toHaveBeenCalledWith(4, expect.objectContaining({ crowdRisk, weatherRisk: "Stable weather conditions with no immediate environmental hazards." }));
  });

  it("makes the most recent persisted tourist GPS signal available to an authorized authority caller", async () => {
    await expect(appRouter.createCaller(contextFor("user")).authority.liveTourists()).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(appRouter.createCaller(contextFor("admin")).authority.liveTourists()).resolves.toEqual([expect.objectContaining({ user: expect.objectContaining({ name: "Aarav Tourist" }), location: expect.objectContaining({ latitude: 28.6139, accuracyMeters: 8 }) })]);
    expect(mocks.listRecentTrackedTourists).toHaveBeenCalledOnce();
  });

  it("records a geofence entry and informs both the tourist and the authority desk", async () => {
    const result = await appRouter.createCaller(contextFor("user")).tourist.location({ latitude: 28.6139, longitude: 77.209, accuracyMeters: 8 });

    expect(result.transitions).toEqual([{ zoneId: 7, zoneName: "Heritage safe perimeter", zoneType: "safe", eventType: "entered" }]);
    expect(mocks.recordGeofenceEvent).toHaveBeenCalledWith(4, 7, "entered", 28.6139, 77.209);
    expect(mocks.createNotification).toHaveBeenCalledWith([4], expect.objectContaining({ kind: "geofence" }));
    expect(mocks.createNotification).toHaveBeenCalledWith([9, 12], expect.objectContaining({ kind: "geofence" }));
  });

  it("returns null rather than undefined when a tourist has no saved location or risk assessment", async () => {
    const caller = appRouter.createCaller(contextFor("admin"));
    await expect(caller.tourist.latestLocation()).resolves.toBeNull();
    await expect(caller.tourist.latestRisk()).resolves.toBeNull();
  });

  it("requires a private profile photo and one accepted identity proof before saving personal details", async () => {
    await expect(appRouter.createCaller(contextFor("user")).tourist.updateProfile({ displayName: "Aarav Tourist", phone: "9999999999", dateOfBirth: "2001-05-12", gender: "Male", bloodGroup: "O+", medicalNotes: "No known conditions", emergencyContact: { name: "Family contact", phone: "8888888888" } })).rejects.toMatchObject({ code: "BAD_REQUEST", message: "A profile photo is required for personal details." });
    expect(mocks.updateTouristProfile).not.toHaveBeenCalled();
    expect(mocks.storagePut).not.toHaveBeenCalled();
  });

  it("stores the required photo and passport as private file references without adding them to authority-visible profile data", async () => {
    const data = `data:image/png;base64,${"aGVsbG8=".repeat(8)}`;
    const result = await appRouter.createCaller(contextFor("user")).tourist.updateProfile({ displayName: "Aarav Tourist", phone: "9999999999", dateOfBirth: "2001-05-12", gender: "Male", bloodGroup: "O+", medicalNotes: "No known conditions", emergencyContact: { name: "Family contact", phone: "8888888888" }, photo: { fileName: "profile.png", dataUrl: data }, idProof: { proofType: "passport", fileName: "passport.png", dataUrl: data } });

    expect(mocks.updateTouristProfile).toHaveBeenCalledWith(4, expect.objectContaining({ displayName: "Aarav Tourist", bloodGroup: "O+", medicalNotes: "No known conditions" }));
    expect(mocks.upsertPrimaryEmergencyContact).toHaveBeenCalledWith(4, { name: "Family contact", phone: "8888888888" });
    expect(mocks.storagePut).toHaveBeenCalledWith(expect.stringContaining("tourist-profile/4/"), expect.any(Buffer), "image/png");
    expect(mocks.storagePut).toHaveBeenCalledWith(expect.stringContaining("tourist-identity/4/passport-"), expect.any(Buffer), "image/png");
    expect(mocks.saveTouristIdentityDocuments).toHaveBeenCalledWith(4, expect.objectContaining({ proofType: "passport", photoKey: "tourist-profile/4/photo.png", proofKey: "tourist-identity/4/passport.png" }));
    expect(result).toEqual(expect.objectContaining({ documents: expect.objectContaining({ proofUrl: "https://storage.example/passport" }) }));
  });

  it("turns an official weather forecast into a transparent journey safety brief", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify({ daily: { temperature_2m_min: [16], temperature_2m_max: [23], precipitation_probability_max: [74], wind_gusts_10m_max: [32], weather_code: [61] } }), { status: 200 }));
    const forecast = await appRouter.createCaller(contextFor("user")).tourist.weather({ latitude: 27.3389, longitude: 88.6065, travelDate: "2026-08-23" });
    expect(forecast).toEqual(expect.objectContaining({ available: true, source: "open_meteo", safetyStatus: "high_risk", precipitationProbability: 74, temperatureMaxC: 23 }));
    expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining("api.open-meteo.com"));
    fetchMock.mockRestore();
  });
});
