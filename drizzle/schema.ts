import {
  boolean,
  double,
  index,
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/mysql-core";

/** Core authenticated users. The role determines the single-entry dashboard destination. */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

/** Sensitive profile facts are held separately from identity credentials. */
export const touristProfiles = mysqlTable(
  "touristProfiles",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").notNull(),
    displayName: varchar("displayName", { length: 120 }),
    travelerHandle: varchar("travelerHandle", { length: 40 }),
    phone: varchar("phone", { length: 32 }),
    address: text("address"),
    nationality: varchar("nationality", { length: 80 }),
    dateOfBirth: varchar("dateOfBirth", { length: 10 }),
    gender: varchar("gender", { length: 40 }),
    bloodGroup: varchar("bloodGroup", { length: 12 }),
    medicalNotes: text("medicalNotes"),
    allergies: text("allergies"),
    medicalConditions: text("medicalConditions"),
    currentMedications: text("currentMedications"),
    mobilityNeeds: text("mobilityNeeds"),
    emergencyMedicalInstructions: text("emergencyMedicalInstructions"),
    insuranceProvider: varchar("insuranceProvider", { length: 120 }),
    insurancePolicyNumber: varchar("insurancePolicyNumber", { length: 100 }),
    language: varchar("language", { length: 20 }).default("English").notNull(),
    photoUrl: text("photoUrl"),
    blockchainId: varchar("blockchainId", { length: 96 }).notNull(),
    verificationHash: varchar("verificationHash", { length: 128 }).notNull(),
    verifiedAt: timestamp("verifiedAt").defaultNow().notNull(),
    phoneVerifiedAt: timestamp("phoneVerifiedAt"),
    registrationCompletedAt: timestamp("registrationCompletedAt"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [
    uniqueIndex("touristProfiles_userId_unique").on(table.userId),
    uniqueIndex("touristProfiles_travelerHandle_unique").on(table.travelerHandle),
    uniqueIndex("touristProfiles_blockchainId_unique").on(table.blockchainId),
  ]
);

/** Private file references for Tourist-owned identity documents. These are intentionally separate from authority-monitoring profile joins. */
export const touristIdentityDocuments = mysqlTable(
  "touristIdentityDocuments",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").notNull(),
    photoUrl: text("photoUrl"),
    photoKey: varchar("photoKey", { length: 320 }),
    photoFileName: varchar("photoFileName", { length: 160 }),
    photoMimeType: varchar("photoMimeType", { length: 100 }),
    proofType: mysqlEnum("proofType", ["aadhaar", "pan", "passport"]),
    proofUrl: text("proofUrl"),
    proofKey: varchar("proofKey", { length: 320 }),
    proofFileName: varchar("proofFileName", { length: 160 }),
    proofMimeType: varchar("proofMimeType", { length: 100 }),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [uniqueIndex("touristIdentityDocuments_userId_unique").on(table.userId)]
);

/** Append-only ledger entries make verification history tamper-evident at the application layer. */
export const identityLedger = mysqlTable(
  "identityLedger",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").notNull(),
    eventType: mysqlEnum("eventType", ["identity_created", "visit_recorded"]).notNull(),
    reference: varchar("reference", { length: 160 }).notNull(),
    previousHash: varchar("previousHash", { length: 128 }),
    recordHash: varchar("recordHash", { length: 128 }).notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => [index("identityLedger_userId_createdAt_idx").on(table.userId, table.createdAt)]
);

export const emergencyContacts = mysqlTable(
  "emergencyContacts",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").notNull(),
    name: varchar("name", { length: 120 }).notNull(),
    relationship: varchar("relationship", { length: 80 }).notNull(),
    phone: varchar("phone", { length: 32 }).notNull(),
    email: varchar("email", { length: 320 }),
    isPrimary: boolean("isPrimary").default(false).notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => [index("emergencyContacts_userId_idx").on(table.userId)]
);

/** Records each intended emergency-contact delivery without exposing contact data to authorities. */
export const emergencyContactNotifications = mysqlTable(
  "emergencyContactNotifications",
  {
    id: int("id").autoincrement().primaryKey(),
    sosAlertId: int("sosAlertId").notNull(),
    emergencyContactId: int("emergencyContactId").notNull(),
    channel: mysqlEnum("channel", ["email"]).default("email").notNull(),
    status: mysqlEnum("status", ["configuration_required", "sent", "failed"]).default("configuration_required").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => [index("emergencyContactNotifications_sosAlertId_idx").on(table.sosAlertId)]
);

export const geofences = mysqlTable(
  "geofences",
  {
    id: int("id").autoincrement().primaryKey(),
    name: varchar("name", { length: 120 }).notNull(),
    type: mysqlEnum("type", ["safe", "caution", "red", "restricted"]).notNull(),
    description: text("description"),
    latitude: double("latitude").notNull(),
    longitude: double("longitude").notNull(),
    radiusMeters: int("radiusMeters").notNull(),
    active: boolean("active").default(true).notNull(),
    createdById: int("createdById").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [index("geofences_active_idx").on(table.active)]
);

/** This is an ordered event stream; the newest sample powers authority monitoring. */
export const gpsLocations = mysqlTable(
  "gpsLocations",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").notNull(),
    latitude: double("latitude").notNull(),
    longitude: double("longitude").notNull(),
    accuracyMeters: double("accuracyMeters"),
    capturedAt: timestamp("capturedAt").defaultNow().notNull(),
  },
  table => [index("gpsLocations_userId_capturedAt_idx").on(table.userId, table.capturedAt)]
);

export const geofenceEvents = mysqlTable(
  "geofenceEvents",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").notNull(),
    geofenceId: int("geofenceId").notNull(),
    eventType: mysqlEnum("eventType", ["entered", "exited"]).notNull(),
    latitude: double("latitude").notNull(),
    longitude: double("longitude").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => [index("geofenceEvents_userId_createdAt_idx").on(table.userId, table.createdAt)]
);

export const journeys = mysqlTable(
  "journeys",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").notNull(),
    startLabel: varchar("startLabel", { length: 160 }).notNull(),
    destinationLabel: varchar("destinationLabel", { length: 160 }).notNull(),
    destinationLatitude: double("destinationLatitude").notNull(),
    destinationLongitude: double("destinationLongitude").notNull(),
    plannedStartAt: timestamp("plannedStartAt").notNull(),
    plannedEndAt: timestamp("plannedEndAt"),
    status: mysqlEnum("status", ["planned", "active", "complete", "cancelled"]).default("planned").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => [index("journeys_userId_status_idx").on(table.userId, table.status)]
);

export const sosAlerts = mysqlTable(
  "sosAlerts",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").notNull(),
    latitude: double("latitude").notNull(),
    longitude: double("longitude").notNull(),
    message: text("message"),
    status: mysqlEnum("status", ["new", "acknowledged", "dispatched", "resolved"]).default("new").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [index("sosAlerts_status_createdAt_idx").on(table.status, table.createdAt)]
);

export const rescueDispatches = mysqlTable(
  "rescueDispatches",
  {
    id: int("id").autoincrement().primaryKey(),
    sosAlertId: int("sosAlertId").notNull(),
    authorityId: int("authorityId").notNull(),
    teamName: varchar("teamName", { length: 120 }).notNull(),
    etaMinutes: int("etaMinutes"),
    notes: text("notes"),
    status: mysqlEnum("status", ["approved", "en_route", "arrived", "closed"]).default("approved").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [uniqueIndex("rescueDispatches_sosAlertId_unique").on(table.sosAlertId)]
);

export const riskAssessments = mysqlTable(
  "riskAssessments",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").notNull(),
    latitude: double("latitude").notNull(),
    longitude: double("longitude").notNull(),
    safetyScore: int("safetyScore").notNull(),
    threatLevel: mysqlEnum("threatLevel", ["low", "moderate", "elevated", "high"]).notNull(),
    weatherRisk: varchar("weatherRisk", { length: 255 }).notNull(),
    crowdRisk: varchar("crowdRisk", { length: 255 }).notNull(),
    advisory: text("advisory").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => [index("riskAssessments_userId_createdAt_idx").on(table.userId, table.createdAt)]
);

export const incidentReports = mysqlTable(
  "incidentReports",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").notNull(),
    title: varchar("title", { length: 180 }).notNull(),
    description: text("description").notNull(),
    category: mysqlEnum("category", ["roadblock", "broken_bridge", "landslide", "flood", "unsafe_route", "medical", "other"]).default("other").notNull(),
    severity: mysqlEnum("severity", ["low", "moderate", "high", "critical"]).default("moderate").notNull(),
    latitude: double("latitude"),
    longitude: double("longitude"),
    locationLabel: varchar("locationLabel", { length: 240 }),
    evidenceImageUrl: text("evidenceImageUrl"),
    evidenceImageKey: varchar("evidenceImageKey", { length: 320 }),
    status: mysqlEnum("status", ["submitted", "under_review", "closed"]).default("submitted").notNull(),
    responseStage: mysqlEnum("responseStage", ["reported", "triaged", "assigned", "mitigating", "resolved"]).default("reported").notNull(),
    responderTeam: varchar("responderTeam", { length: 120 }),
    responseNotes: text("responseNotes"),
    assignedAt: timestamp("assignedAt"),
    resolvedAt: timestamp("resolvedAt"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [index("incidentReports_status_createdAt_idx").on(table.status, table.createdAt)]
);

/** Storage references for authenticated traveler incident evidence. File bytes remain in protected object storage. */
export const incidentEvidence = mysqlTable(
  "incidentEvidence",
  {
    id: int("id").autoincrement().primaryKey(),
    incidentReportId: int("incidentReportId").notNull(),
    storageUrl: text("storageUrl").notNull(),
    storageKey: varchar("storageKey", { length: 320 }).notNull(),
    fileName: varchar("fileName", { length: 160 }).notNull(),
    mimeType: varchar("mimeType", { length: 100 }).notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => [index("incidentEvidence_reportId_createdAt_idx").on(table.incidentReportId, table.createdAt)]
);

/** Authority actions provide a visible, auditable timeline for each tourist-reported calamity. */
export const incidentResponseUpdates = mysqlTable(
  "incidentResponseUpdates",
  {
    id: int("id").autoincrement().primaryKey(),
    incidentReportId: int("incidentReportId").notNull(),
    authorityId: int("authorityId").notNull(),
    stage: mysqlEnum("stage", ["triaged", "assigned", "mitigating", "resolved"]).notNull(),
    notes: text("notes"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => [index("incidentResponseUpdates_incident_createdAt_idx").on(table.incidentReportId, table.createdAt)]
);

export const appNotifications = mysqlTable(
  "appNotifications",
  {
    id: int("id").autoincrement().primaryKey(),
    recipientUserId: int("recipientUserId").notNull(),
    kind: mysqlEnum("kind", ["sos", "geofence", "risk", "dispatch", "system"]).notNull(),
    title: varchar("title", { length: 180 }).notNull(),
    content: text("content").notNull(),
    linkedSosAlertId: int("linkedSosAlertId"),
    readAt: timestamp("readAt"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => [index("appNotifications_recipient_createdAt_idx").on(table.recipientUserId, table.createdAt)]
);

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
