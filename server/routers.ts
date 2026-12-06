import { COOKIE_NAME } from "@shared/const";
import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { getSessionCookieOptions } from "./_core/cookies";
import { invokeLLM } from "./_core/llm";
import { notifyOwner } from "./_core/notification";
import { sendSosEmergencyEmails } from "./sosEmail";
import { storagePut } from "./storage";
import { systemRouter } from "./_core/systemRouter";
import { adminProcedure, protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { makeRequest, type DirectionsResult } from "./_core/map";
import { selectSafestRoute } from "./routeSafety";
import * as db from "./db";

const coordinates = z.object({ latitude: z.number().min(-90).max(90), longitude: z.number().min(-180).max(180) });
const calamityCategory = z.enum(["roadblock", "broken_bridge", "landslide", "flood", "unsafe_route", "medical", "other"]);
const calamitySeverity = z.enum(["low", "moderate", "high", "critical"]);
const incidentResponseStage = z.enum(["triaged", "assigned", "mitigating", "resolved"]);
const riskAdvisoryOutput = z.object({
  safetyScore: z.number().int().min(0).max(100),
  threatLevel: z.enum(["low", "moderate", "elevated", "high"]),
  weatherRisk: z.string().trim().min(1).max(240),
  crowdRisk: z.string().trim().min(1).max(240),
  advisory: z.string().trim().min(1).max(8000),
});
const touristRegistrationInput = z.object({
  displayName: z.string().trim().min(2).max(120),
  travelerHandle: z.string().trim().toLowerCase().regex(/^[a-z0-9][a-z0-9_-]{2,39}$/),
  phone: z.string().trim().min(7).max(32),
  address: z.string().trim().min(5).max(1000),
  bloodGroup: z.string().trim().max(12).optional(),
  medicalNotes: z.string().trim().max(2000).optional(),
  allergies: z.string().trim().max(600).optional(),
  language: z.string().trim().max(20).optional(),
  otpCode: z.string().trim().length(5),
  emergencyContact: z.object({
    name: z.string().trim().min(2).max(120),
    relationship: z.string().trim().min(2).max(80),
    phone: z.string().trim().min(7).max(32),
    email: z.string().trim().email().optional(),
  }),
});
const distanceMeters = (aLat: number, aLng: number, bLat: number, bLng: number) => {
  const rad = (v: number) => (v * Math.PI) / 180;
  const dLat = rad(bLat - aLat), dLng = rad(bLng - aLng), latA = rad(aLat), latB = rad(bLat);
  const part = Math.sin(dLat / 2) ** 2 + Math.cos(latA) * Math.cos(latB) * Math.sin(dLng / 2) ** 2;
  return 6_371_000 * 2 * Math.atan2(Math.sqrt(part), Math.sqrt(1 - part));
};

const evidenceTypes = {
  "image/jpeg": { extension: "jpg", maxBytes: 3 * 1024 * 1024 },
  "image/png": { extension: "png", maxBytes: 3 * 1024 * 1024 },
  "image/webp": { extension: "webp", maxBytes: 3 * 1024 * 1024 },
  "video/mp4": { extension: "mp4", maxBytes: 15 * 1024 * 1024 },
  "video/webm": { extension: "webm", maxBytes: 15 * 1024 * 1024 },
  "audio/mpeg": { extension: "mp3", maxBytes: 8 * 1024 * 1024 },
  "audio/wav": { extension: "wav", maxBytes: 10 * 1024 * 1024 },
  "audio/ogg": { extension: "ogg", maxBytes: 8 * 1024 * 1024 },
  "audio/webm": { extension: "webm", maxBytes: 8 * 1024 * 1024 },
} as const;

const profilePhotoTypes = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as const;
const identityProofTypes = { ...profilePhotoTypes, "application/pdf": "pdf" } as const;

function parseProfileDocument(dataUrl: string, type: "photo" | "proof") {
  const match = /^data:([a-z]+\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/=\s]+)$/i.exec(dataUrl);
  const typeMap = type === "photo" ? profilePhotoTypes : identityProofTypes;
  const contentType = match?.[1].toLowerCase() as keyof typeof typeMap | undefined;
  const maxBytes = type === "photo" ? 3 * 1024 * 1024 : 5 * 1024 * 1024;
  if (!match || !contentType || !typeMap[contentType]) throw new TRPCError({ code: "BAD_REQUEST", message: type === "photo" ? "Use a JPEG, PNG, or WebP profile photo." : "Use a JPEG, PNG, WebP, or PDF identity proof." });
  const bytes = Buffer.from(match[2].replace(/\s/g, ""), "base64");
  if (!bytes.length || bytes.length > maxBytes) throw new TRPCError({ code: "BAD_REQUEST", message: `${type === "photo" ? "Profile photo" : "Identity proof"} exceeds its secure upload limit.` });
  return { bytes, contentType, extension: typeMap[contentType] };
}

