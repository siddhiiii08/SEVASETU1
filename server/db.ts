import mongoose from "mongoose";
import type {
  AdminStatus,
  Beneficiary,
  Campaign,
  CollectionCenter,
  Distribution,
  Donation,
  FieldSurvey,
  FieldVisit,
  HelpRequest,
  InventoryItem,
  PortalNotification,
  PublicDonationSummary,
  PublicStats,
  StockMovement,
  TransparencyFeedItem,
  User,
  Village,
  Volunteer,
} from "../src/types/models.ts";
import { isAdminEnvConfigured, sanitizeUser } from "./auth.ts";
import {
  BeneficiaryModel,
  CollectionCenterModel,
  DisasterModel,
  DistributionModel,
  DonationModel,
  FieldSurveyModel,
  FieldVisitModel,
  InventoryModel,
  NotificationModel,
  RequestModel,
  StockMovementModel,
  TaskModel,
  UserModel,
  VillageModel,
  VolunteerModel,
  type ITaskDoc,
} from "./models.ts";

let connectPromise: Promise<boolean> | null = null;
let lastConnectionError = "";
let lastFailureAt = 0;

function sanitizeEnvValue(raw: string | undefined): string {
  if (!raw) return "";
  let v = raw.trim();
  if (
    (v.startsWith('"') && v.endsWith('"') && v.length >= 2) ||
    (v.startsWith("'") && v.endsWith("'") && v.length >= 2)
  ) {
    v = v.slice(1, -1).trim();
  }
  return v;
}

