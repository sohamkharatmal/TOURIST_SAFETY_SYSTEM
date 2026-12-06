import { and, desc, eq, inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { createHash, randomUUID } from "node:crypto";
import {
  appNotifications,
  emergencyContacts,
  emergencyContactNotifications,
  geofenceEvents,
  geofences,
  gpsLocations,
  identityLedger,
  incidentEvidence,
  incidentReports,
  incidentResponseUpdates,
  journeys,
  rescueDispatches,
  riskAssessments,
  sosAlerts,
  touristIdentityDocuments,
  touristProfiles,
  users,
  type InsertUser,
} from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;
const hash = (value: string) => createHash("sha256").update(value).digest("hex");

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try { _db = drizzle(process.env.DATABASE_URL); } catch { _db = null; }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) return;
  const values: InsertUser = { openId: user.openId, lastSignedIn: new Date() };
  const updateSet: Record<string, unknown> = { lastSignedIn: new Date() };
  for (const field of ["name", "email", "loginMethod"] as const) {
    if (user[field] !== undefined) { values[field] = user[field] ?? null; updateSet[field] = user[field] ?? null; }
  }
  if (user.role !== undefined) { values.role = user.role; updateSet.role = user.role; }
  else if (user.openId === ENV.ownerOpenId) { values.role = "admin"; updateSet.role = "admin"; }
  await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  return (await db.select().from(users).where(eq(users.openId, openId)).limit(1))[0];
}

export async function ensureTouristProfile(userId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const existing = await db.select().from(touristProfiles).where(eq(touristProfiles.userId, userId)).limit(1);
  if (existing[0]) return existing[0];
  const blockchainId = `SVY-${randomUUID().replace(/-/g, "").slice(0, 18).toUpperCase()}`;
  const verificationHash = hash(`${userId}:${blockchainId}:identity`);
  await db.insert(touristProfiles).values({ userId, blockchainId, verificationHash });
  await db.insert(identityLedger).values({ userId, eventType: "identity_created", reference: blockchainId, recordHash: hash(`${verificationHash}:identity_created`) });
  return (await db.select().from(touristProfiles).where(eq(touristProfiles.userId, userId)).limit(1))[0];
}

export async function updateTouristProfile(userId: number, payload: {
  displayName?: string;
  phone?: string;
  nationality?: string;
  dateOfBirth?: string;
  gender?: string;
  bloodGroup?: string;
  medicalNotes?: string;
  allergies?: string;
  medicalConditions?: string;
  currentMedications?: string;
  mobilityNeeds?: string;
  emergencyMedicalInstructions?: string;
  insuranceProvider?: string;
  insurancePolicyNumber?: string;
  language?: string;
}) {
  const db = await getDb();
  if (!db) return undefined;
  await ensureTouristProfile(userId);
  await db.update(touristProfiles).set(payload).where(eq(touristProfiles.userId, userId));
  return (await db.select().from(touristProfiles).where(eq(touristProfiles.userId, userId)).limit(1))[0];
}

export async function getTouristIdentityDocuments(userId: number) {
  const db = await getDb();
  if (!db) return undefined;
  return (await db.select().from(touristIdentityDocuments).where(eq(touristIdentityDocuments.userId, userId)).limit(1))[0];
}

export async function saveTouristIdentityDocuments(userId: number, payload: {
  photoUrl?: string;
  photoKey?: string;
  photoFileName?: string;
  photoMimeType?: string;
  proofType?: "aadhaar" | "pan" | "passport";
  proofUrl?: string;
  proofKey?: string;
  proofFileName?: string;
  proofMimeType?: string;
}) {
  const db = await getDb();
  if (!db) return undefined;
  const existing = await getTouristIdentityDocuments(userId);
  if (existing) await db.update(touristIdentityDocuments).set(payload).where(eq(touristIdentityDocuments.userId, userId));
  else await db.insert(touristIdentityDocuments).values({ userId, ...payload });
  return getTouristIdentityDocuments(userId);
}

export async function upsertPrimaryEmergencyContact(userId: number, contact: { name: string; phone: string }) {
  const db = await getDb();
  if (!db) return undefined;
  const current = (await db.select().from(emergencyContacts).where(and(eq(emergencyContacts.userId, userId), eq(emergencyContacts.isPrimary, true))).limit(1))[0];
  const values = { name: contact.name.trim(), phone: contact.phone.trim(), relationship: "Emergency contact" };
  if (current) {
    await db.update(emergencyContacts).set(values).where(eq(emergencyContacts.id, current.id));
    return (await db.select().from(emergencyContacts).where(eq(emergencyContacts.id, current.id)).limit(1))[0];
  }
  const ids = await db.insert(emergencyContacts).values({ userId, ...values, isPrimary: true }).$returningId();
  return (await db.select().from(emergencyContacts).where(eq(emergencyContacts.id, ids[0].id)).limit(1))[0];
}