function parseIncidentEvidence(dataUrl: string) {
  const match = /^data:([a-z]+\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/=\s]+)$/i.exec(dataUrl);
  const evidenceType = match?.[1].toLowerCase() as keyof typeof evidenceTypes | undefined;
  if (!match || !evidenceType || !evidenceTypes[evidenceType]) throw new TRPCError({ code: "BAD_REQUEST", message: "Use a JPEG, PNG, WebP, MP4, WebM, MP3, WAV, or OGG evidence file." });
  const bytes = Buffer.from(match[2].replace(/\s/g, ""), "base64");
  if (bytes.length === 0 || bytes.length > evidenceTypes[evidenceType].maxBytes) throw new TRPCError({ code: "BAD_REQUEST", message: `This ${evidenceType.split("/")[0]} evidence file exceeds its secure upload limit.` });
  return { bytes, contentType: evidenceType, extension: evidenceTypes[evidenceType].extension };
}

async function createRiskAdvisory(userId: number, latitude: number, longitude: number) {
  const baseline = { safetyScore: 76, threatLevel: "moderate" as const, weatherRisk: "Stable conditions", crowdRisk: "Moderate activity", advisory: "Stay on marked routes, keep your phone charged, and share your live journey status with an emergency contact." };
  try {
    const response = await invokeLLM({
      messages: [
        { role: "system", content: "You are a conservative tourist safety analyst. Use only the supplied indicators. Do not claim live emergency coverage. Output concise JSON safety guidance." },
        { role: "user", content: `Assess tourist safety at latitude ${latitude.toFixed(5)}, longitude ${longitude.toFixed(5)}. Incident indicator: moderate. Weather: stable. Crowd: moderate.` },
      ],
      response_format: { type: "json_schema", json_schema: { name: "risk", strict: true, schema: { type: "object", properties: { safetyScore: { type: "integer", minimum: 0, maximum: 100 }, threatLevel: { type: "string", enum: ["low", "moderate", "elevated", "high"] }, weatherRisk: { type: "string", maxLength: 240 }, crowdRisk: { type: "string", maxLength: 240 }, advisory: { type: "string", maxLength: 8000 } }, required: ["safetyScore", "threatLevel", "weatherRisk", "crowdRisk", "advisory"], additionalProperties: false } } },
    });
    const content = response.choices[0]?.message.content;
    const candidate = typeof content === "string" ? riskAdvisoryOutput.safeParse(JSON.parse(content)) : undefined;
    const assessment = candidate?.success ? candidate.data : baseline;
    return db.recordRiskAssessment(userId, { latitude, longitude, ...assessment });
  } catch (error) {
    console.warn("[Risk] LLM unavailable; using conservative fallback.", error);
    return db.recordRiskAssessment(userId, { latitude, longitude, ...baseline });
  }
}

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => { ctx.res.clearCookie(COOKIE_NAME, { ...getSessionCookieOptions(ctx.req), maxAge: -1 }); return { success: true } as const; }),
  }),
  session: router({ destination: protectedProcedure.query(({ ctx }) => ({ path: ctx.user.role === "admin" ? "/authority" : "/tourist", role: ctx.user.role })) }),
  tourist: router({
    registrationStatus: protectedProcedure.query(({ ctx }) => {
      if (ctx.user.role !== "user") throw new TRPCError({ code: "FORBIDDEN", message: "Only Tourist accounts can complete a traveler registration." });
      return db.getTouristRegistrationStatus(ctx.user.id);
    }),
    completeRegistration: protectedProcedure.input(touristRegistrationInput).mutation(async ({ ctx, input }) => {
      if (ctx.user.role !== "user") throw new TRPCError({ code: "FORBIDDEN", message: "Only Tourist accounts can complete a traveler registration." });
      if (input.otpCode !== "12345") throw new TRPCError({ code: "BAD_REQUEST", message: "Enter the demo verification code 12345 to continue." });
      const result = await db.completeTouristRegistration(ctx.user.id, input);
      if (result.handleTaken) throw new TRPCError({ code: "CONFLICT", message: "That traveler handle is already in use." });
      return { ...result, verification: "demo" as const };
    }),
    identity: protectedProcedure.query(({ ctx }) => db.getIdentityBundle(ctx.user.id)),
    fullProfile: protectedProcedure.query(({ ctx }) => db.getTouristFullProfile(ctx.user.id)),
    updateProfile: protectedProcedure.input(z.object({
      displayName: z.string().trim().min(2).max(120).optional(), phone: z.string().trim().min(7).max(32).optional(), dateOfBirth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(), gender: z.string().trim().min(1).max(40).optional(), bloodGroup: z.string().trim().min(1).max(12).optional(), medicalNotes: z.string().trim().min(1).max(2000).optional(), language: z.string().max(20).optional(), emergencyContact: z.object({ name: z.string().trim().min(2).max(120), phone: z.string().trim().min(7).max(32) }).optional(), photo: z.object({ fileName: z.string().min(1).max(120), dataUrl: z.string().min(40).max(4_300_000) }).optional(), idProof: z.object({ proofType: z.enum(["aadhaar", "pan", "passport"]), fileName: z.string().min(1).max(120), dataUrl: z.string().min(40).max(7_000_000) }).optional(),
    })).mutation(async ({ ctx, input }) => {
      const { emergencyContact, photo, idProof, ...profileInput } = input;
      const updatesPersonalDetails = [profileInput.displayName, profileInput.phone, profileInput.dateOfBirth, profileInput.gender, profileInput.bloodGroup, profileInput.medicalNotes, emergencyContact].some(value => value !== undefined);
      const existingDocuments = await db.getTouristIdentityDocuments(ctx.user.id);
      if (updatesPersonalDetails && !existingDocuments?.photoUrl && !photo) throw new TRPCError({ code: "BAD_REQUEST", message: "A profile photo is required for personal details." });
      if (updatesPersonalDetails && !existingDocuments?.proofUrl && !idProof) throw new TRPCError({ code: "BAD_REQUEST", message: "An Aadhaar card, PAN card, or passport is required for personal details." });
      const [profile, contact] = await Promise.all([db.updateTouristProfile(ctx.user.id, profileInput), emergencyContact ? db.upsertPrimaryEmergencyContact(ctx.user.id, emergencyContact) : Promise.resolve(undefined)]);
      const documentsPayload: Parameters<typeof db.saveTouristIdentityDocuments>[1] = {};
      if (photo) {
        const parsed = parseProfileDocument(photo.dataUrl, "photo");
        const safeName = photo.fileName.replace(/[^a-zA-Z0-9_-]/g, "-").replace(/-+/g, "-").slice(0, 50) || "profile-photo";
        const stored = await storagePut(`tourist-profile/${ctx.user.id}/photo-${Date.now()}-${safeName}.${parsed.extension}`, parsed.bytes, parsed.contentType);
        Object.assign(documentsPayload, { photoUrl: stored.url, photoKey: stored.key, photoFileName: photo.fileName, photoMimeType: parsed.contentType });
      }
      if (idProof) {
        const parsed = parseProfileDocument(idProof.dataUrl, "proof");
        const safeName = idProof.fileName.replace(/[^a-zA-Z0-9_-]/g, "-").replace(/-+/g, "-").slice(0, 50) || "identity-proof";
        const stored = await storagePut(`tourist-identity/${ctx.user.id}/${idProof.proofType}-${Date.now()}-${safeName}.${parsed.extension}`, parsed.bytes, parsed.contentType);
        Object.assign(documentsPayload, { proofType: idProof.proofType, proofUrl: stored.url, proofKey: stored.key, proofFileName: idProof.fileName, proofMimeType: parsed.contentType });
      }
      const documents = Object.keys(documentsPayload).length ? await db.saveTouristIdentityDocuments(ctx.user.id, documentsPayload) : existingDocuments;
      return { profile, contact, documents };
    }),
    contacts: protectedProcedure.query(({ ctx }) => db.listEmergencyContacts(ctx.user.id)),
    addContact: protectedProcedure.input(z.object({ name: z.string().min(2).max(120), relationship: z.string().min(2).max(80), phone: z.string().min(5).max(32), email: z.string().email().optional(), isPrimary: z.boolean().optional() })).mutation(({ ctx, input }) => db.addEmergencyContact(ctx.user.id, input)),
    geofences: protectedProcedure.query(() => db.listActiveGeofences()),
    routePreview: protectedProcedure.input(z.object({ latitude: z.number().min(-90).max(90), longitude: z.number().min(-180).max(180), startLabel: z.string().trim().min(1).max(240), destination: z.string().trim().min(2).max(240) })).query(async ({ input }) => {
      const origin = input.startLabel.toLowerCase() === "current location" ? `${input.latitude},${input.longitude}` : input.startLabel;
      try {
        const [result, zones] = await Promise.all([makeRequest<DirectionsResult>("/maps/api/directions/json", { origin, destination: input.destination, mode: "driving", alternatives: "true" }), db.listActiveGeofences()]);
        const selected = result.status === "OK" ? selectSafestRoute(result.routes, zones) : null;
        if (!selected?.route.legs?.[0] || !selected.route.overview_polyline?.points) return { status: "unavailable" as const };
        const leg = selected.route.legs[0];
        const redZones = zones.filter(zone => zone.type === "red" || zone.type === "restricted").slice(0, 5).map(zone => ({ id: zone.id, name: zone.name, type: zone.type, latitude: zone.latitude, longitude: zone.longitude, radiusMeters: zone.radiusMeters }));
        return { status: "ready" as const, summary: selected.route.summary, distance: leg.distance?.text || "—", duration: leg.duration?.text || "—", routePolyline: selected.route.overview_polyline.points, selectedAlternative: selected.index + 1, redZones, start: { latitude: input.latitude, longitude: input.longitude }, end: { latitude: leg.end_location.lat, longitude: leg.end_location.lng } };
      } catch (error) { console.warn("[Maps] Route preview unavailable", error); return { status: "unavailable" as const }; }
    }),
    location: protectedProcedure.input(coordinates.extend({ accuracyMeters: z.number().min(0).max(10000).optional() })).mutation(async ({ ctx, input }) => {
      const location = await db.recordLocation(ctx.user.id, input.latitude, input.longitude, input.accuracyMeters);
      const [zones, recent, authorityIds] = await Promise.all([db.listActiveGeofences(), db.getRecentGeofenceEvents(ctx.user.id), db.getAdminIds()]);
      const lastState = new Map<number, boolean>();
      recent.forEach(event => { if (!lastState.has(event.geofenceId)) lastState.set(event.geofenceId, event.eventType === "entered"); });
      const transitions: Array<{ zoneId: number; zoneName: string; zoneType: "safe" | "caution" | "red" | "restricted"; eventType: "entered" | "exited" }> = [];
      for (const zone of zones) {
        const inside = distanceMeters(input.latitude, input.longitude, zone.latitude, zone.longitude) <= zone.radiusMeters;
        if (inside !== (lastState.get(zone.id) ?? false)) {
          const eventType = inside ? "entered" as const : "exited" as const;
          await db.recordGeofenceEvent(ctx.user.id, zone.id, eventType, input.latitude, input.longitude);
          transitions.push({ zoneId: zone.id, zoneName: zone.name, zoneType: zone.type, eventType });
          await db.createNotification([ctx.user.id], { kind: "geofence", title: `${eventType === "entered" ? "Entered" : "Exited"} ${zone.type} zone`, content: `${zone.name}: your location safety status has changed.` });
          await db.createNotification(authorityIds, { kind: "geofence", title: `Geofence ${eventType}: ${zone.name}`, content: `${ctx.user.name || "Tourist"} ${eventType} the ${zone.type} zone.` });
        }
      }
      return { location, transitions };
    }),
    latestLocation: protectedProcedure.query(async ({ ctx }) => (await db.getLatestLocation(ctx.user.id)) ?? null),
    sos: protectedProcedure.input(coordinates.extend({ message: z.string().max(700).optional() })).mutation(async ({ ctx, input }) => {
      const [alert, adminIds] = await Promise.all([db.createSosAlert(ctx.user.id, input.latitude, input.longitude, input.message), db.getAdminIds()]);
      if (!alert) throw new Error("SOS alert could not be created");
      const mapLink = `https://maps.google.com/?q=${input.latitude},${input.longitude}`;
      await db.createNotification(adminIds, { kind: "sos", title: "New SOS emergency alert", content: `${ctx.user.name || "Tourist"} requested urgent help. Location: ${mapLink}`, linkedSosAlertId: alert.id });
      const [queuedEmergencyContactNotifications, contacts] = await Promise.all([db.recordEmergencyContactNotifications(alert.id, ctx.user.id), db.listEmergencyContacts(ctx.user.id)]);
      const email = await sendSosEmergencyEmails({ contacts, touristName: ctx.user.name || "A SafeVoyage tourist", latitude: input.latitude, longitude: input.longitude, timestamp: new Date(), message: input.message });
      void notifyOwner({ title: "SOS emergency alert", content: `${ctx.user.name || "A tourist"} triggered SOS. Location: ${mapLink}` });
      return { alert, emailDelivery: email.status, emailRecipients: email.recipients, queuedEmergencyContactNotifications };
    }),
    latestRisk: protectedProcedure.query(async ({ ctx }) => (await db.getLatestRiskAssessment(ctx.user.id)) ?? null),
    analyzeRisk: protectedProcedure.input(coordinates).mutation(({ ctx, input }) => createRiskAdvisory(ctx.user.id, input.latitude, input.longitude)),
    weather: protectedProcedure.input(coordinates.extend({ travelDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) })).query(async ({ input }) => {
      const fallback = { available: false, source: "forecast_unavailable" as const, travelDate: input.travelDate, temperatureMinC: null, temperatureMaxC: null, precipitationProbability: null, windGustKph: null, weatherCode: null, safetyStatus: "unavailable" as const, guidance: "Live forecasts are normally available only for upcoming dates. Recheck conditions close to departure." };
      try {
        const params = new URLSearchParams({
          latitude: String(input.latitude), longitude: String(input.longitude), timezone: "auto", start_date: input.travelDate, end_date: input.travelDate,
          daily: "temperature_2m_min,temperature_2m_max,precipitation_probability_max,wind_gusts_10m_max,weather_code",
        });
        const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`);
        if (!response.ok) return fallback;
        const data = await response.json() as { daily?: { temperature_2m_min?: number[]; temperature_2m_max?: number[]; precipitation_probability_max?: number[]; wind_gusts_10m_max?: number[]; weather_code?: number[] } };
        const rainChance = data.daily?.precipitation_probability_max?.[0] ?? null;
        const gust = data.daily?.wind_gusts_10m_max?.[0] ?? null;
        if (rainChance === null || gust === null) return fallback;
        const safetyStatus = rainChance >= 70 || gust >= 65 ? "high_risk" as const : rainChance >= 40 || gust >= 40 ? "caution" as const : "clear" as const;
        const guidance = safetyStatus === "high_risk" ? "Severe-weather indicators detected. Consider postponing exposed travel and follow local authority advice." : safetyStatus === "caution" ? "Weather may affect travel. Use established routes, allow extra time, and keep offline maps available." : "Forecast conditions are comparatively favorable; still monitor local updates before departure.";
        return { available: true, source: "open_meteo" as const, travelDate: input.travelDate, temperatureMinC: data.daily?.temperature_2m_min?.[0] ?? null, temperatureMaxC: data.daily?.temperature_2m_max?.[0] ?? null, precipitationProbability: rainChance, windGustKph: gust, weatherCode: data.daily?.weather_code?.[0] ?? null, safetyStatus, guidance };
      } catch {
        return fallback;
      }
    }),
    journeys: protectedProcedure.query(({ ctx }) => db.listJourneys(ctx.user.id)),
    createJourney: protectedProcedure.input(z.object({ startLabel: z.string().min(2).max(160), destinationLabel: z.string().min(2).max(160), destinationLatitude: z.number().min(-90).max(90), destinationLongitude: z.number().min(-180).max(180), plannedStartAt: z.date(), plannedEndAt: z.date().optional() })).mutation(({ ctx, input }) => db.createJourney(ctx.user.id, input)),
    uploadIncidentEvidence: protectedProcedure.input(z.object({ fileName: z.string().min(1).max(120), dataUrl: z.string().min(40).max(22_000_000) })).mutation(async ({ ctx, input }) => {
      const evidence = parseIncidentEvidence(input.dataUrl);
      const safeName = input.fileName.replace(/[^a-zA-Z0-9_-]/g, "-").replace(/-+/g, "-").slice(0, 50) || "evidence";
      return { ...(await storagePut(`incident-evidence/${ctx.user.id}/${Date.now()}-${safeName}.${evidence.extension}`, evidence.bytes, evidence.contentType)), fileName: input.fileName, mimeType: evidence.contentType };
    }),
    incidentReports: protectedProcedure.query(({ ctx }) => db.listIncidentReports(ctx.user.id)),
    createIncidentReport: protectedProcedure.input(z.object({ title: z.string().min(4).max(180), description: z.string().min(10).max(5000), category: calamityCategory, severity: calamitySeverity, latitude: z.number().min(-90).max(90).optional(), longitude: z.number().min(-180).max(180).optional(), locationLabel: z.string().max(240).optional(), evidenceImageUrl: z.string().max(500).optional(), evidenceImageKey: z.string().max(320).optional(), evidence: z.array(z.object({ storageUrl: z.string().max(500), storageKey: z.string().max(320), fileName: z.string().min(1).max(160), mimeType: z.string().regex(/^(image|video|audio)\//) })).max(3).optional() })).mutation(async ({ ctx, input }) => {
      const report = await db.createIncidentReport(ctx.user.id, input);
      const adminIds = await db.getAdminIds();
      await db.createNotification(adminIds, { kind: "system", title: `New ${input.severity} calamity report`, content: `${ctx.user.name || "A tourist"} reported ${input.category.replace(/_/g, " ")}${input.locationLabel ? ` near ${input.locationLabel}` : ""}.` });
      return report;
    }),
    notifications: protectedProcedure.query(({ ctx }) => db.listNotifications(ctx.user.id)),
    markNotificationRead: protectedProcedure.input(z.object({ id: z.number().int().positive() })).mutation(({ ctx, input }) => db.markNotificationRead(ctx.user.id, input.id)),
  }),
  authority: router({
    summary: adminProcedure.query(() => db.getAuthoritySummary()),
    sosAlerts: adminProcedure.query(() => db.listSosAlerts()),
    acknowledgeSos: adminProcedure.input(z.object({ id: z.number().int().positive() })).mutation(async ({ input }) => ({ success: await db.updateSosStatus(input.id, "acknowledged") })),
    dispatchRescue: adminProcedure.input(z.object({ sosAlertId: z.number().int().positive(), teamName: z.string().min(2).max(120), etaMinutes: z.number().int().min(1).max(600).optional(), notes: z.string().max(1000).optional() })).mutation(async ({ ctx, input }) => {
      const dispatch = await db.dispatchRescue(ctx.user.id, input.sosAlertId, input.teamName, input.etaMinutes, input.notes);
      const alert = (await db.listSosAlerts(100)).find(row => row.alert.id === input.sosAlertId);
      if (alert) await db.createNotification([alert.alert.userId], { kind: "dispatch", title: "Rescue dispatch approved", content: `${input.teamName} has been assigned to your SOS incident.`, linkedSosAlertId: input.sosAlertId });
      return dispatch;
    }),
    resolveSos: adminProcedure.input(z.object({ id: z.number().int().positive() })).mutation(({ input }) => db.updateSosStatus(input.id, "resolved")),
    liveTourists: adminProcedure.query(() => db.listRecentTrackedTourists()),
    riskFeed: adminProcedure.query(() => db.listRecentRiskAssessments()),
    geofences: adminProcedure.query(() => db.listActiveGeofences()),
    createGeofence: adminProcedure.input(z.object({ name: z.string().min(3).max(120), type: z.enum(["safe", "caution", "red", "restricted"]), description: z.string().max(500).optional(), latitude: z.number().min(-90).max(90), longitude: z.number().min(-180).max(180), radiusMeters: z.number().int().min(20).max(100000) })).mutation(({ ctx, input }) => db.createGeofence(ctx.user.id, input)),
    deactivateGeofence: adminProcedure.input(z.object({ id: z.number().int().positive() })).mutation(({ input }) => db.deactivateGeofence(input.id)),
    incidentReports: adminProcedure.query(() => db.listIncidentReports()),
    updateIncidentStatus: adminProcedure.input(z.object({ id: z.number().int().positive(), status: z.enum(["under_review", "closed"]) })).mutation(({ input }) => db.updateIncidentStatus(input.id, input.status)),
    touristProfile: adminProcedure.input(z.object({ userId: z.number().int().positive() })).query(({ input }) => db.getTouristFullProfile(input.userId)),
    incidentResponseUpdates: adminProcedure.input(z.object({ incidentReportId: z.number().int().positive() })).query(({ input }) => db.listIncidentResponseUpdates(input.incidentReportId)),
    respondToIncident: adminProcedure.input(z.object({ incidentReportId: z.number().int().positive(), stage: incidentResponseStage, responderTeam: z.string().max(120).optional(), notes: z.string().max(2000).optional() })).mutation(async ({ ctx, input }) => {
      const report = await db.respondToIncident(ctx.user.id, input.incidentReportId, input);
      if (!report) throw new TRPCError({ code: "NOT_FOUND", message: "The calamity report could not be found." });
      await db.createNotification([report.userId], { kind: "system", title: `Response update: ${input.stage.replace(/_/g, " ")}`, content: input.responderTeam ? `${input.responderTeam} is handling your report.` : "The authority desk updated the response to your report." });
      return report;
    }),
  }),
});

export type AppRouter = typeof appRouter;