function analyzeMongoUri(rawUri: string | undefined) {
  const trimmed = (rawUri ?? "").trim();
  const hasSurroundingQuotes =
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"));
  const clean = sanitizeEnvValue(rawUri);
  const schemeMatch = clean.match(/^(mongodb(?:\+srv)?):\/\/([^/?#]*)/i);
  const authority = schemeMatch?.[2] ?? "";
  const atMatches = authority.match(/@/g) ?? [];
  const lastAtIdx = authority.lastIndexOf("@");
  const userInfo = lastAtIdx > 0 ? authority.slice(0, lastAtIdx) : "";
  const colonIdx = userInfo.indexOf(":");
  const hasAngleBrackets = /<|>/.test(authority);
  const hasWhitespaceInAuth = /\s/.test(authority);
  const hasMultipleAtSymbols = atMatches.length > 1;
  const hasMissingUserInfo = atMatches.length === 0;
  const hasEmptyUsername = !hasMissingUserInfo && colonIdx === 0;
  const hasEmptyPassword = !hasMissingUserInfo && (colonIdx === -1 || colonIdx === userInfo.length - 1);
  const hasExtraColonInUserInfo =
    !hasMissingUserInfo && colonIdx !== -1 && userInfo.indexOf(":", colonIdx + 1) !== -1;
  const hasAuthSourceParam = /[?&]authSource=/i.test(clean);
  const isSrv = /^mongodb\+srv:\/\//i.test(clean);
  const hasBadPercentEncoding = /%(?![0-9A-Fa-f]{2})/.test(authority);

  const hints: string[] = [];
  if (hasAngleBrackets) {
    hints.push("Remove the < and > angle brackets around your password in MONGODB_URI.");
  }
  if (hasMultipleAtSymbols) {
    hints.push(
      "Your password appears to contain an unencoded '@' character. Replace '@' with '%40'."
    );
  }
  if (hasExtraColonInUserInfo) {
    hints.push(
      "Your password appears to contain an unencoded ':' character. Replace ':' with '%3A'."
    );
  }
  if (hasEmptyUsername || hasEmptyPassword) {
    hints.push("Both username and password must be present in 'username:password@'.");
  }
  if (hasBadPercentEncoding) {
    hints.push("Your password contains an unencoded '%' character. Replace '%' with '%25'.");
  }
  if (hasWhitespaceInAuth) {
    hints.push("Remove any spaces or newlines inside the username/password portion of MONGODB_URI.");
  }
  if (hasMissingUserInfo) {
    hints.push("MONGODB_URI is missing the 'username:password@' credentials section.");
  }
  if (hasSurroundingQuotes) {
    hints.push("Avoid wrapping MONGODB_URI in surrounding quotes inside Secrets.");
  }

  return {
    isSrv,
    hasAngleBrackets,
    hasMultipleAtSymbols,
    hasExtraColonInUserInfo,
    hasEmptyUsername,
    hasEmptyPassword,
    hasBadPercentEncoding,
    hasWhitespaceInAuth,
    hasMissingUserInfo,
    hasSurroundingQuotes,
    hasAuthSourceParam,
    hints,
  };
}

export function isMongoUriConfigured(): boolean {
  const uri = sanitizeEnvValue(process.env.MONGODB_URI);
  return Boolean(uri && (uri.startsWith("mongodb://") || uri.startsWith("mongodb+srv://")));
}

export function getMongoStatus() {
  const configured = isMongoUriConfigured();
  const readyState = mongoose.connection.readyState; // 0=disconnected, 1=connected, 2=connecting, 3=disconnecting
  const connected = readyState === 1;
  const dbName = sanitizeEnvValue(process.env.MONGODB_DB_NAME) || "sevasetu";
  const diagnostics = configured ? analyzeMongoUri(process.env.MONGODB_URI) : null;

  let message = "Connected to MongoDB Atlas.";
  if (!configured) {
    message =
      "MONGODB_URI is not configured. Add your MongoDB Atlas connection string in AI Studio Settings -> Secrets.";
  } else if (!connected) {
    message =
      lastConnectionError ||
      "Unable to reach MongoDB Atlas. Verify your connection string, database user password, and Network Access IP allowlist.";
  }

  return {
    database: "mongodb",
    configured,
    connected,
    readyState,
    dbName,
    message,
    ...(diagnostics && !connected ? { uriChecks: diagnostics } : {}),
  };
}

function formatSafeError(err: unknown, uri: string): string {
  const rawMsg = err instanceof Error ? err.message : "Connection failed";
  const redacted = rawMsg.replace(/mongodb(\+srv)?:\/\/[^\s]+/gi, "[redacted-uri]");
  if (/bad auth|authentication failed/i.test(redacted)) {
    const diag = analyzeMongoUri(uri);
    const hintText =
      diag.hints.length > 0
        ? ` Fix hint: ${diag.hints.join(" ")}`
        : " Verify the Database Access username/password (not your Atlas account login) and URL-encode any special characters in the password.";
    return `MongoDB connection error: ${redacted}.${hintText}`;
  }
  return `MongoDB connection error: ${redacted}`;
}

export async function connectMongoDB(forceRetry = false): Promise<boolean> {
  if (mongoose.connection.readyState === 1) {
    return true;
  }

  const rawUri = process.env.MONGODB_URI;
  const uri = sanitizeEnvValue(rawUri);
  if (!uri || (!uri.startsWith("mongodb://") && !uri.startsWith("mongodb+srv://"))) {
    lastConnectionError =
      "MONGODB_URI is not configured. Set it in AI Studio Settings -> Secrets.";
    return false;
  }

  if (connectPromise) {
    return connectPromise;
  }

  // Avoid hammering Atlas on every parallel API call when auth already failed moments ago
  if (!forceRetry && lastConnectionError && Date.now() - lastFailureAt < 5000) {
    return false;
  }

  const dbName = sanitizeEnvValue(process.env.MONGODB_DB_NAME) || "sevasetu";
  const diag = analyzeMongoUri(rawUri);
  const connectOptions: mongoose.ConnectOptions = {
    dbName,
    serverSelectionTimeoutMS: 10000,
    socketTimeoutMS: 20000,
  };
  // Atlas Database Access users are stored in the 'admin' auth database
  if (diag.isSrv && !diag.hasAuthSourceParam) {
    connectOptions.authSource = "admin";
  }

  connectPromise = mongoose
    .connect(uri, connectOptions)
    .then(async () => {
      lastConnectionError = "";
      lastFailureAt = 0;
      console.log(`[SevaSetu] Connected to MongoDB Atlas (database: ${dbName})`);
      return true;
    })
    .catch((err: unknown) => {
      lastFailureAt = Date.now();
      lastConnectionError = formatSafeError(err, uri);
      console.error(`[SevaSetu] ${lastConnectionError}`);
      return false;
    })
    .finally(() => {
      connectPromise = null;
    });

  return connectPromise;
}

export function isMongoConnected(): boolean {
  return mongoose.connection.readyState === 1;
}

export function mapTaskStatusToDelivery(status: string): Distribution["deliveryStatus"] | null {
  if (status === "Assigned" || status === "Accepted") return "Allocated";
  if (status === "Collected") return "Collected";
  if (status === "In Transit") return "Out for Delivery";
  if (status === "Completed") return "Delivered";
  return null;
}

// ---------- Mappers ----------

function toOptString(v: unknown): string | undefined {
  return v === null || v === undefined ? undefined : String(v);
}

function toNullableString(v: unknown): string | null {
  return v === null || v === undefined ? null : String(v);
}

function toOptNumber(v: unknown): number | undefined {
  return v === null || v === undefined ? undefined : Number(v);
}

export function mapBeneficiary(r: Record<string, unknown>): Beneficiary {
  return {
    _id: String(r._id),
    userId: toNullableString(r.userId),
    beneficiaryName: String(r.beneficiaryName ?? ""),
    beneficiaryType: r.beneficiaryType as Beneficiary["beneficiaryType"],
    address: String(r.address ?? ""),
    contactNumber: String(r.contactNumber ?? ""),
    contactPerson: toOptString(r.contactPerson),
    registrationNumber: toOptString(r.registrationNumber),
    rationCardNumber: toOptString(r.rationCardNumber),
    age: toOptNumber(r.age),
    gender: toOptString(r.gender),
    numberOfPeople: toOptNumber(r.numberOfPeople),
    numberOfChildren: toOptNumber(r.numberOfChildren),
    numberOfElderly: toOptNumber(r.numberOfElderly),
    numberOfStaff: toOptNumber(r.numberOfStaff),
    ageGroups: toOptString(r.ageGroups),
    specialNeeds: toOptString(r.specialNeeds),
    village: toOptString(r.village),
    villageId: toOptString(r.villageId),
    panchayat: toOptString(r.panchayat),
    taluk: toOptString(r.taluk),
    district: toOptString(r.district),
    nearestTown: toOptString(r.nearestTown),
    population: toOptNumber(r.population),
    households: toOptNumber(r.households),
    latitude: toOptNumber(r.latitude),
    longitude: toOptNumber(r.longitude),
    isAssisted: Boolean(r.isAssisted),
    createdByVolunteerId: toNullableString(r.createdByVolunteerId),
  };
}

export function mapVolunteer(r: Record<string, unknown>): Volunteer {
  return {
    _id: String(r._id),
    userId: String(r.userId),
    skills: String(r.skills ?? ""),
    availability: (r.availability as Volunteer["availability"]) || "Anytime",
    assignedTask: Array.isArray(r.assignedTask) ? r.assignedTask.map(String) : [],
  };
}

export function mapVillage(r: Record<string, unknown>): Village {
  return {
    _id: String(r._id),
    name: String(r.name ?? ""),
    panchayat: toOptString(r.panchayat),
    taluk: String(r.taluk ?? ""),
    district: String(r.district ?? ""),
    nearestTown: toOptString(r.nearestTown),
    population: Number(r.population ?? 0),
    households: Number(r.households ?? 0),
    contactPerson: String(r.contactPerson ?? ""),
    phone: String(r.phone ?? ""),
    latitude: Number(r.latitude ?? 15.8497),
    longitude: Number(r.longitude ?? 74.4977),
    lastVisitDate: toNullableString(r.lastVisitDate),
    lastDeliveryDate: toNullableString(r.lastDeliveryDate),
  };
}

export function mapCollectionCenter(r: Record<string, unknown>): CollectionCenter {
  return {
    _id: String(r._id),
    name: String(r.name ?? ""),
    address: String(r.address ?? ""),
    latitude: Number(r.latitude ?? 15.8497),
    longitude: Number(r.longitude ?? 74.4977),
    contactPerson: String(r.contactPerson ?? ""),
    phone: String(r.phone ?? ""),
    openingHours: String(r.openingHours ?? ""),
  };
}

export function mapCampaign(r: Record<string, unknown>): Campaign {
  return {
    _id: String(r._id),
    title: String(r.title ?? ""),
    disasterType: r.disasterType as Campaign["disasterType"],
    area: String(r.area ?? ""),
    latitude: Number(r.latitude ?? 15.8497),
    longitude: Number(r.longitude ?? 74.4977),
    radiusKm: Number(r.radiusKm ?? 15),
    startDate: String(r.startDate ?? ""),
    endDate: String(r.endDate ?? ""),
    description: String(r.description ?? ""),
    urgency: r.urgency as Campaign["urgency"],
    neededItems: Array.isArray(r.neededItems) ? (r.neededItems as Campaign["neededItems"]) : [],
    bannerImage: String(r.bannerImage ?? ""),
    status: (r.status as Campaign["status"]) || "Active",
    emergencyMode: Boolean(r.emergencyMode),
    createdBy: String(r.createdBy ?? "usr_adm_01"),
    volunteersAssigned: Array.isArray(r.volunteersAssigned)
      ? r.volunteersAssigned.map(String)
      : [],
    updates: Array.isArray(r.updates) ? (r.updates as Campaign["updates"]) : [],
  };
}

export function mapInventory(r: Record<string, unknown>): InventoryItem {
  return {
    _id: String(r._id),
    itemName: String(r.itemName ?? ""),
    category: r.category as InventoryItem["category"],
    resourceType: String(r.resourceType ?? ""),
    unit: String(r.unit ?? "units"),
    availableQuantity: Number(r.availableQuantity ?? 0),
    allocatedQuantity: Number(r.allocatedQuantity ?? 0),
    reorderLevel: Number(r.reorderLevel ?? 20),
    lowStockThreshold: Number(r.lowStockThreshold ?? 20),
    expiryDate: toNullableString(r.expiryDate),
    collectionCenterId: String(r.collectionCenterId ?? ""),
    storageLocation: String(r.storageLocation ?? ""),
    campaignId: toNullableString(r.campaignId),
    sourceDonationIds: Array.isArray(r.sourceDonationIds) ? r.sourceDonationIds.map(String) : [],
    lastUpdated: String(r.lastUpdated ?? new Date().toISOString()),
  } as InventoryItem & { sourceDonationIds: string[] };
}

export function mapStockMovement(r: Record<string, unknown>): StockMovement {
  return {
    _id: String(r._id),
    inventoryId: String(r.inventoryId ?? ""),
    type: r.type as StockMovement["type"],
    quantity: Number(r.quantity ?? 0),
    reference: String(r.reference ?? ""),
    campaignId: toNullableString(r.campaignId),
    reason: toOptString(r.reason),
    performedBy: String(r.performedBy ?? ""),
    date: String(r.date ?? ""),
  };
}

export function mapRequest(r: Record<string, unknown>): HelpRequest {
  const tl = (r.timeline as Record<string, unknown> | undefined) || {};
  return {
    _id: String(r._id),
    beneficiaryId: String(r.beneficiaryId ?? ""),
    resourceType: String(r.resourceType ?? ""),
    quantity: Number(r.quantity ?? 1),
    description: String(r.description ?? ""),
    requestDate: String(r.requestDate ?? ""),
    location: String(r.location ?? ""),
    latitude: Number(r.latitude ?? 15.8497),
    longitude: Number(r.longitude ?? 74.4977),
    urgency: (r.urgency as HelpRequest["urgency"]) || "Normal",
    status: (r.status as HelpRequest["status"]) || "Pending",
    campaignId: toNullableString(r.campaignId),
    isPriority: Boolean(r.isPriority),
    voiceInputUsed: Boolean(r.voiceInputUsed),
    rejectionReason: String(r.rejectionReason ?? ""),
    timeline: {
      submitted: toNullableString(tl.submitted),
      verified: toNullableString(tl.verified),
      allocated: toNullableString(tl.allocated),
      outForDelivery: toNullableString(tl.outForDelivery),
      delivered: toNullableString(tl.delivered),
    },
    submittedBy: toOptString(r.submittedBy),
    submittedVia: (r.submittedVia as HelpRequest["submittedVia"]) || "Self",
    peopleToServe: toOptNumber(r.peopleToServe),
    durationDays: toOptNumber(r.durationDays),
    fieldSurveyId: toNullableString(r.fieldSurveyId),
    photos: Array.isArray(r.photos) ? r.photos.map(String) : [],
    situationNotes: toOptString(r.situationNotes),
    situationFlags: Array.isArray(r.situationFlags) ? r.situationFlags.map(String) : [],
    verifiedByVolunteerId: toNullableString(r.verifiedByVolunteerId),
  };
}

export function mapDonation(r: Record<string, unknown>): Donation {
  return {
    _id: String(r._id),
    donorId: String(r.donorId ?? ""),
    donorName: toOptString(r.donorName),
    donorPhone: toOptString(r.donorPhone),
    donorEmail: toOptString(r.donorEmail),
    anonymous: Boolean(r.anonymous),
    campaignId: toNullableString(r.campaignId),
    resourceType: String(r.resourceType ?? ""),
    quantity: Number(r.quantity ?? 0),
    monetaryAmount: Number(r.monetaryAmount ?? 0),
    donationDate: String(r.donationDate ?? ""),
    status: (r.status as Donation["status"]) || "Pending",
    note: String(r.note ?? ""),
    pickupAddress: String(r.pickupAddress ?? ""),
    dropoffType: (r.dropoffType as Donation["dropoffType"]) || "Pickup",
    collectionCenterId: toNullableString(r.collectionCenterId),
    addedToInventory: Boolean(r.addedToInventory),
  };
}

export function mapDistribution(r: Record<string, unknown>): Distribution {
  return {
    _id: String(r._id),
    requestId: String(r.requestId ?? ""),
    volunteerId: String(r.volunteerId ?? ""),
    collectionCenterId: toOptString(r.collectionCenterId),
    resourceType: String(r.resourceType ?? ""),
    quantity: Number(r.quantity ?? 1),
    distributionDate: String(r.distributionDate ?? ""),
    deliveryStatus: (r.deliveryStatus as Distribution["deliveryStatus"]) || "Allocated",
    deliveryPhoto: toNullableString(r.deliveryPhoto),
    beneficiaryConfirmed: Boolean(r.beneficiaryConfirmed),
    confirmationCode: toOptString(r.confirmationCode),
  };
}

export function mapTask(r: Record<string, unknown>) {
  return {
    _id: String(r._id),
    title: String(r.title ?? ""),
    description: String(r.description ?? ""),
    requestId: toNullableString(r.requestId),
    distributionId: toNullableString(r.distributionId),
    volunteerId: String(r.volunteerId ?? ""),
    assignedBy: toNullableString(r.assignedBy),
    collectionCenterId: toNullableString(r.collectionCenterId),
    resourceType: toNullableString(r.resourceType),
    quantity: r.quantity === null || r.quantity === undefined ? null : Number(r.quantity),
    status: String(r.status ?? "Assigned") as ITaskDoc["status"],
    priority: String(r.priority ?? "Normal") as ITaskDoc["priority"],
    dueDate: toNullableString(r.dueDate),
    completedAt: toNullableString(r.completedAt),
    notes: String(r.notes ?? ""),
    deliveryPhoto: toNullableString(r.deliveryPhoto),
    beneficiaryConfirmed: Boolean(r.beneficiaryConfirmed),
    confirmationCode: toNullableString(r.confirmationCode),
  };
}

export function mapNotification(r: Record<string, unknown>): PortalNotification {
  return {
    _id: String(r._id),
    userId: String(r.userId ?? ""),
    title: String(r.title ?? ""),
    message: String(r.message ?? ""),
    type: (r.type as PortalNotification["type"]) || "Pending",
    createdAt: String(r.createdAt ?? ""),
    read: Boolean(r.read),
  };
}

export function mapFieldVisit(r: Record<string, unknown>): FieldVisit {
  return {
    _id: String(r._id),
    villageId: toNullableString(r.villageId),
    beneficiaryId: toNullableString(r.beneficiaryId),
    targetType: (r.targetType as FieldVisit["targetType"]) || "Village",
    targetName: String(r.targetName ?? ""),
    taluk: toOptString(r.taluk),
    district: toOptString(r.district),
    latitude: Number(r.latitude ?? 15.8497),
    longitude: Number(r.longitude ?? 74.4977),
    volunteerId: String(r.volunteerId ?? ""),
    plannedDate: String(r.plannedDate ?? ""),
    completedDate: toNullableString(r.completedDate),
    status: (r.status as FieldVisit["status"]) || "Planned",
    route: String(r.route ?? ""),
    notes: toOptString(r.notes),
  };
}

export function mapFieldSurvey(r: Record<string, unknown>): FieldSurvey {
  return {
    _id: String(r._id),
    visitId: String(r.visitId ?? ""),
    volunteerId: String(r.volunteerId ?? ""),
    villageId: toNullableString(r.villageId),
    beneficiaryId: toNullableString(r.beneficiaryId),
    beneficiaryType: r.beneficiaryType as FieldSurvey["beneficiaryType"],
    beneficiaryName: String(r.beneficiaryName ?? ""),
    villageName: String(r.villageName ?? ""),
    taluk: String(r.taluk ?? ""),
    district: String(r.district ?? ""),
    contactPerson: String(r.contactPerson ?? ""),
    phone: String(r.phone ?? ""),
    households: Array.isArray(r.households) ? (r.households as FieldSurvey["households"]) : [],
    itemsNeeded: Array.isArray(r.itemsNeeded) ? (r.itemsNeeded as FieldSurvey["itemsNeeded"]) : [],
    peopleAffected: Number(r.peopleAffected ?? 1),
    durationDays: Number(r.durationDays ?? 3),
    urgency: (r.urgency as FieldSurvey["urgency"]) || "Normal",
    situationFlags: Array.isArray(r.situationFlags) ? r.situationFlags.map(String) : [],
    notes: String(r.notes ?? ""),
    voiceTranscript: String(r.voiceTranscript ?? ""),
    photos: Array.isArray(r.photos) ? r.photos.map(String) : [],
    latitude: Number(r.latitude ?? 15.8497),
    longitude: Number(r.longitude ?? 74.4977),
    consentGiven: Boolean(r.consentGiven),
    status: (r.status as FieldSurvey["status"]) || "Submitted",
    adminFeedback: toOptString(r.adminFeedback),
    rejectionReason: toOptString(r.rejectionReason),
    createdRequestIds: Array.isArray(r.createdRequestIds) ? r.createdRequestIds.map(String) : [],
    collectedOffline: Boolean(r.collectedOffline),
    createdAt: String(r.createdAt ?? ""),
    syncedAt: toNullableString(r.syncedAt),
  };
}

export async function getAdminStatus(): Promise<AdminStatus> {
  const envConfigured = isAdminEnvConfigured();
  const count = await UserModel.countDocuments({
    role: "Administrator",
    passwordHash: { $ne: null },
  });
  return {
    setupRequired: count === 0,
    envConfigured,
  };
}

function generalizeAreaLabel(location: string): string {
  const parts = location
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length >= 2) {
    return parts.slice(-2).join(", ");
  }
  return parts[0] || "Belagavi District";
}

export async function buildPublicPayload() {
  const [
    campaignRows,
    centerRows,
    totalRequests,
    requestsDelivered,
    totalDonations,
    volRows,
    invTotals,
    donationRows,
    reqRows,
    adminStatus,
  ] = await Promise.all([
    DisasterModel.find().sort({ emergencyMode: -1, startDate: -1 }).lean<Array<Record<string, unknown>>>(),
    CollectionCenterModel.find().sort({ _id: 1 }).lean<Array<Record<string, unknown>>>(),
    RequestModel.countDocuments(),
    RequestModel.countDocuments({ status: "Delivered" }),
    DonationModel.countDocuments(),
    VolunteerModel.find().lean<Array<Record<string, unknown>>>(),
    InventoryModel.aggregate([
      { $group: { _id: null, total: { $sum: "$availableQuantity" } } },
    ]),
    DonationModel.find().sort({ donationDate: -1, _id: -1 }).lean<Array<Record<string, unknown>>>(),
    RequestModel.find()
      .select("_id resourceType quantity urgency status location requestDate campaignId timeline")
      .sort({ requestDate: -1, _id: -1 })
      .lean<Array<Record<string, unknown>>>(),
    getAdminStatus(),
  ]);

  const activeUserIds = new Set(
    (
      await UserModel.find({ active: true }).select("_id").lean<Array<{ _id: string }>>()
    ).map((u) => String(u._id))
  );
  const totalVolunteers = volRows.filter((v) => activeUserIds.has(String(v.userId))).length;

  const campaigns = campaignRows.map(mapCampaign);
  const collectionCenters = centerRows.map(mapCollectionCenter);
  const totalStockUnits = Number((invTotals[0] as { total?: number } | undefined)?.total ?? 0);

  const donorAccountIds = Array.from(
    new Set(donationRows.map((d) => String(d.donorId)).filter((id) => id && id !== "guest_donor"))
  );
  const donorNameMap = new Map<string, string>();
  if (donorAccountIds.length > 0) {
    const donorUsers = await UserModel.find({ _id: { $in: donorAccountIds } })
      .select("_id name")
      .lean<Array<{ _id: string; name: string }>>();
    for (const u of donorUsers) {
      donorNameMap.set(String(u._id), String(u.name));
    }
  }

  const publicStats: PublicStats = {
    totalRequests,
    requestsDelivered,
    totalDonations,
    activeCampaignsCount: campaigns.filter((c) => c.status === "Active").length,
    totalVolunteers,
    totalStockUnits,
  };

  const publicDonations: PublicDonationSummary[] = donationRows.map((d) => {
    const isAnon = Boolean(d.anonymous);
    const displayName = isAnon
      ? "Anonymous Supporter"
      : String(d.donorName || donorNameMap.get(String(d.donorId)) || "Community Donor");
    return {
      _id: String(d._id),
      donorName: displayName,
      anonymous: isAnon,
      campaignId: toNullableString(d.campaignId),
      resourceType: String(d.resourceType ?? ""),
      quantity: Number(d.quantity ?? 0),
      monetaryAmount: Number(d.monetaryAmount ?? 0),
      donationDate: String(d.donationDate ?? ""),
      status: (d.status as Donation["status"]) || "Pending",
      dropoffType: (d.dropoffType as Donation["dropoffType"]) || "Pickup",
    };
  });

  const transparencyFeed: TransparencyFeedItem[] = reqRows.map((r) => {
    const tl = (r.timeline as Record<string, unknown> | undefined) || {};
    return {
      _id: String(r._id),
      resourceType: String(r.resourceType ?? ""),
      quantity: Number(r.quantity ?? 0),
      urgency: (r.urgency as HelpRequest["urgency"]) || "Normal",
      status: (r.status as HelpRequest["status"]) || "Pending",
      areaLabel: generalizeAreaLabel(String(r.location ?? "")),
      requestDate: String(r.requestDate ?? ""),
      campaignId: toNullableString(r.campaignId),
      timeline: {
        submitted: toNullableString(tl.submitted),
        verified: toNullableString(tl.verified),
        allocated: toNullableString(tl.allocated),
        outForDelivery: toNullableString(tl.outForDelivery),
        delivered: toNullableString(tl.delivered),
      },
    };
  });

  return {
    campaigns,
    collectionCenters,
    publicStats,
    publicDonations,
    transparencyFeed,
    adminStatus,
  };
}

export async function buildScopedPortalPayload(authUser: User) {
  const pub = await buildPublicPayload();
  const notifRows = await NotificationModel.find({ userId: authUser._id })
    .sort({ createdAt: -1, _id: -1 })
    .lean<Array<Record<string, unknown>>>();
  const notifications = notifRows.map(mapNotification);

  if (authUser.role === "Administrator") {
    const [
      userRows,
      benRows,
      volRows,
      vilRows,
      invRows,
      movRows,
      reqRows,
      donRows,
      distRows,
      taskRows,
      visitRows,
      surveyRows,
    ] = await Promise.all([
      UserModel.find().select("-passwordHash").sort({ role: 1, name: 1 }).lean<Array<Record<string, unknown>>>(),
      BeneficiaryModel.find().sort({ _id: -1 }).lean<Array<Record<string, unknown>>>(),
      VolunteerModel.find().sort({ _id: 1 }).lean<Array<Record<string, unknown>>>(),
      VillageModel.find().sort({ name: 1 }).lean<Array<Record<string, unknown>>>(),
      InventoryModel.find().sort({ _id: 1 }).lean<Array<Record<string, unknown>>>(),
      StockMovementModel.find().sort({ date: -1, _id: -1 }).lean<Array<Record<string, unknown>>>(),
      RequestModel.find().sort({ requestDate: -1, _id: -1 }).lean<Array<Record<string, unknown>>>(),
      DonationModel.find().sort({ donationDate: -1, _id: -1 }).lean<Array<Record<string, unknown>>>(),
      DistributionModel.find().sort({ distributionDate: -1, _id: -1 }).lean<Array<Record<string, unknown>>>(),
      TaskModel.find().sort({ createdAt: -1, _id: -1 }).lean<Array<Record<string, unknown>>>(),
      FieldVisitModel.find().sort({ plannedDate: -1, _id: -1 }).lean<Array<Record<string, unknown>>>(),
      FieldSurveyModel.find().sort({ createdAt: -1, _id: -1 }).lean<Array<Record<string, unknown>>>(),
    ]);

    return {
      ...pub,
      currentUser: authUser,
      users: userRows.map(sanitizeUser),
      beneficiaries: benRows.map(mapBeneficiary),
      volunteers: volRows.map(mapVolunteer),
      villages: vilRows.map(mapVillage),
      inventory: invRows.map(mapInventory),
      stockMovements: movRows.map(mapStockMovement),
      requests: reqRows.map(mapRequest),
      donations: donRows.map(mapDonation),
      distributions: distRows.map(mapDistribution),
      tasks: taskRows.map(mapTask),
      fieldVisits: visitRows.map(mapFieldVisit),
      fieldSurveys: surveyRows.map(mapFieldSurvey),
      notifications,
    };
  }

  if (authUser.role === "Beneficiary") {
    const benRows = await BeneficiaryModel.find({ userId: authUser._id }).lean<Array<Record<string, unknown>>>();
    const beneficiaries = benRows.map(mapBeneficiary);
    const benIds = beneficiaries.map((b) => b._id);

    const requests = benIds.length
      ? (
          await RequestModel.find({ beneficiaryId: { $in: benIds } })
            .sort({ requestDate: -1, _id: -1 })
            .lean<Array<Record<string, unknown>>>()
        ).map(mapRequest)
      : [];

    const reqIds = requests.map((r) => r._id);
    const distributions = reqIds.length
      ? (
          await DistributionModel.find({ requestId: { $in: reqIds } })
            .sort({ distributionDate: -1 })
            .lean<Array<Record<string, unknown>>>()
        ).map(mapDistribution)
      : [];

    const volIds = Array.from(new Set(distributions.map((d) => d.volunteerId).filter(Boolean)));
    let volunteers: Volunteer[] = [];
    let assignedVolunteerUsers: User[] = [];
    if (volIds.length > 0) {
      volunteers = (
        await VolunteerModel.find({ _id: { $in: volIds } }).lean<Array<Record<string, unknown>>>()
      ).map(mapVolunteer);
      const volUserIds = Array.from(new Set(volunteers.map((v) => v.userId)));
      if (volUserIds.length > 0) {
        assignedVolunteerUsers = (
          await UserModel.find({ _id: { $in: volUserIds } })
            .select("-passwordHash")
            .lean<Array<Record<string, unknown>>>()
        ).map((row) => ({
          ...sanitizeUser(row),
          email: "",
          address: "",
        }));
      }
    }

    return {
      ...pub,
      currentUser: authUser,
      users: [authUser, ...assignedVolunteerUsers.filter((u) => u._id !== authUser._id)],
      beneficiaries,
      volunteers,
      villages: [] as Village[],
      inventory: [] as InventoryItem[], // Inventory strictly admin-only
      stockMovements: [] as StockMovement[],
      requests,
      donations: [] as Donation[],
      distributions,
      tasks: [],
      fieldVisits: [] as FieldVisit[],
      fieldSurveys: [] as FieldSurvey[],
      notifications,
    };
  }

  if (authUser.role === "Donor") {
    const donations = (
      await DonationModel.find({ donorId: authUser._id })
        .sort({ donationDate: -1, _id: -1 })
        .lean<Array<Record<string, unknown>>>()
    ).map(mapDonation);

    return {
      ...pub,
      currentUser: authUser,
      users: [authUser],
      beneficiaries: [] as Beneficiary[],
      volunteers: [] as Volunteer[],
      villages: [] as Village[],
      inventory: [] as InventoryItem[], // Inventory strictly admin-only
      stockMovements: [] as StockMovement[],
      requests: [] as HelpRequest[],
      donations,
      distributions: [] as Distribution[],
      tasks: [],
      fieldVisits: [] as FieldVisit[],
      fieldSurveys: [] as FieldSurvey[],
      notifications,
    };
  }

  // Volunteer role
  const volRows = (
    await VolunteerModel.find({ userId: authUser._id }).lean<Array<Record<string, unknown>>>()
  ).map(mapVolunteer);
  const volunteer = volRows[0];

  if (!volunteer) {
    return {
      ...pub,
      currentUser: authUser,
      users: [authUser],
      beneficiaries: [] as Beneficiary[],
      volunteers: [] as Volunteer[],
      villages: [] as Village[],
      inventory: [] as InventoryItem[], // Inventory strictly admin-only
      stockMovements: [] as StockMovement[],
      requests: [] as HelpRequest[],
      donations: [] as Donation[],
      distributions: [] as Distribution[],
      tasks: [],
      fieldVisits: [] as FieldVisit[],
      fieldSurveys: [] as FieldSurvey[],
      notifications,
    };
  }

  const [distRows, taskRows, visitRows, surveyRows, villageRows] = await Promise.all([
    DistributionModel.find({ volunteerId: volunteer._id })
      .sort({ distributionDate: -1, _id: -1 })
      .lean<Array<Record<string, unknown>>>(),
    TaskModel.find({ volunteerId: volunteer._id })
      .sort({ createdAt: -1, _id: -1 })
      .lean<Array<Record<string, unknown>>>(),
    FieldVisitModel.find({ volunteerId: volunteer._id })
      .sort({ plannedDate: -1 })
      .lean<Array<Record<string, unknown>>>(),
    FieldSurveyModel.find({ volunteerId: volunteer._id })
      .sort({ createdAt: -1 })
      .lean<Array<Record<string, unknown>>>(),
    VillageModel.find().sort({ name: 1 }).lean<Array<Record<string, unknown>>>(),
  ]);

  const distributions = distRows.map(mapDistribution);
  const tasks = taskRows.map(mapTask);
  const fieldVisits = visitRows.map(mapFieldVisit);
  const fieldSurveys = surveyRows.map(mapFieldSurvey);
  const villages = villageRows.map(mapVillage);

  const distReqIds = distributions.map((d) => d.requestId);
  const taskReqIds = tasks.map((t) => t.requestId).filter((id): id is string => Boolean(id));
  const allReqIds = Array.from(new Set([...distReqIds, ...taskReqIds]));

  const reqQuery =
    allReqIds.length > 0
      ? {
          $or: [
            { verifiedByVolunteerId: volunteer._id },
            { assignedVolunteerId: volunteer._id },
            { _id: { $in: allReqIds } },
          ],
        }
      : { $or: [{ verifiedByVolunteerId: volunteer._id }, { assignedVolunteerId: volunteer._id }] };

  const requests = (
    await RequestModel.find(reqQuery)
      .sort({ requestDate: -1 })
      .lean<Array<Record<string, unknown>>>()
  ).map(mapRequest);

  const benIds = Array.from(
    new Set([
      ...requests.map((r) => r.beneficiaryId),
      ...fieldVisits.map((v) => v.beneficiaryId).filter((id): id is string => Boolean(id)),
      ...fieldSurveys.map((s) => s.beneficiaryId).filter((id): id is string => Boolean(id)),
    ])
  );

  const benQuery =
    benIds.length > 0
      ? { $or: [{ createdByVolunteerId: volunteer._id }, { _id: { $in: benIds } }] }
      : { createdByVolunteerId: volunteer._id };

  const beneficiaries = (
    await BeneficiaryModel.find(benQuery).lean<Array<Record<string, unknown>>>()
  ).map(mapBeneficiary);

  return {
    ...pub,
    currentUser: authUser,
    users: [authUser],
    beneficiaries,
    volunteers: volRows,
    villages,
    inventory: [] as InventoryItem[], // Inventory strictly admin-only
    stockMovements: [] as StockMovement[],
    requests,
    donations: [] as Donation[],
    distributions,
    tasks,
    fieldVisits,
    fieldSurveys,
    notifications,
  };
}