export type TouristRegistration = {
  displayName: string;
  travelerHandle: string;
  phone: string;
  address: string;
  bloodGroup?: string;
  medicalNotes?: string;
  allergies?: string;
  language?: string;
  emergencyContact: {
    name: string;
    relationship: string;
    phone: string;
    email?: string;
  };
};

export async function getTouristRegistrationStatus(userId: number) {
  const profile = await ensureTouristProfile(userId);
  return {
    profile,
    complete: Boolean(profile?.registrationCompletedAt),
    phoneVerified: Boolean(profile?.phoneVerifiedAt),
  };
}

export async function completeTouristRegistration(userId: number, payload: TouristRegistration) {
  const db = await getDb();
  if (!db) return { profile: undefined, handleTaken: false };

  await ensureTouristProfile(userId);
  const travelerHandle = payload.travelerHandle.trim().toLowerCase();
  const existingHandle = await db
    .select({ userId: touristProfiles.userId })
    .from(touristProfiles)
    .where(eq(touristProfiles.travelerHandle, travelerHandle))
    .limit(1);
  if (existingHandle[0] && existingHandle[0].userId !== userId) {
    return { profile: undefined, handleTaken: true };
  }

  const now = new Date();
  await db
    .update(touristProfiles)
    .set({
      displayName: payload.displayName.trim(),
      travelerHandle,
      phone: payload.phone.trim(),
      address: payload.address.trim(),
      bloodGroup: payload.bloodGroup?.trim() || null,
      medicalNotes: payload.medicalNotes?.trim() || null,
      allergies: payload.allergies?.trim() || null,
      language: payload.language?.trim() || "English",
      phoneVerifiedAt: now,
      registrationCompletedAt: now,
    })
    .where(eq(touristProfiles.userId, userId));

  const existingPrimary = await db
    .select({ id: emergencyContacts.id })
    .from(emergencyContacts)
    .where(and(eq(emergencyContacts.userId, userId), eq(emergencyContacts.isPrimary, true)))
    .limit(1);
  const contact = {
    name: payload.emergencyContact.name.trim(),
    relationship: payload.emergencyContact.relationship.trim(),
    phone: payload.emergencyContact.phone.trim(),
    email: payload.emergencyContact.email?.trim() || null,
  };
  if (existingPrimary[0]) {
    await db.update(emergencyContacts).set(contact).where(eq(emergencyContacts.id, existingPrimary[0].id));
  } else {
    await db.insert(emergencyContacts).values({ userId, ...contact, isPrimary: true });
  }

  const profile = (await db.select().from(touristProfiles).where(eq(touristProfiles.userId, userId)).limit(1))[0];
  return { profile, handleTaken: false };
}

export async function getIdentityBundle(userId: number) {
  const db = await getDb();
  if (!db) return { profile: undefined, ledger: [] };
  const profile = await ensureTouristProfile(userId);
  const ledger = await db.select().from(identityLedger).where(eq(identityLedger.userId, userId)).orderBy(desc(identityLedger.createdAt)).limit(12);
  return { profile, ledger };
}

export async function recordVisitLedgerEvent(userId: number, reference: string) {
  const db = await getDb();
  if (!db) return undefined;
  const last = await db.select().from(identityLedger).where(eq(identityLedger.userId, userId)).orderBy(desc(identityLedger.createdAt)).limit(1);
  const previousHash = last[0]?.recordHash;
  const recordHash = hash(`${userId}:${reference}:${previousHash ?? "genesis"}`);
  const ids = await db.insert(identityLedger).values({ userId, eventType: "visit_recorded", reference, previousHash, recordHash }).$returningId();
  return (await db.select().from(identityLedger).where(eq(identityLedger.id, ids[0].id)).limit(1))[0];
}

export async function listEmergencyContacts(userId: number) {
  const db = await getDb();
  return db ? db.select().from(emergencyContacts).where(eq(emergencyContacts.userId, userId)).orderBy(desc(emergencyContacts.isPrimary)) : [];
}

export async function addEmergencyContact(userId: number, contact: { name: string; relationship: string; phone: string; email?: string; isPrimary?: boolean }) {
  const db = await getDb();
  if (!db) return undefined;
  if (contact.isPrimary) await db.update(emergencyContacts).set({ isPrimary: false }).where(eq(emergencyContacts.userId, userId));
  const ids = await db.insert(emergencyContacts).values({ userId, ...contact }).$returningId();
  return (await db.select().from(emergencyContacts).where(eq(emergencyContacts.id, ids[0].id)).limit(1))[0];
}

export async function recordEmergencyContactNotifications(sosAlertId: number, userId: number) {
  const db = await getDb();
  if (!db) return 0;
  const contacts = await listEmergencyContacts(userId);
  if (contacts.length === 0) return 0;
  await db.insert(emergencyContactNotifications).values(contacts.map(contact => ({ sosAlertId, emergencyContactId: contact.id })));
  return contacts.length;
}

export async function listActiveGeofences() {
  const db = await getDb();
  return db ? db.select().from(geofences).where(eq(geofences.active, true)).orderBy(geofences.type, geofences.name) : [];
}

export async function createGeofence(createdById: number, zone: { name: string; type: "safe" | "caution" | "red" | "restricted"; description?: string; latitude: number; longitude: number; radiusMeters: number }) {
  const db = await getDb();
  if (!db) return undefined;
  const ids = await db.insert(geofences).values({ ...zone, createdById }).$returningId();
  return (await db.select().from(geofences).where(eq(geofences.id, ids[0].id)).limit(1))[0];
}

export async function deactivateGeofence(id: number) {
  const db = await getDb();
  if (!db) return false;
  await db.update(geofences).set({ active: false }).where(eq(geofences.id, id));
  return true;
}

export async function recordLocation(userId: number, latitude: number, longitude: number, accuracyMeters?: number) {
  const db = await getDb();
  if (!db) return undefined;
  const ids = await db.insert(gpsLocations).values({ userId, latitude, longitude, accuracyMeters }).$returningId();
  return (await db.select().from(gpsLocations).where(eq(gpsLocations.id, ids[0].id)).limit(1))[0];
}

export async function getLatestLocation(userId: number) {
  const db = await getDb();
  return db ? (await db.select().from(gpsLocations).where(eq(gpsLocations.userId, userId)).orderBy(desc(gpsLocations.capturedAt)).limit(1))[0] : undefined;
}

export async function getRecentGeofenceEvents(userId: number) {
  const db = await getDb();
  return db ? db.select().from(geofenceEvents).where(eq(geofenceEvents.userId, userId)).orderBy(desc(geofenceEvents.createdAt)).limit(80) : [];
}

export async function recordGeofenceEvent(userId: number, geofenceId: number, eventType: "entered" | "exited", latitude: number, longitude: number) {
  const db = await getDb();
  if (!db) return undefined;
  const ids = await db.insert(geofenceEvents).values({ userId, geofenceId, eventType, latitude, longitude }).$returningId();
  return (await db.select().from(geofenceEvents).where(eq(geofenceEvents.id, ids[0].id)).limit(1))[0];
}

export async function createNotification(recipientUserIds: number[], notification: { kind: "sos" | "geofence" | "risk" | "dispatch" | "system"; title: string; content: string; linkedSosAlertId?: number }) {
  const db = await getDb();
  if (!db || recipientUserIds.length === 0) return;
  await db.insert(appNotifications).values(recipientUserIds.map(recipientUserId => ({ recipientUserId, ...notification })));
}

export async function listNotifications(userId: number) {
  const db = await getDb();
  return db ? db.select().from(appNotifications).where(eq(appNotifications.recipientUserId, userId)).orderBy(desc(appNotifications.createdAt)).limit(30) : [];
}

export async function markNotificationRead(userId: number, id: number) {
  const db = await getDb();
  if (!db) return false;
  await db.update(appNotifications).set({ readAt: new Date() }).where(and(eq(appNotifications.id, id), eq(appNotifications.recipientUserId, userId)));
  return true;
}

export async function getAdminIds() {
  const db = await getDb();
  if (!db) return [];
  return (await db.select({ id: users.id }).from(users).where(eq(users.role, "admin"))).map(row => row.id);
}

export async function createSosAlert(userId: number, latitude: number, longitude: number, message?: string) {
  const db = await getDb();
  if (!db) return undefined;
  const ids = await db.insert(sosAlerts).values({ userId, latitude, longitude, message }).$returningId();
  return (await db.select().from(sosAlerts).where(eq(sosAlerts.id, ids[0].id)).limit(1))[0];
}

export async function listSosAlerts(limit = 40) {
  const db = await getDb();
  if (!db) return [];
  return db.select({ alert: sosAlerts, user: users, profile: touristProfiles }).from(sosAlerts).innerJoin(users, eq(sosAlerts.userId, users.id)).leftJoin(touristProfiles, eq(sosAlerts.userId, touristProfiles.userId)).orderBy(desc(sosAlerts.createdAt)).limit(limit);
}

export async function updateSosStatus(id: number, status: "acknowledged" | "dispatched" | "resolved") {
  const db = await getDb();
  if (!db) return false;
  await db.update(sosAlerts).set({ status }).where(eq(sosAlerts.id, id));
  return true;
}

export async function dispatchRescue(authorityId: number, sosAlertId: number, teamName: string, etaMinutes?: number, notes?: string) {
  const db = await getDb();
  if (!db) return undefined;
  const current = await db.select().from(rescueDispatches).where(eq(rescueDispatches.sosAlertId, sosAlertId)).limit(1);
  if (current[0]) return current[0];
  const ids = await db.insert(rescueDispatches).values({ authorityId, sosAlertId, teamName, etaMinutes, notes }).$returningId();
  await updateSosStatus(sosAlertId, "dispatched");
  return (await db.select().from(rescueDispatches).where(eq(rescueDispatches.id, ids[0].id)).limit(1))[0];
}

export async function recordRiskAssessment(userId: number, assessment: { latitude: number; longitude: number; safetyScore: number; threatLevel: "low" | "moderate" | "elevated" | "high"; weatherRisk: string; crowdRisk: string; advisory: string }) {
  const db = await getDb();
  if (!db) return undefined;
  const ids = await db.insert(riskAssessments).values({ userId, ...assessment }).$returningId();
  return (await db.select().from(riskAssessments).where(eq(riskAssessments.id, ids[0].id)).limit(1))[0];
}

export async function getLatestRiskAssessment(userId: number) {
  const db = await getDb();
  return db ? (await db.select().from(riskAssessments).where(eq(riskAssessments.userId, userId)).orderBy(desc(riskAssessments.createdAt)).limit(1))[0] : undefined;
}

export async function listRecentRiskAssessments() {
  const db = await getDb();
  if (!db) return [];
  return db.select({ assessment: riskAssessments, user: users }).from(riskAssessments).innerJoin(users, eq(riskAssessments.userId, users.id)).orderBy(desc(riskAssessments.createdAt)).limit(18);
}

export async function createJourney(userId: number, journey: { startLabel: string; destinationLabel: string; destinationLatitude: number; destinationLongitude: number; plannedStartAt: Date; plannedEndAt?: Date }) {
  const db = await getDb();
  if (!db) return undefined;
  const ids = await db.insert(journeys).values({ userId, ...journey }).$returningId();
  await recordVisitLedgerEvent(userId, `Journey planned: ${journey.destinationLabel}`);
  return (await db.select().from(journeys).where(eq(journeys.id, ids[0].id)).limit(1))[0];
}

export async function listJourneys(userId: number) {
  const db = await getDb();
  return db ? db.select().from(journeys).where(eq(journeys.userId, userId)).orderBy(desc(journeys.plannedStartAt)).limit(20) : [];
}

export type CalamityCategory = "roadblock" | "broken_bridge" | "landslide" | "flood" | "unsafe_route" | "medical" | "other";
export type CalamitySeverity = "low" | "moderate" | "high" | "critical";
export type IncidentResponseStage = "triaged" | "assigned" | "mitigating" | "resolved";

export async function createIncidentReport(userId: number, report: {
  title: string;
  description: string;
  category: CalamityCategory;
  severity: CalamitySeverity;
  latitude?: number;
  longitude?: number;
  locationLabel?: string;
  evidenceImageUrl?: string;
  evidenceImageKey?: string;
  evidence?: Array<{ storageUrl: string; storageKey: string; fileName: string; mimeType: string }>;
}) {
  const db = await getDb();
  if (!db) return undefined;
  const { evidence, ...record } = report;
  const firstImage = evidence?.find(item => item.mimeType.startsWith("image/"));
  const ids = await db.insert(incidentReports).values({
    userId,
    ...record,
    evidenceImageUrl: record.evidenceImageUrl || firstImage?.storageUrl,
    evidenceImageKey: record.evidenceImageKey || firstImage?.storageKey,
  }).$returningId();
  const incidentReportId = ids[0].id;
  if (evidence?.length) await db.insert(incidentEvidence).values(evidence.map(item => ({ incidentReportId, ...item })));
  return (await db.select().from(incidentReports).where(eq(incidentReports.id, incidentReportId)).limit(1))[0];
}

export async function listIncidentReports(forUserId?: number) {
  const db = await getDb();
  if (!db) return [];
  const source = db.select({ report: incidentReports, user: users, profile: touristProfiles }).from(incidentReports).innerJoin(users, eq(incidentReports.userId, users.id)).leftJoin(touristProfiles, eq(incidentReports.userId, touristProfiles.userId));
  const reports = forUserId ? await source.where(eq(incidentReports.userId, forUserId)).orderBy(desc(incidentReports.createdAt)).limit(30) : await source.orderBy(desc(incidentReports.createdAt)).limit(50);
  if (!reports.length) return reports.map(row => ({ ...row, evidence: [] }));
  const evidence = await db.select().from(incidentEvidence).where(inArray(incidentEvidence.incidentReportId, reports.map(row => row.report.id))).orderBy(desc(incidentEvidence.createdAt));
  const byReport = new Map<number, typeof evidence>();
  evidence.forEach(item => byReport.set(item.incidentReportId, [...(byReport.get(item.incidentReportId) || []), item]));
  return reports.map(row => ({ ...row, evidence: byReport.get(row.report.id) || [] }));
}

export async function updateIncidentStatus(id: number, status: "under_review" | "closed") {
  const db = await getDb();
  if (!db) return false;
  await db.update(incidentReports).set({ status }).where(eq(incidentReports.id, id));
  return true;
}

export async function listIncidentResponseUpdates(incidentReportId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select({ update: incidentResponseUpdates, authority: users }).from(incidentResponseUpdates).innerJoin(users, eq(incidentResponseUpdates.authorityId, users.id)).where(eq(incidentResponseUpdates.incidentReportId, incidentReportId)).orderBy(desc(incidentResponseUpdates.createdAt));
}

export async function respondToIncident(authorityId: number, incidentReportId: number, input: { stage: IncidentResponseStage; responderTeam?: string; notes?: string }) {
  const db = await getDb();
  if (!db) return undefined;
  const current = (await db.select().from(incidentReports).where(eq(incidentReports.id, incidentReportId)).limit(1))[0];
  if (!current) return undefined;
  const now = new Date();
  const status = input.stage === "resolved" ? "closed" as const : "under_review" as const;
  await db.update(incidentReports).set({
    status,
    responseStage: input.stage,
    responderTeam: input.responderTeam?.trim() || current.responderTeam,
    responseNotes: input.notes?.trim() || null,
    ...(input.stage === "assigned" && !current.assignedAt ? { assignedAt: now } : {}),
    ...(input.stage === "resolved" ? { resolvedAt: now } : {}),
  }).where(eq(incidentReports.id, incidentReportId));
  await db.insert(incidentResponseUpdates).values({ incidentReportId, authorityId, stage: input.stage, notes: input.notes?.trim() || null });
  return (await db.select().from(incidentReports).where(eq(incidentReports.id, incidentReportId)).limit(1))[0];
}

export async function getTouristFullProfile(userId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const record = (await db.select({ user: users, profile: touristProfiles }).from(users).leftJoin(touristProfiles, eq(users.id, touristProfiles.userId)).where(eq(users.id, userId)).limit(1))[0];
  if (!record) return undefined;
  const [contacts, latestLocation, reports, documents] = await Promise.all([listEmergencyContacts(userId), getLatestLocation(userId), listIncidentReports(userId), getTouristIdentityDocuments(userId)]);
  return { ...record, contacts, latestLocation, reports, documents };
}

export async function listRecentTrackedTourists() {
  const db = await getDb();
  if (!db) return [];
  return db.select({ location: gpsLocations, user: users, profile: touristProfiles }).from(gpsLocations).innerJoin(users, eq(gpsLocations.userId, users.id)).innerJoin(touristProfiles, eq(gpsLocations.userId, touristProfiles.userId)).orderBy(desc(gpsLocations.capturedAt)).limit(120);
}

export async function getAuthoritySummary() {
  const db = await getDb();
  if (!db) return { activeAlerts: 0, openReports: 0, trackedTourists: 0, activeZones: 0 };
  const [alerts, reports, tourists, zones] = await Promise.all([
    db.select({ id: sosAlerts.id }).from(sosAlerts).where(inArray(sosAlerts.status, ["new", "acknowledged", "dispatched"])),
    db.select({ id: incidentReports.id }).from(incidentReports).where(inArray(incidentReports.status, ["submitted", "under_review"])),
    db.select({ id: touristProfiles.userId }).from(touristProfiles),
    db.select({ id: geofences.id }).from(geofences).where(eq(geofences.active, true)),
  ]);
  return { activeAlerts: alerts.length, openReports: reports.length, trackedTourists: tourists.length, activeZones: zones.length };
}
