import crypto from "node:crypto";
import path from "node:path";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
import express from "express";
import type { NextFunction, Request, RequestHandler, Response } from "express";
import {
  getConfiguredAdminEmail,
  hashPassword,
  isAdminEnvConfigured,
  optionalAuth,
  requireAuth,
  requireRole,
  sanitizeUser,
  signAuthToken,
  verifyEnvAdminPasscode,
  verifyEnvAdminPassword,
  verifyPassword,
} from "./server/auth.ts";
import type { AuthenticatedRequest } from "./server/auth.ts";
import {
  buildPublicPayload,
  buildScopedPortalPayload,
  connectMongoDB,
  getAdminStatus,
  getMongoStatus,
  isMongoConnected,
  mapBeneficiary,
  mapCampaign,
  mapCollectionCenter,
  mapDistribution,
  mapDonation,
  mapFieldSurvey,
  mapFieldVisit,
  mapInventory,
  mapNotification,
  mapRequest,
  mapStockMovement,
  mapTask,
  mapTaskStatusToDelivery,
  mapVillage,
  mapVolunteer,
} from "./server/db.ts";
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
} from "./server/models.ts";
import type {
  CampaignNeededItem,
  CollectionCenter,
  DeliveryStatus,
  DonationStatus,
  FieldSurveyStatus,
  FieldVisitStatus,
  InventoryCategory,
  RequestStatus,
  StockMovementType,
  UrgencyLevel,
  UserRole,
} from "./src/types/models.ts";

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const ai = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    })
  : null;

app.use(express.json({ limit: "8mb" }));

// Strict CORS configuration when FRONTEND_ORIGIN is provided (never wildcard on authenticated routes)
const allowedOrigins = (process.env.FRONTEND_ORIGIN ?? "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

if (allowedOrigins.length > 0) {
  app.use((req: Request, res: Response, next: NextFunction) => {
    const origin = req.headers.origin;
    if (origin && allowedOrigins.includes(origin)) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Vary", "Origin");
      res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
      res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
      if (req.method === "OPTIONS") {
        res.status(204).end();
        return;
      }
    }
    next();
  });
}

// ==================== HELPERS & SAFETY ====================

type AsyncRoute = (req: AuthenticatedRequest, res: Response, next: NextFunction) => Promise<void>;

function asyncHandler(fn: AsyncRoute): RequestHandler {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req as AuthenticatedRequest, res, next)).catch(next);
  };
}

function genId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${crypto
    .randomBytes(2)
    .toString("hex")
    .toUpperCase()}`;
}

function getTodayStr(): string {
  return new Date().toISOString().split("T")[0];
}

function asString(value: unknown, fallback = ""): string {
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  return fallback;
}

function asOptNullableString(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  const s = asString(value).trim();
  return s.length > 0 ? s : null;
}

function asNumber(value: unknown, fallback = 0): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function isSafeUrl(raw: string): boolean {
  if (!raw) return true;
  const trimmed = raw.trim();
  if (trimmed.startsWith("/")) return true;
  try {
    const u = new URL(trimmed);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

function calculateDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

async function insertNotification(
  userId: string | null | undefined,
  title: string,
  message: string,
  type: "Pending" | "Approved" | "Rejected" | "Delivered"
): Promise<void> {
  if (!userId) return;
  await NotificationModel.create({
    _id: genId("NOTIF"),
    userId: String(userId),
    title,
    message,
    type,
    createdAt: new Date().toISOString(),
    read: false,
  });
}

async function notifyActiveAdmins(
  title: string,
  message: string,
  type: "Pending" | "Approved" | "Rejected" | "Delivered"
): Promise<void> {
  const admins = await UserModel.find({ role: "Administrator", active: true })
    .select("_id")
    .lean<Array<{ _id: string }>>();
  if (admins.length === 0) return;
  const now = new Date().toISOString();
  await NotificationModel.insertMany(
    admins.map((adm) => ({
      _id: genId("NOTIF"),
      userId: String(adm._id),
      title,
      message,
      type,
      createdAt: now,
      read: false,
    }))
  );
}

async function getVolunteerByUserId(userId: string) {
  const row = await VolunteerModel.findOne({ userId: String(userId) }).lean<Record<string, unknown>>();
  return row ? mapVolunteer(row) : null;
}

// Guard middleware ensuring MongoDB Atlas is connected before hitting data routes
const requireDatabase: RequestHandler = async (_req: Request, res: Response, next: NextFunction) => {
  if (isMongoConnected()) {
    next();
    return;
  }
  const connected = await connectMongoDB();
  if (!connected) {
    const status = getMongoStatus();
    res.status(503).json({
      error: status.message,
      database: status,
    });
    return;
  }
  next();
};

// ==================== HEALTH ====================

app.get(
  "/api/health",
  asyncHandler(async (_req, res) => {
    if (!isMongoConnected()) {
      await connectMongoDB();
    }
    const status = getMongoStatus();
    res.status(status.connected ? 200 : 503).json({
      ok: status.connected,
      ...status,
    });
  })
);

// ==================== AUTH ROUTES ====================

app.get(
  "/api/auth/admin-status",
  requireDatabase,
  asyncHandler(async (_req, res) => {
    res.json(await getAdminStatus());
  })
);

app.post(
  "/api/auth/admin-setup",
  requireDatabase,
  asyncHandler(async (req, res) => {
    const status = await getAdminStatus();
    if (!status.setupRequired) {
      res.status(409).json({
        error: "Administrator access is already configured. Please sign in with your credentials.",
      });
      return;
    }

    const password = asString(req.body?.password);
    if (password.length < 8) {
      res.status(400).json({ error: "Administrator password must be at least 8 characters." });
      return;
    }

    const name = asString(req.body?.name).trim();
    const phone = asString(req.body?.phone).trim();

    const updateSet: Record<string, unknown> = {
      passwordHash: hashPassword(password),
      active: true,
    };
    if (name) updateSet.name = name;
    if (phone) updateSet.phone = phone;

    const claimed = await UserModel.findOneAndUpdate(
      { _id: "usr_adm_01", role: "Administrator", passwordHash: null },
      { $set: updateSet },
      { new: true }
    )
      .select("-passwordHash")
      .lean<Record<string, unknown>>();

    if (!claimed) {
      res.status(409).json({
        error: "Administrator setup has already been completed or primary account is missing.",
      });
      return;
    }

    const user = sanitizeUser(claimed);
    const token = signAuthToken(user);
    res.status(200).json({
      token,
      user,
      ...(await buildScopedPortalPayload(user)),
    });
  })
);

app.post(
  "/api/auth/login",
  requireDatabase,
  asyncHandler(async (req, res) => {
    const email = asString(req.body?.email).trim().toLowerCase();
    const password = asString(req.body?.password);

    if (!email || !password) {
      res.status(400).json({ error: "Email and password are required." });
      return;
    }

    const row = await UserModel.findOne({ email })
      .select("+passwordHash")
      .lean<Record<string, unknown>>();

    if (!row) {
      res.status(401).json({ error: "Invalid email or password." });
      return;
    }

    if (!Boolean(row.active)) {
      res.status(403).json({
        error: "This account is deactivated. Please contact an NGO Administrator.",
      });
      return;
    }

    const storedHash = row.passwordHash ? String(row.passwordHash) : null;
    let valid = false;

    if (row.role === "Administrator") {
      const configuredAdminEmail = getConfiguredAdminEmail();
      const emailMatchesEnv = !configuredAdminEmail || email === configuredAdminEmail;
      if (emailMatchesEnv && isAdminEnvConfigured() && verifyEnvAdminPasscode(password)) {
        valid = true;
      } else if (emailMatchesEnv && verifyEnvAdminPassword(password)) {
        valid = true;
      } else if (storedHash) {
        valid = verifyPassword(password, storedHash);
      } else if (!isAdminEnvConfigured()) {
        res.status(401).json({
          error:
            "Administrator password is not configured yet. Complete First-Run Administrator Setup below.",
        });
        return;
      }
    } else {
      valid = verifyPassword(password, storedHash);
    }

    if (!valid) {
      res.status(401).json({ error: "Invalid email or password." });
      return;
    }

    const user = sanitizeUser(row);
    const token = signAuthToken(user);
    res.json({
      token,
      user,
      ...(await buildScopedPortalPayload(user)),
    });
  })
);

app.post(
  "/api/auth/demo",
  requireDatabase,
  asyncHandler(async (_req, res) => {
    res.status(403).json({
      error:
        "Demo accounts are disabled in production. Please register or sign in with a real account.",
    });
  })
);

app.post(
  "/api/auth/register",
  requireDatabase,
  asyncHandler(async (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const role = asString(body.role) as UserRole;

    if (!["Beneficiary", "Donor", "Volunteer"].includes(role)) {
      res.status(403).json({
        error:
          "Public registration is permitted only for Beneficiary, Donor, or Volunteer accounts.",
      });
      return;
    }

    const name = asString(body.name || body.beneficiaryName).trim();
    const email = asString(body.email).trim().toLowerCase();
    const password = asString(body.password);
    const phone = asString(body.phone).trim();
    const address = asString(body.address).trim();
    const location = asString(body.location || body.village || "Belagavi").trim();
    const latitude = asNumber(body.latitude, 15.8497);
    const longitude = asNumber(body.longitude, 74.4977);

    if (!name || !email || !email.includes("@")) {
      res.status(400).json({ error: "Valid name and email address are required." });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: "Password must be at least 6 characters." });
      return;
    }

    const existing = await UserModel.findOne({ email }).select("_id").lean();
    if (existing) {
      res.status(409).json({ error: "An account with this email already exists." });
      return;
    }

    const userId = genId("usr");
    const passwordHash = hashPassword(password);

    const createdUser = await UserModel.create({
      _id: userId,
      name,
      email,
      passwordHash,
      phone,
      role,
      address,
      location,
      latitude,
      longitude,
      active: true,
    });

    if (role === "Beneficiary") {
      await BeneficiaryModel.create({
        _id: genId("ben"),
        userId,
        beneficiaryName: asString(body.beneficiaryName || name).trim(),
        beneficiaryType: (asString(body.beneficiaryType) || "Individual") as
          | "Individual"
          | "Family"
          | "Old-Age Home"
          | "Orphanage"
          | "Ashram / Shelter"
          | "Village / Rural Community",
        address,
        contactNumber: phone,
        contactPerson: asOptNullableString(body.contactPerson) ?? undefined,
        registrationNumber: asOptNullableString(body.registrationNumber) ?? undefined,
        rationCardNumber: asOptNullableString(body.rationCardNumber) ?? undefined,
        age: body.age ? asNumber(body.age) : undefined,
        gender: asOptNullableString(body.gender) ?? undefined,
        numberOfPeople: asNumber(body.numberOfPeople, 1),
        numberOfChildren: body.numberOfChildren ? asNumber(body.numberOfChildren) : undefined,
        numberOfElderly: body.numberOfElderly ? asNumber(body.numberOfElderly) : undefined,
        numberOfStaff: body.numberOfStaff ? asNumber(body.numberOfStaff) : undefined,
        ageGroups: asOptNullableString(body.ageGroups) ?? undefined,
        specialNeeds: asOptNullableString(body.specialNeeds) ?? undefined,
        village: asOptNullableString(body.village) ?? undefined,
        panchayat: asOptNullableString(body.panchayat) ?? undefined,
        taluk: asOptNullableString(body.taluk) ?? undefined,
        district: asString(body.district || "Belagavi"),
        nearestTown: asOptNullableString(body.nearestTown) ?? undefined,
        population: body.population ? asNumber(body.population) : undefined,
        households: body.households ? asNumber(body.households) : undefined,
        latitude,
        longitude,
        isAssisted: false,
      });
    } else if (role === "Volunteer") {
      await VolunteerModel.create({
        _id: genId("vol"),
        userId,
        skills: asString(body.skills || "Delivery & Field Support"),
        availability: ["Weekdays", "Weekends", "Anytime"].includes(asString(body.availability))
          ? (asString(body.availability) as "Weekdays" | "Weekends" | "Anytime")
          : "Anytime",
        assignedTask: [],
      });
    }

    await insertNotification(
      userId,
      "Welcome to SevaSetu",
      `Your ${role} account is ready. You can now use your role dashboard securely.`,
      "Approved"
    );

    const user = sanitizeUser(createdUser.toObject() as unknown as Record<string, unknown>);
    const token = signAuthToken(user);
    res.status(201).json({
      token,
      user,
      ...(await buildScopedPortalPayload(user)),
    });
  })
);

app.get(
  "/api/auth/me",
  requireDatabase,
  requireAuth(),
  asyncHandler(async (req, res) => {
    res.json({ user: req.authUser });
  })
);

// ==================== BOOTSTRAP ROUTES ====================

app.get(
  "/api/public/bootstrap",
  requireDatabase,
  asyncHandler(async (_req, res) => {
    res.json(await buildPublicPayload());
  })
);

app.get(
  "/api/portal/bootstrap",
  requireDatabase,
  requireAuth(),
  asyncHandler(async (req, res) => {
    res.json(await buildScopedPortalPayload(req.authUser!));
  })
);

// ==================== SHARED DONATION HELPER ====================

async function createDonationRecord(
  donorId: string,
  payload: Record<string, unknown>,
  authUser?: { name: string; phone: string; email: string }
) {
  const resourceType = asString(payload.resourceType || "Food").trim();
  const quantity = Math.max(0, asNumber(payload.quantity, 0));
  const monetaryAmount = Math.max(0, asNumber(payload.monetaryAmount, 0));
  const donationDate = asString(payload.donationDate) || getTodayStr();
  const note = asString(payload.note);
  const pickupAddress = asString(payload.pickupAddress);
  const campaignId = asOptNullableString(payload.campaignId);
  const dropoffType: "Pickup" | "Drop-off" =
    asString(payload.dropoffType) === "Drop-off" ? "Drop-off" : "Pickup";
  const collectionCenterId = asOptNullableString(payload.collectionCenterId);
  const anonymous = Boolean(payload.anonymous);
  const donorName = asString(payload.donorName || authUser?.name || "Community Supporter").trim();
  const donorPhone = asString(payload.donorPhone || authUser?.phone);
  const donorEmail = asString(payload.donorEmail || authUser?.email);

  const donId = genId("DON");
  const donationDoc = await DonationModel.create({
    _id: donId,
    donorId,
    donorName,
    donorPhone,
    donorEmail,
    anonymous,
    campaignId,
    resourceType,
    quantity,
    monetaryAmount,
    donationDate,
    status: "Pending",
    note,
    pickupAddress,
    dropoffType,
    collectionCenterId,
    addedToInventory: false,
  });

  let updatedCampaign: Record<string, unknown> | null = null;
  if (campaignId && quantity > 0) {
    const camp = await DisasterModel.findOne({ _id: campaignId });
    if (camp) {
      const resLower = resourceType.toLowerCase();
      let matched = false;
      camp.neededItems = camp.neededItems.map((item) => {
        const nameLower = item.itemName.toLowerCase();
        if (
          !matched &&
          (nameLower.includes(resLower.split(" ")[0]) ||
            item.category.toLowerCase() === resLower ||
            (resLower.includes("water") && item.category === "Water"))
        ) {
          matched = true;
          return { ...item, receivedQuantity: item.receivedQuantity + quantity };
        }
        return item;
      });
      await camp.save();
      updatedCampaign = camp.toObject() as unknown as Record<string, unknown>;
    }
  }

  await notifyActiveAdmins(
    `New Donation Offer (${donId})`,
    `${anonymous ? "Anonymous donor" : donorName} offered ${quantity} ${resourceType}.`,
    "Pending"
  );

  return {
    donation: mapDonation(donationDoc.toObject() as unknown as Record<string, unknown>),
    campaign: updatedCampaign ? mapCampaign(updatedCampaign) : null,
  };
}

// ==================== PUBLIC DONATIONS ====================

app.post(
  "/api/public/donations",
  requireDatabase,
  optionalAuth(),
  asyncHandler(async (req, res) => {
    const donorId = req.authUser ? req.authUser._id : "guest_donor";
    const result = await createDonationRecord(
      donorId,
      (req.body ?? {}) as Record<string, unknown>,
      req.authUser
    );
    const pub = await buildPublicPayload();
    res.status(201).json({
      ...result,
      publicStats: pub.publicStats,
      publicDonations: pub.publicDonations,
    });
  })
);

// ==================== USERS CRUD ====================

app.get(
  "/api/users",
  requireDatabase,
  requireAuth(),
  requireRole("Administrator"),
  asyncHandler(async (_req, res) => {
    const rows = await UserModel.find()
      .select("-passwordHash")
      .sort({ role: 1, name: 1 })
      .lean<Array<Record<string, unknown>>>();
    res.json({ users: rows.map(sanitizeUser) });
  })
);

app.get(
  "/api/users/:id",
  requireDatabase,
  requireAuth(),
  asyncHandler(async (req, res) => {
    const targetId = String(req.params.id);
    if (req.authUser!.role !== "Administrator" && req.authUser!._id !== targetId) {
      res.status(403).json({ error: "Access denied." });
      return;
    }
    const row = await UserModel.findOne({ _id: targetId })
      .select("-passwordHash")
      .lean<Record<string, unknown>>();
    if (!row) {
      res.status(404).json({ error: "User not found." });
      return;
    }
    res.json({ user: sanitizeUser(row) });
  })
);

app.put(
  "/api/users/:id",
  requireDatabase,
  requireAuth(),
  asyncHandler(async (req, res) => {
    const targetId = String(req.params.id);
    const isAdmin = req.authUser!.role === "Administrator";
    if (!isAdmin && req.authUser!._id !== targetId) {
      res.status(403).json({ error: "Access denied." });
      return;
    }
    const b = (req.body ?? {}) as Record<string, unknown>;
    const updates: Record<string, unknown> = {};
    if (b.name !== undefined) updates.name = asString(b.name).trim();
    if (b.phone !== undefined) updates.phone = asString(b.phone).trim();
    if (b.address !== undefined) updates.address = asString(b.address).trim();
    if (b.location !== undefined) updates.location = asString(b.location).trim();
    if (b.latitude !== undefined) updates.latitude = asNumber(b.latitude, 15.8497);
    if (b.longitude !== undefined) updates.longitude = asNumber(b.longitude, 74.4977);
    if (isAdmin && b.active !== undefined) updates.active = Boolean(b.active);
    if (
      isAdmin &&
      b.role !== undefined &&
      ["Beneficiary", "Donor", "Volunteer", "Administrator"].includes(asString(b.role))
    ) {
      updates.role = asString(b.role);
    }

    const updated = await UserModel.findOneAndUpdate(
      { _id: targetId },
      { $set: updates },
      { new: true }
    )
      .select("-passwordHash")
      .lean<Record<string, unknown>>();

    if (!updated) {
      res.status(404).json({ error: "User not found." });
      return;
    }
    res.json({ user: sanitizeUser(updated) });
  })
);

app.patch(
  "/api/users/:id/toggle-active",
  requireDatabase,
  requireAuth(),
  requireRole("Administrator"),
  asyncHandler(async (req, res) => {
    const targetId = String(req.params.id);
    if (targetId === req.authUser!._id) {
      res.status(400).json({ error: "Administrators cannot deactivate their own account." });
      return;
    }
    const userDoc = await UserModel.findOne({ _id: targetId }).select("-passwordHash");
    if (!userDoc) {
      res.status(404).json({ error: "User not found." });
      return;
    }
    userDoc.active = !userDoc.active;
    await userDoc.save();
    res.json({ user: sanitizeUser(userDoc.toObject() as unknown as Record<string, unknown>) });
  })
);

app.delete(
  "/api/users/:id",
  requireDatabase,
  requireAuth(),
  requireRole("Administrator"),
  asyncHandler(async (req, res) => {
    const targetId = String(req.params.id);
    if (targetId === req.authUser!._id) {
      res.status(400).json({ error: "Administrators cannot delete their own account." });
      return;
    }
    const deleted = await UserModel.findOneAndDelete({ _id: targetId });
    if (!deleted) {
      res.status(404).json({ error: "User not found." });
      return;
    }
    res.json({ deleted: true, id: targetId });
  })
);

app.put(
  "/api/profile",
  requireDatabase,
  requireAuth(),
  asyncHandler(async (req, res) => {
    const authUser = req.authUser!;
    const b = (req.body ?? {}) as Record<string, unknown>;
    const name = asString(b.name || authUser.name).trim();
    const phone = asString(b.phone || authUser.phone).trim();
    const address = asString(b.address || authUser.address).trim();
    const location = asString(b.location || authUser.location).trim();
    const latitude = b.latitude !== undefined ? asNumber(b.latitude, authUser.latitude) : authUser.latitude;
    const longitude = b.longitude !== undefined ? asNumber(b.longitude, authUser.longitude) : authUser.longitude;

    const updatedUser = await UserModel.findOneAndUpdate(
      { _id: authUser._id },
      { $set: { name, phone, address, location, latitude, longitude } },
      { new: true }
    )
      .select("-passwordHash")
      .lean<Record<string, unknown>>();

    let beneficiary: Record<string, unknown> | null = null;
    if (authUser.role === "Beneficiary") {
      const benUpdates: Record<string, unknown> = { address, contactNumber: phone };
      if (b.beneficiaryName) benUpdates.beneficiaryName = asString(b.beneficiaryName).trim();
      if (b.beneficiaryType) benUpdates.beneficiaryType = asString(b.beneficiaryType);
      beneficiary = await BeneficiaryModel.findOneAndUpdate(
        { userId: authUser._id },
        { $set: benUpdates },
        { new: true }
      ).lean<Record<string, unknown>>();
    }

    let volunteer: Record<string, unknown> | null = null;
    if (authUser.role === "Volunteer") {
      const volUpdates: Record<string, unknown> = {};
      if (b.skills !== undefined) volUpdates.skills = asString(b.skills).trim();
      if (
        b.availability !== undefined &&
        ["Weekdays", "Weekends", "Anytime"].includes(asString(b.availability))
      ) {
        volUpdates.availability = asString(b.availability);
      }
      if (Object.keys(volUpdates).length > 0) {
        volunteer = await VolunteerModel.findOneAndUpdate(
          { userId: authUser._id },
          { $set: volUpdates },
          { new: true }
        ).lean<Record<string, unknown>>();
      } else {
        volunteer = await VolunteerModel.findOne({ userId: authUser._id }).lean<
          Record<string, unknown>
        >();
      }
    }

    res.json({
      user: updatedUser ? sanitizeUser(updatedUser) : authUser,
      beneficiary: beneficiary ? mapBeneficiary(beneficiary) : null,
      volunteer: volunteer ? mapVolunteer(volunteer) : null,
    });
  })
);

// ==================== REQUESTS CRUD + APPROVE/REJECT/ASSIGN ====================

app.get(
  "/api/requests",
  requireDatabase,
  requireAuth(),
  asyncHandler(async (req, res) => {
    const authUser = req.authUser!;
    let query: Record<string, unknown> = {};

    if (authUser.role === "Beneficiary") {
      const bens = await BeneficiaryModel.find({ userId: authUser._id })
        .select("_id")
        .lean<Array<{ _id: string }>>();
      query = { beneficiaryId: { $in: bens.map((b) => String(b._id)) } };
    } else if (authUser.role === "Volunteer") {
      const vol = await getVolunteerByUserId(authUser._id);
      if (!vol) {
        res.json({ requests: [] });
        return;
      }
      const dists = await DistributionModel.find({ volunteerId: vol._id })
        .select("requestId")
        .lean<Array<{ requestId: string }>>();
      const tasks = await TaskModel.find({ volunteerId: vol._id })
        .select("requestId")
        .lean<Array<{ requestId?: string | null }>>();
      const ids = Array.from(
        new Set([
          ...dists.map((d) => String(d.requestId)),
          ...tasks.map((t) => (t.requestId ? String(t.requestId) : "")).filter(Boolean),
        ])
      );
      query = {
        $or: [
          { verifiedByVolunteerId: vol._id },
          { assignedVolunteerId: vol._id },
          ...(ids.length ? [{ _id: { $in: ids } }] : []),
        ],
      };
    } else if (authUser.role !== "Administrator") {
      res.status(403).json({ error: "Access denied." });
      return;
    }

    const rows = await RequestModel.find(query)
      .sort({ requestDate: -1, _id: -1 })
      .lean<Array<Record<string, unknown>>>();
    res.json({ requests: rows.map(mapRequest) });
  })
);

app.get(
  "/api/requests/:id",
  requireDatabase,
  requireAuth(),
  asyncHandler(async (req, res) => {
    const id = String(req.params.id);
    const row = await RequestModel.findOne({ _id: id }).lean<Record<string, unknown>>();
    if (!row) {
      res.status(404).json({ error: "Request not found." });
      return;
    }
    const authUser = req.authUser!;
    if (authUser.role === "Beneficiary") {
      const ben = await BeneficiaryModel.findOne({
        _id: String(row.beneficiaryId),
        userId: authUser._id,
      }).lean();
      if (!ben) {
        res.status(403).json({ error: "Access denied." });
        return;
      }
    } else if (authUser.role === "Volunteer") {
      const vol = await getVolunteerByUserId(authUser._id);
      const assigned =
        vol &&
        (row.assignedVolunteerId === vol._id ||
          row.verifiedByVolunteerId === vol._id ||
          Boolean(await DistributionModel.exists({ requestId: id, volunteerId: vol._id })) ||
          Boolean(await TaskModel.exists({ requestId: id, volunteerId: vol._id })));
      if (!assigned) {
        res.status(403).json({ error: "Access denied." });
        return;
      }
    } else if (authUser.role !== "Administrator") {
      res.status(403).json({ error: "Access denied." });
      return;
    }
    res.json({ request: mapRequest(row) });
  })
);

app.post(
  "/api/requests",
  requireDatabase,
  requireAuth(),
  requireRole("Beneficiary", "Administrator"),
  asyncHandler(async (req, res) => {
    const authUser = req.authUser!;
    const b = (req.body ?? {}) as Record<string, unknown>;

    let beneficiaryRow: Record<string, unknown> | null = null;
    if (authUser.role === "Beneficiary") {
      beneficiaryRow = await BeneficiaryModel.findOne({ userId: authUser._id }).lean<
        Record<string, unknown>
      >();
      if (!beneficiaryRow) {
        const created = await BeneficiaryModel.create({
          _id: genId("ben"),
          userId: authUser._id,
          beneficiaryName: authUser.name,
          beneficiaryType: (asString(b.beneficiaryTypeOverride) || "Individual") as
            | "Individual"
            | "Family"
            | "Old-Age Home"
            | "Orphanage"
            | "Ashram / Shelter"
            | "Village / Rural Community",
          address: asString(b.location || authUser.address),
          contactNumber: authUser.phone,
          numberOfPeople: asNumber(b.peopleToServe, 1),
          latitude: asNumber(b.latitude, authUser.latitude),
          longitude: asNumber(b.longitude, authUser.longitude),
          isAssisted: false,
        });
        beneficiaryRow = created.toObject() as unknown as Record<string, unknown>;
      } else if (b.beneficiaryTypeOverride || b.beneficiaryDetails) {
        const details = (b.beneficiaryDetails ?? {}) as Record<string, unknown>;
        const updates: Record<string, unknown> = {};
        if (b.beneficiaryTypeOverride) {
          updates.beneficiaryType = asString(b.beneficiaryTypeOverride);
        }
        if (details.numberOfPeople !== undefined) {
          updates.numberOfPeople = asNumber(details.numberOfPeople, 1);
        }
        if (Object.keys(updates).length > 0) {
          beneficiaryRow = await BeneficiaryModel.findOneAndUpdate(
            { _id: String(beneficiaryRow._id) },
            { $set: updates },
            { new: true }
          ).lean<Record<string, unknown>>();
        }
      }
    } else {
      const requestedBenId = asString(b.beneficiaryId);
      if (requestedBenId) {
        beneficiaryRow = await BeneficiaryModel.findOne({ _id: requestedBenId }).lean<
          Record<string, unknown>
        >();
      }
      if (!beneficiaryRow) {
        beneficiaryRow = await BeneficiaryModel.findOne().lean<Record<string, unknown>>();
      }
    }

    if (!beneficiaryRow) {
      res.status(400).json({ error: "No valid beneficiary profile found for this request." });
      return;
    }

    const resourceType = asString(b.resourceType).trim();
    const quantity = Math.max(1, asNumber(b.quantity, 1));
    const description = asString(b.description).trim();
    const location = asString(b.location).trim();
    if (!resourceType || !description || !location) {
      res.status(400).json({
        error: "Resource type, description, and delivery location are required.",
      });
      return;
    }

    const campaignId = asOptNullableString(b.campaignId);
    const rawUrgency = asString(b.urgency || "Normal") as UrgencyLevel;
    const urgency: UrgencyLevel = ["Normal", "Urgent", "Critical"].includes(rawUrgency)
      ? rawUrgency
      : "Normal";
    const isPriority = Boolean(campaignId) || urgency === "Critical";
    const reqId = `REQ-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
    const now = new Date().toISOString();

    const createdReq = await RequestModel.create({
      _id: reqId,
      beneficiaryId: String(beneficiaryRow._id),
      resourceType,
      quantity,
      description,
      requestDate: getTodayStr(),
      location,
      latitude: asNumber(b.latitude, 15.8497),
      longitude: asNumber(b.longitude, 74.4977),
      urgency: campaignId && urgency === "Normal" ? "Urgent" : urgency,
      status: "Pending",
      campaignId,
      isPriority,
      voiceInputUsed: Boolean(b.voiceInputUsed),
      rejectionReason: "",
      timeline: {
        submitted: now,
        verified: null,
        allocated: null,
        outForDelivery: null,
        delivered: null,
      },
      submittedBy: authUser._id,
      submittedVia: "Self",
      peopleToServe: asNumber(b.peopleToServe, 1),
      durationDays: asNumber(b.durationDays, 7),
      fieldSurveyId: null,
      photos: Array.isArray(b.photos) ? b.photos.map(String) : [],
      situationNotes: asOptNullableString(b.situationNotes),
      situationFlags: Array.isArray(b.situationFlags) ? b.situationFlags.map(String) : [],
      verifiedByVolunteerId: null,
      assignedVolunteerId: null,
    });

    await notifyActiveAdmins(
      isPriority ? `PRIORITY Request (${reqId})` : `New Request Submitted (${reqId})`,
      `${String(beneficiaryRow.beneficiaryName)} requested ${quantity} units of ${resourceType}.`,
      "Pending"
    );

    const pub = await buildPublicPayload();
    res.status(201).json({
      request: mapRequest(createdReq.toObject() as unknown as Record<string, unknown>),
      beneficiary: mapBeneficiary(beneficiaryRow),
      publicStats: pub.publicStats,
      transparencyFeed: pub.transparencyFeed,
    });
  })
);

app.put(
  "/api/requests/:id",
  requireDatabase,
  requireAuth(),
  requireRole("Beneficiary", "Administrator"),
  asyncHandler(async (req, res) => {
    const id = String(req.params.id);
    const existing = await RequestModel.findOne({ _id: id });
    if (!existing) {
      res.status(404).json({ error: "Request not found." });
      return;
    }

    const authUser = req.authUser!;
    if (authUser.role === "Beneficiary") {
      const ownBen = await BeneficiaryModel.findOne({
        _id: existing.beneficiaryId,
        userId: authUser._id,
      }).lean();
      if (!ownBen) {
        res.status(403).json({ error: "You can only edit your own requests." });
        return;
      }
      if (existing.status !== "Pending") {
        res.status(400).json({ error: "Only Pending requests can be edited." });
        return;
      }
    }

    const b = (req.body ?? {}) as Record<string, unknown>;
    if (b.resourceType !== undefined) existing.resourceType = asString(b.resourceType).trim();
    if (b.quantity !== undefined) existing.quantity = Math.max(1, asNumber(b.quantity, 1));
    if (b.description !== undefined) existing.description = asString(b.description).trim();
    if (b.location !== undefined) existing.location = asString(b.location).trim();
    if (b.latitude !== undefined) existing.latitude = asNumber(b.latitude, existing.latitude);
    if (b.longitude !== undefined) existing.longitude = asNumber(b.longitude, existing.longitude);
    if (b.urgency !== undefined && ["Normal", "Urgent", "Critical"].includes(asString(b.urgency))) {
      existing.urgency = asString(b.urgency) as UrgencyLevel;
    }
    if (b.peopleToServe !== undefined) existing.peopleToServe = Math.max(1, asNumber(b.peopleToServe, 1));
    if (b.durationDays !== undefined) existing.durationDays = Math.max(1, asNumber(b.durationDays, 1));
    await existing.save();

    res.json({ request: mapRequest(existing.toObject() as unknown as Record<string, unknown>) });
  })
);

app.patch(
  "/api/requests/:id/status",
  requireDatabase,
  requireAuth(),
  requireRole("Administrator"),
  asyncHandler(async (req, res) => {
    const id = String(req.params.id);
    const status = asString(req.body?.status) as RequestStatus;
    const reason = asString(req.body?.reason).trim();

    if (!["Pending", "Approved", "Rejected", "Delivered"].includes(status)) {
      res.status(400).json({ error: "Invalid request status." });
      return;
    }

    const helpReq = await RequestModel.findOne({ _id: id });
    if (!helpReq) {
      res.status(404).json({ error: "Request not found." });
      return;
    }

    const now = new Date().toISOString();
    helpReq.status = status;
    if (status === "Approved") {
      helpReq.timeline.verified = helpReq.timeline.verified || now;
      helpReq.rejectionReason = "";
    } else if (status === "Rejected") {
      helpReq.rejectionReason = reason || "Insufficient documentation.";
    } else if (status === "Delivered") {
      helpReq.timeline.delivered = helpReq.timeline.delivered || now;
    }
    await helpReq.save();

    const ben = await BeneficiaryModel.findOne({ _id: helpReq.beneficiaryId }).lean<{
      userId?: string | null;
    }>();
    if (ben?.userId) {
      await insertNotification(
        ben.userId,
        `Request ${id} ${status}`,
        status === "Approved"
          ? `Your request for ${helpReq.resourceType} has been verified and approved.`
          : status === "Rejected"
          ? `Reason: ${helpReq.rejectionReason}`
          : `Request ${id} status updated to ${status}.`,
        status
      );
    }

    const pub = await buildPublicPayload();
    res.json({
      request: mapRequest(helpReq.toObject() as unknown as Record<string, unknown>),
      publicStats: pub.publicStats,
      transparencyFeed: pub.transparencyFeed,
    });
  })
);

// Dedicated route for admins to assign an approved request directly to a volunteer (creates Task + Distribution)
app.post(
  "/api/requests/:id/assign",
  requireDatabase,
  requireAuth(),
  requireRole("Administrator"),
  asyncHandler(async (req, res) => {
    const requestId = String(req.params.id);
    const volunteerId = asString(req.body?.volunteerId).trim();
    const notes = asString(req.body?.notes).trim();
    if (!volunteerId) {
      res.status(400).json({ error: "volunteerId is required." });
      return;
    }

    const helpReq = await RequestModel.findOne({ _id: requestId });
    const volunteer = await VolunteerModel.findOne({ _id: volunteerId });
    if (!helpReq || !volunteer) {
      res.status(404).json({ error: "Request or volunteer not found." });
      return;
    }
    if (helpReq.status === "Rejected") {
      res.status(400).json({ error: "Rejected requests cannot be assigned to volunteers." });
      return;
    }

    const now = new Date().toISOString();
    if (helpReq.status === "Pending") {
      helpReq.status = "Approved";
      helpReq.timeline.verified = helpReq.timeline.verified || now;
    }
    helpReq.assignedVolunteerId = volunteerId;
    helpReq.timeline.allocated = helpReq.timeline.allocated || now;
    await helpReq.save();

    const distId = `DIST-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
    const dist = await DistributionModel.create({
      _id: distId,
      requestId,
      volunteerId,
      collectionCenterId: asOptNullableString(req.body?.collectionCenterId),
      resourceType: helpReq.resourceType,
      quantity: helpReq.quantity,
      distributionDate: getTodayStr(),
      deliveryStatus: "Allocated",
      deliveryPhoto: null,
      beneficiaryConfirmed: false,
      confirmationCode: null,
    });

    const task = await TaskModel.create({
      _id: `TASK-${distId}`,
      title: `Deliver ${helpReq.resourceType} (${helpReq.quantity} units)`,
      description: helpReq.description,
      requestId,
      distributionId: distId,
      volunteerId,
      assignedBy: req.authUser!._id,
      collectionCenterId: asOptNullableString(req.body?.collectionCenterId),
      resourceType: helpReq.resourceType,
      quantity: helpReq.quantity,
      status: "Assigned",
      priority: helpReq.urgency,
      dueDate: asString(req.body?.dueDate) || getTodayStr(),
      completedAt: null,
      notes,
    });

    if (!volunteer.assignedTask.includes(distId)) {
      volunteer.assignedTask.push(distId);
      await volunteer.save();
    }

    await insertNotification(
      volunteer.userId,
      `New Task Assigned (${task._id})`,
      `Deliver ${helpReq.quantity} units of ${helpReq.resourceType} to ${helpReq.location}.`,
      "Approved"
    );

    res.status(201).json({
      request: mapRequest(helpReq.toObject() as unknown as Record<string, unknown>),
      distribution: mapDistribution(dist.toObject() as unknown as Record<string, unknown>),
      task: mapTask(task.toObject() as unknown as Record<string, unknown>),
      volunteer: mapVolunteer(volunteer.toObject() as unknown as Record<string, unknown>),
    });
  })
);

app.delete(
  "/api/requests/:id",
  requireDatabase,
  requireAuth(),
  requireRole("Beneficiary", "Administrator"),
  asyncHandler(async (req, res) => {
    const id = String(req.params.id);
    const existing = await RequestModel.findOne({ _id: id }).lean<Record<string, unknown>>();
    if (!existing) {
      res.status(404).json({ error: "Request not found." });
      return;
    }

    const authUser = req.authUser!;
    if (authUser.role === "Beneficiary") {
      const ownBen = await BeneficiaryModel.findOne({
        _id: String(existing.beneficiaryId),
        userId: authUser._id,
      }).lean();
      if (!ownBen) {
        res.status(403).json({ error: "You can only delete your own requests." });
        return;
      }
      if (existing.status !== "Pending") {
        res.status(400).json({ error: "Only Pending requests can be deleted." });
        return;
      }
    }

    await RequestModel.deleteOne({ _id: id });
    res.json({ deleted: true, id });
  })
);

// ==================== DONATIONS CRUD ====================

app.get(
  "/api/donations",
  requireDatabase,
  requireAuth(),
  requireRole("Donor", "Administrator"),
  asyncHandler(async (req, res) => {
    const query =
      req.authUser!.role === "Administrator" ? {} : { donorId: req.authUser!._id };
    const rows = await DonationModel.find(query)
      .sort({ donationDate: -1, _id: -1 })
      .lean<Array<Record<string, unknown>>>();
    res.json({ donations: rows.map(mapDonation) });
  })
);

app.get(
  "/api/donations/:id",
  requireDatabase,
  requireAuth(),
  requireRole("Donor", "Administrator"),
  asyncHandler(async (req, res) => {
    const id = String(req.params.id);
    const row = await DonationModel.findOne({ _id: id }).lean<Record<string, unknown>>();
    if (!row) {
      res.status(404).json({ error: "Donation not found." });
      return;
    }
    if (req.authUser!.role !== "Administrator" && String(row.donorId) !== req.authUser!._id) {
      res.status(403).json({ error: "Access denied." });
      return;
    }
    res.json({ donation: mapDonation(row) });
  })
);

app.post(
  "/api/donations",
  requireDatabase,
  requireAuth(),
  requireRole("Donor", "Administrator"),
  asyncHandler(async (req, res) => {
    const authUser = req.authUser!;
    const result = await createDonationRecord(
      authUser._id,
      (req.body ?? {}) as Record<string, unknown>,
      authUser
    );
    const pub = await buildPublicPayload();
    res.status(201).json({
      ...result,
      publicStats: pub.publicStats,
      publicDonations: pub.publicDonations,
    });
  })
);

app.put(
  "/api/donations/:id",
  requireDatabase,
  requireAuth(),
  requireRole("Donor", "Administrator"),
  asyncHandler(async (req, res) => {
    const id = String(req.params.id);
    const existing = await DonationModel.findOne({ _id: id });
    if (!existing) {
      res.status(404).json({ error: "Donation not found." });
      return;
    }
    if (req.authUser!.role !== "Administrator") {
      if (existing.donorId !== req.authUser!._id) {
        res.status(403).json({ error: "Access denied." });
        return;
      }
      if (existing.status !== "Pending") {
        res.status(400).json({ error: "Only Pending donations can be edited." });
        return;
      }
    }

    const b = (req.body ?? {}) as Record<string, unknown>;
    if (b.resourceType !== undefined) existing.resourceType = asString(b.resourceType).trim();
    if (b.quantity !== undefined) existing.quantity = Math.max(0, asNumber(b.quantity, 0));
    if (b.monetaryAmount !== undefined) existing.monetaryAmount = Math.max(0, asNumber(b.monetaryAmount, 0));
    if (b.note !== undefined) existing.note = asString(b.note);
    if (b.pickupAddress !== undefined) existing.pickupAddress = asString(b.pickupAddress);
    if (b.dropoffType === "Pickup" || b.dropoffType === "Drop-off") {
      existing.dropoffType = b.dropoffType;
    }
    if (b.anonymous !== undefined) existing.anonymous = Boolean(b.anonymous);
    await existing.save();

    res.json({ donation: mapDonation(existing.toObject() as unknown as Record<string, unknown>) });
  })
);

app.patch(
  "/api/donations/:id/status",
  requireDatabase,
  requireAuth(),
  requireRole("Administrator"),
  asyncHandler(async (req, res) => {
    const id = String(req.params.id);
    const status = asString(req.body?.status) as DonationStatus;
    if (!["Pending", "Accepted", "Collected", "Rejected"].includes(status)) {
      res.status(400).json({ error: "Invalid donation status." });
      return;
    }

    const donation = await DonationModel.findOneAndUpdate(
      { _id: id },
      { $set: { status } },
      { new: true }
    ).lean<Record<string, unknown>>();
    if (!donation) {
      res.status(404).json({ error: "Donation not found." });
      return;
    }

    if (String(donation.donorId) !== "guest_donor") {
      await insertNotification(
        String(donation.donorId),
        `Donation ${id} ${status}`,
        `Thank you! Your offer of ${String(donation.quantity)} ${String(donation.resourceType)} is now ${status}.`,
        status === "Rejected" ? "Rejected" : status === "Collected" ? "Delivered" : "Approved"
      );
    }

    const pub = await buildPublicPayload();
    res.json({
      donation: mapDonation(donation),
      publicStats: pub.publicStats,
      publicDonations: pub.publicDonations,
    });
  })
);

app.post(
  "/api/donations/:id/add-to-inventory",
  requireDatabase,
  requireAuth(),
  requireRole("Administrator"),
  asyncHandler(async (req, res) => {
    const id = String(req.params.id);
    const donation = await DonationModel.findOne({ _id: id });
    if (!donation) {
      res.status(404).json({ error: "Donation not found." });
      return;
    }
    if (donation.addedToInventory) {
      res.status(400).json({ error: "This donation has already been added to inventory." });
      return;
    }

    const centerId = donation.collectionCenterId || "CTR-01";
    const center = await CollectionCenterModel.findOne({ _id: centerId }).lean<{ name?: string }>();
    const centerName = center?.name || "Central Relief Depot";

    let invItem = await InventoryModel.findOne({
      resourceType: donation.resourceType,
      collectionCenterId: centerId,
    });
    if (!invItem) {
      invItem = await InventoryModel.findOne({ resourceType: donation.resourceType });
    }

    const now = new Date().toISOString();
    let createdNewItem = false;

    if (invItem) {
      invItem.availableQuantity += donation.quantity;
      const existingRefs = Array.isArray(invItem.sourceDonationIds)
        ? invItem.sourceDonationIds
        : [];
      if (!existingRefs.includes(donation._id)) {
        invItem.sourceDonationIds = [...existingRefs, donation._id];
      }
      invItem.lastUpdated = now;
      await invItem.save();
    } else {
      createdNewItem = true;
      invItem = await InventoryModel.create({
        _id: genId("INV"),
        itemName: `${donation.resourceType} Stock`,
        category: donation.resourceType.toLowerCase().includes("water")
          ? "Water"
          : (["Food", "Medicines", "Clothing", "Blankets", "Hygiene"].includes(
              donation.resourceType
            )
              ? donation.resourceType
              : "Other") as InventoryCategory,
        resourceType: donation.resourceType,
        unit: "units",
        availableQuantity: donation.quantity,
        allocatedQuantity: 0,
        reorderLevel: 20,
        lowStockThreshold: 20,
        expiryDate: null,
        collectionCenterId: centerId,
        storageLocation: centerName,
        campaignId: donation.campaignId || null,
        sourceDonationIds: [donation._id],
        lastUpdated: now,
      });
    }

    const movement = await StockMovementModel.create({
      _id: genId("MOV"),
      inventoryId: invItem._id,
      type: "IN",
      quantity: donation.quantity,
      reference: donation._id,
      campaignId: donation.campaignId || null,
      reason: `Donation collected from ${donation.donorName || "donor"}`,
      performedBy: req.authUser!.name,
      date: now,
    });

    donation.status = "Collected";
    donation.addedToInventory = true;
    await donation.save();

    if (donation.donorId !== "guest_donor") {
      await insertNotification(
        donation.donorId,
        `Donation Added to Relief Depot (${donation._id})`,
        `${donation.quantity} ${donation.resourceType} received into ${invItem.storageLocation}.`,
        "Delivered"
      );
    }

    const pub = await buildPublicPayload();
    res.json({
      donation: mapDonation(donation.toObject() as unknown as Record<string, unknown>),
      inventoryItem: mapInventory(invItem.toObject() as unknown as Record<string, unknown>),
      movement: mapStockMovement(movement.toObject() as unknown as Record<string, unknown>),
      createdNewItem,
      publicStats: pub.publicStats,
    });
  })
);

app.delete(
  "/api/donations/:id",
  requireDatabase,
  requireAuth(),
  requireRole("Donor", "Administrator"),
  asyncHandler(async (req, res) => {
    const id = String(req.params.id);
    const existing = await DonationModel.findOne({ _id: id }).lean<Record<string, unknown>>();
    if (!existing) {
      res.status(404).json({ error: "Donation not found." });
      return;
    }
    if (req.authUser!.role !== "Administrator") {
      if (String(existing.donorId) !== req.authUser!._id) {
        res.status(403).json({ error: "Access denied." });
        return;
      }
      if (existing.status !== "Pending") {
        res.status(400).json({ error: "Only Pending donations can be deleted." });
        return;
      }
    }
    await DonationModel.deleteOne({ _id: id });
    res.json({ deleted: true, id });
  })
);

// ==================== INVENTORY & STOCK MOVEMENTS (ADMIN ONLY) ====================

app.get(
  "/api/inventory",
  requireDatabase,
  requireAuth(),
  requireRole("Administrator"),
  asyncHandler(async (_req, res) => {
    const rows = await InventoryModel.find()
      .sort({ _id: 1 })
      .lean<Array<Record<string, unknown>>>();
    res.json({ inventory: rows.map(mapInventory) });
  })
);

app.get(
  "/api/inventory/:id",
  requireDatabase,
  requireAuth(),
  requireRole("Administrator"),
  asyncHandler(async (req, res) => {
    const row = await InventoryModel.findOne({ _id: String(req.params.id) }).lean<
      Record<string, unknown>
    >();
    if (!row) {
      res.status(404).json({ error: "Inventory item not found." });
      return;
    }
    res.json({ item: mapInventory(row) });
  })
);

app.get(
  "/api/stock-movements",
  requireDatabase,
  requireAuth(),
  requireRole("Administrator"),
  asyncHandler(async (_req, res) => {
    const rows = await StockMovementModel.find()
      .sort({ date: -1, _id: -1 })
      .lean<Array<Record<string, unknown>>>();
    res.json({ stockMovements: rows.map(mapStockMovement) });
  })
);

app.post(
  "/api/inventory",
  requireDatabase,
  requireAuth(),
  requireRole("Administrator"),
  asyncHandler(async (req, res) => {
    const b = (req.body ?? {}) as Record<string, unknown>;
    const itemName = asString(b.itemName).trim();
    const category = asString(b.category || "Other") as InventoryCategory;
    const unit = asString(b.unit || "units").trim();
    const availableQuantity = Math.max(0, asNumber(b.availableQuantity, 0));
    const reorderLevel = Math.max(0, asNumber(b.reorderLevel, 20));
    const collectionCenterId = asString(b.collectionCenterId || "CTR-01").trim();

    if (!itemName) {
      res.status(400).json({ error: "Item name is required." });
      return;
    }

    const center = await CollectionCenterModel.findOne({ _id: collectionCenterId }).lean<{
      name?: string;
    }>();
    const resourceType =
      asString(b.resourceType).trim() || (category === "Water" ? "Drinking Water" : category);
    const now = new Date().toISOString();

    const item = await InventoryModel.create({
      _id: genId("INV"),
      itemName,
      category,
      resourceType,
      unit,
      availableQuantity,
      allocatedQuantity: 0,
      reorderLevel,
      lowStockThreshold: reorderLevel,
      expiryDate: asOptNullableString(b.expiryDate),
      collectionCenterId,
      storageLocation: center?.name || "Belagavi Central Depot",
      campaignId: asOptNullableString(b.campaignId),
      lastUpdated: now,
    });

    let movement: Record<string, unknown> | null = null;
    if (availableQuantity > 0) {
      const mov = await StockMovementModel.create({
        _id: genId("MOV"),
        inventoryId: item._id,
        type: "IN",
        quantity: availableQuantity,
        reference: "Initial Stock",
        campaignId: item.campaignId || null,
        reason: "New inventory item added",
        performedBy: req.authUser!.name,
        date: now,
      });
      movement = mov.toObject() as unknown as Record<string, unknown>;
    }

    res.status(201).json({
      item: mapInventory(item.toObject() as unknown as Record<string, unknown>),
      movement: movement ? mapStockMovement(movement) : null,
    });
  })
);

app.put(
  "/api/inventory/:id",
  requireDatabase,
  requireAuth(),
  requireRole("Administrator"),
  asyncHandler(async (req, res) => {
    const itemId = String(req.params.id);
    const existing = await InventoryModel.findOne({ _id: itemId });
    if (!existing) {
      res.status(404).json({ error: "Inventory item not found." });
      return;
    }

    const b = (req.body ?? {}) as Record<string, unknown>;
    const now = new Date().toISOString();
    let movement: Record<string, unknown> | null = null;

    if (b.deltaQty !== undefined) {
      const delta = asNumber(b.deltaQty, 0);
      const nextQty = existing.availableQuantity + delta;
      if (nextQty < 0) {
        res.status(400).json({ error: "Adjustment cannot reduce stock below zero." });
        return;
      }
      existing.availableQuantity = nextQty;
      existing.lastUpdated = now;
      const mov = await StockMovementModel.create({
        _id: genId("MOV"),
        inventoryId: itemId,
        type: "ADJUST",
        quantity: delta,
        reference: "Manual Adjustment",
        campaignId: existing.campaignId || null,
        reason: asString(b.reason || "Stock correction"),
        performedBy: req.authUser!.name,
        date: now,
      });
      movement = mov.toObject() as unknown as Record<string, unknown>;
    } else if (b.addQty !== undefined) {
      const addQty = Math.max(0, asNumber(b.addQty, 0));
      existing.availableQuantity += addQty;
      existing.lastUpdated = now;
      if (b.reorderLevel !== undefined) {
        existing.reorderLevel = Math.max(0, asNumber(b.reorderLevel, existing.reorderLevel));
        existing.lowStockThreshold = existing.reorderLevel;
      }
      if (b.expiryDate !== undefined) existing.expiryDate = asOptNullableString(b.expiryDate);
      if (addQty > 0) {
        const mov = await StockMovementModel.create({
          _id: genId("MOV"),
          inventoryId: itemId,
          type: "IN",
          quantity: addQty,
          reference: "Direct Restock",
          campaignId: existing.campaignId || null,
          reason: asString(b.reason || "Direct restock"),
          performedBy: req.authUser!.name,
          date: now,
        });
        movement = mov.toObject() as unknown as Record<string, unknown>;
      }
    } else {
      if (b.itemName !== undefined) existing.itemName = asString(b.itemName).trim();
      if (b.category !== undefined) existing.category = asString(b.category) as InventoryCategory;
      if (b.resourceType !== undefined) existing.resourceType = asString(b.resourceType).trim();
      if (b.unit !== undefined) existing.unit = asString(b.unit).trim();
      if (b.availableQuantity !== undefined) {
        existing.availableQuantity = Math.max(0, asNumber(b.availableQuantity, 0));
      }
      if (b.reorderLevel !== undefined) {
        existing.reorderLevel = Math.max(0, asNumber(b.reorderLevel, 20));
        existing.lowStockThreshold = existing.reorderLevel;
      }
      if (b.expiryDate !== undefined) existing.expiryDate = asOptNullableString(b.expiryDate);
      existing.lastUpdated = now;
    }

    await existing.save();

    res.json({
      item: mapInventory(existing.toObject() as unknown as Record<string, unknown>),
      movement: movement ? mapStockMovement(movement) : null,
    });
  })
);

app.delete(
  "/api/inventory/:id",
  requireDatabase,
  requireAuth(),
  requireRole("Administrator"),
  asyncHandler(async (req, res) => {
    const itemId = String(req.params.id);
    const deleted = await InventoryModel.findOneAndDelete({ _id: itemId });
    if (!deleted) {
      res.status(404).json({ error: "Inventory item not found." });
      return;
    }
    res.json({ deleted: true, id: itemId });
  })
);

// ==================== VOLUNTEERS CRUD ====================

app.get(
  "/api/volunteers",
  requireDatabase,
  requireAuth(),
  requireRole("Administrator", "Volunteer"),
  asyncHandler(async (req, res) => {
    const query =
      req.authUser!.role === "Administrator" ? {} : { userId: req.authUser!._id };
    const rows = await VolunteerModel.find(query)
      .sort({ _id: 1 })
      .lean<Array<Record<string, unknown>>>();
    res.json({ volunteers: rows.map(mapVolunteer) });
  })
);

app.get(
  "/api/volunteers/:id",
  requireDatabase,
  requireAuth(),
  requireRole("Administrator", "Volunteer"),
  asyncHandler(async (req, res) => {
    const row = await VolunteerModel.findOne({ _id: String(req.params.id) }).lean<
      Record<string, unknown>
    >();
    if (!row) {
      res.status(404).json({ error: "Volunteer not found." });
      return;
    }
    if (req.authUser!.role === "Volunteer" && String(row.userId) !== req.authUser!._id) {
      res.status(403).json({ error: "Access denied." });
      return;
    }
    res.json({ volunteer: mapVolunteer(row) });
  })
);

app.post(
  "/api/volunteers",
  requireDatabase,
  requireAuth(),
  requireRole("Administrator"),
  asyncHandler(async (req, res) => {
    const b = (req.body ?? {}) as Record<string, unknown>;
    const userId = asString(b.userId).trim();
    if (!userId) {
      res.status(400).json({ error: "userId is required." });
      return;
    }
    const vol = await VolunteerModel.create({
      _id: genId("vol"),
      userId,
      skills: asString(b.skills || "Delivery & Field Support"),
      availability: ["Weekdays", "Weekends", "Anytime"].includes(asString(b.availability))
        ? (asString(b.availability) as "Weekdays" | "Weekends" | "Anytime")
        : "Anytime",
      assignedTask: [],
    });
    res.status(201).json({ volunteer: mapVolunteer(vol.toObject() as unknown as Record<string, unknown>) });
  })
);

app.put(
  "/api/volunteers/:id",
  requireDatabase,
  requireAuth(),
  requireRole("Administrator", "Volunteer"),
  asyncHandler(async (req, res) => {
    const existing = await VolunteerModel.findOne({ _id: String(req.params.id) });
    if (!existing) {
      res.status(404).json({ error: "Volunteer not found." });
      return;
    }
    if (req.authUser!.role === "Volunteer" && existing.userId !== req.authUser!._id) {
      res.status(403).json({ error: "Access denied." });
      return;
    }
    const b = (req.body ?? {}) as Record<string, unknown>;
    if (b.skills !== undefined) existing.skills = asString(b.skills).trim();
    if (["Weekdays", "Weekends", "Anytime"].includes(asString(b.availability))) {
      existing.availability = asString(b.availability) as "Weekdays" | "Weekends" | "Anytime";
    }
    await existing.save();
    res.json({ volunteer: mapVolunteer(existing.toObject() as unknown as Record<string, unknown>) });
  })
);

app.delete(
  "/api/volunteers/:id",
  requireDatabase,
  requireAuth(),
  requireRole("Administrator"),
  asyncHandler(async (req, res) => {
    const id = String(req.params.id);
    const deleted = await VolunteerModel.findOneAndDelete({ _id: id });
    if (!deleted) {
      res.status(404).json({ error: "Volunteer not found." });
      return;
    }
    res.json({ deleted: true, id });
  })
);

// ==================== TASKS CRUD (NEW DEDICATED MONGOOSE MODEL) ====================

app.get(
  "/api/tasks",
  requireDatabase,
  requireAuth(),
  requireRole("Administrator", "Volunteer"),
  asyncHandler(async (req, res) => {
    let query: Record<string, unknown> = {};
    if (req.authUser!.role === "Volunteer") {
      const vol = await getVolunteerByUserId(req.authUser!._id);
      if (!vol) {
        res.json({ tasks: [] });
        return;
      }
      query = { volunteerId: vol._id };
    }
    const rows = await TaskModel.find(query)
      .sort({ createdAt: -1, _id: -1 })
      .lean<Array<Record<string, unknown>>>();
    res.json({ tasks: rows.map(mapTask) });
  })
);

app.get(
  "/api/tasks/:id",
  requireDatabase,
  requireAuth(),
  requireRole("Administrator", "Volunteer"),
  asyncHandler(async (req, res) => {
    const row = await TaskModel.findOne({ _id: String(req.params.id) }).lean<Record<string, unknown>>();
    if (!row) {
      res.status(404).json({ error: "Task not found." });
      return;
    }
    if (req.authUser!.role === "Volunteer") {
      const vol = await getVolunteerByUserId(req.authUser!._id);
      if (!vol || String(row.volunteerId) !== vol._id) {
        res.status(403).json({ error: "You can only access tasks assigned to you." });
        return;
      }
    }
    res.json({ task: mapTask(row) });
  })
);

app.post(
  "/api/tasks",
  requireDatabase,
  requireAuth(),
  requireRole("Administrator"),
  asyncHandler(async (req, res) => {
    const b = (req.body ?? {}) as Record<string, unknown>;
    const title = asString(b.title).trim();
    const volunteerId = asString(b.volunteerId).trim();
    if (!title || !volunteerId) {
      res.status(400).json({ error: "Task title and volunteerId are required." });
      return;
    }

    const volunteer = await VolunteerModel.findOne({ _id: volunteerId });
    if (!volunteer) {
      res.status(404).json({ error: "Volunteer not found." });
      return;
    }

    const task = await TaskModel.create({
      _id: genId("TASK"),
      title,
      description: asString(b.description),
      requestId: asOptNullableString(b.requestId),
      distributionId: asOptNullableString(b.distributionId),
      volunteerId,
      assignedBy: req.authUser!._id,
      collectionCenterId: asOptNullableString(b.collectionCenterId),
      resourceType: asOptNullableString(b.resourceType),
      quantity: b.quantity !== undefined ? asNumber(b.quantity, 1) : null,
      status: "Assigned",
      priority: ["Normal", "Urgent", "Critical"].includes(asString(b.priority))
        ? (asString(b.priority) as ITaskDoc["priority"])
        : "Normal",
      dueDate: asOptNullableString(b.dueDate) || getTodayStr(),
      completedAt: null,
      notes: asString(b.notes),
    });

    if (!volunteer.assignedTask.includes(task._id)) {
      volunteer.assignedTask.push(task._id);
      await volunteer.save();
    }

    await insertNotification(
      volunteer.userId,
      `New Task Assigned (${task._id})`,
      title,
      "Approved"
    );

    res.status(201).json({ task: mapTask(task.toObject() as unknown as Record<string, unknown>) });
  })
);

app.put(
  "/api/tasks/:id",
  requireDatabase,
  requireAuth(),
  requireRole("Administrator", "Volunteer"),
  asyncHandler(async (req, res) => {
    const task = await TaskModel.findOne({ _id: String(req.params.id) });
    if (!task) {
      res.status(404).json({ error: "Task not found." });
      return;
    }
    if (req.authUser!.role === "Volunteer") {
      const vol = await getVolunteerByUserId(req.authUser!._id);
      if (!vol || task.volunteerId !== vol._id) {
        res.status(403).json({ error: "You can only update tasks assigned to you." });
        return;
      }
    }
    const b = (req.body ?? {}) as Record<string, unknown>;
    if (req.authUser!.role === "Administrator") {
      if (b.title !== undefined) task.title = asString(b.title).trim();
      if (b.description !== undefined) task.description = asString(b.description);
      if (b.volunteerId !== undefined) task.volunteerId = asString(b.volunteerId).trim();
      if (b.priority && ["Normal", "Urgent", "Critical"].includes(asString(b.priority))) {
        task.priority = asString(b.priority) as ITaskDoc["priority"];
      }
      if (b.dueDate !== undefined) task.dueDate = asOptNullableString(b.dueDate);
    }
    if (b.notes !== undefined) task.notes = asString(b.notes);
    if (b.status && ["Assigned", "Accepted", "Collected", "In Transit", "Completed", "Cancelled"].includes(asString(b.status))) {
      task.status = asString(b.status) as ITaskDoc["status"];
      if (task.status === "Completed") task.completedAt = new Date().toISOString();
    }
    await task.save();
    res.json({ task: mapTask(task.toObject() as unknown as Record<string, unknown>) });
  })
);

app.patch(
  "/api/tasks/:id/status",
  requireDatabase,
  requireAuth(),
  requireRole("Volunteer", "Administrator"),
  asyncHandler(async (req, res) => {
    const task = await TaskModel.findOne({ _id: String(req.params.id) });
    if (!task) {
      res.status(404).json({ error: "Task not found." });
      return;
    }
    if (req.authUser!.role === "Volunteer") {
      const vol = await getVolunteerByUserId(req.authUser!._id);
      if (!vol || task.volunteerId !== vol._id) {
        res.status(403).json({ error: "You can only update tasks assigned to you." });
        return;
      }
    }

    const nextStatus = asString(req.body?.status) as ITaskDoc["status"];
    if (!["Assigned", "Accepted", "Collected", "In Transit", "Completed", "Cancelled"].includes(nextStatus)) {
      res.status(400).json({ error: "Invalid task status." });
      return;
    }

    const now = new Date().toISOString();
    task.status = nextStatus;
    if (req.body?.notes !== undefined) task.notes = asString(req.body.notes);
    if (req.body?.deliveryPhoto !== undefined) task.deliveryPhoto = asOptNullableString(req.body.deliveryPhoto);
    if (req.body?.beneficiaryConfirmed !== undefined) {
      task.beneficiaryConfirmed = Boolean(req.body.beneficiaryConfirmed);
    }
    if (req.body?.confirmationCode !== undefined) {
      task.confirmationCode = asOptNullableString(req.body.confirmationCode);
    }
    if (nextStatus === "Completed") {
      task.completedAt = now;
    }
    await task.save();

    // Sync linked distribution & request status when applicable
    const mappedDelivery = mapTaskStatusToDelivery(nextStatus);
    if (task.distributionId && mappedDelivery) {
      await syncDistributionAndRequestStatus(task.distributionId, mappedDelivery, {
        deliveryPhoto: task.deliveryPhoto,
        beneficiaryConfirmed: task.beneficiaryConfirmed,
        confirmationCode: task.confirmationCode,
      });
    } else if (task.requestId && nextStatus === "Completed") {
      await RequestModel.updateOne(
        { _id: task.requestId },
        { $set: { status: "Delivered", "timeline.delivered": now } }
      );
    }

    res.json({ task: mapTask(task.toObject() as unknown as Record<string, unknown>) });
  })
);

app.delete(
  "/api/tasks/:id",
  requireDatabase,
  requireAuth(),
  requireRole("Administrator"),
  asyncHandler(async (req, res) => {
    const id = String(req.params.id);
    const deleted = await TaskModel.findOneAndDelete({ _id: id });
    if (!deleted) {
      res.status(404).json({ error: "Task not found." });
      return;
    }
    res.json({ deleted: true, id });
  })
);

// ==================== DISTRIBUTIONS CRUD + ALLOCATE + STATUS ====================

async function syncDistributionAndRequestStatus(
  distId: string,
  status: DeliveryStatus,
  proof: {
    deliveryPhoto?: string | null;
    beneficiaryConfirmed?: boolean;
    confirmationCode?: string | null;
  } = {}
) {
  const dist = await DistributionModel.findOne({ _id: distId });
  if (!dist) return null;

  const now = new Date().toISOString();
  const todayStr = getTodayStr();

  dist.deliveryStatus = status;
  if (proof.deliveryPhoto !== undefined) dist.deliveryPhoto = proof.deliveryPhoto;
  if (proof.beneficiaryConfirmed !== undefined) {
    dist.beneficiaryConfirmed = Boolean(proof.beneficiaryConfirmed);
  }
  if (proof.confirmationCode !== undefined) dist.confirmationCode = proof.confirmationCode;
  await dist.save();

  // Keep corresponding TaskModel document synchronized
  const taskStatus: ITaskDoc["status"] =
    status === "Delivered"
      ? "Completed"
      : status === "Out for Delivery"
      ? "In Transit"
      : status === "Collected"
      ? "Collected"
      : "Assigned";
  await TaskModel.updateOne(
    { distributionId: distId },
    {
      $set: {
        status: taskStatus,
        deliveryPhoto: dist.deliveryPhoto ?? null,
        beneficiaryConfirmed: Boolean(dist.beneficiaryConfirmed),
        confirmationCode: dist.confirmationCode ?? null,
        ...(status === "Delivered" ? { completedAt: now } : {}),
      },
    }
  );

  let updatedVillage: Record<string, unknown> | null = null;
  let updatedSurvey: Record<string, unknown> | null = null;
  const helpReq = await RequestModel.findOne({ _id: dist.requestId });

  if (helpReq) {
    if (status === "Collected" || status === "Out for Delivery") {
      helpReq.timeline.outForDelivery = helpReq.timeline.outForDelivery || now;
      await helpReq.save();
    } else if (status === "Delivered") {
      helpReq.status = "Delivered";
      helpReq.timeline.outForDelivery = helpReq.timeline.outForDelivery || now;
      helpReq.timeline.delivered = now;
      await helpReq.save();

      const invFilter = dist.collectionCenterId
        ? { resourceType: dist.resourceType, collectionCenterId: dist.collectionCenterId }
        : { resourceType: dist.resourceType };
      const invDoc = await InventoryModel.findOne(invFilter);
      if (invDoc) {
        invDoc.allocatedQuantity = Math.max(0, invDoc.allocatedQuantity - dist.quantity);
        invDoc.lastUpdated = now;
        await invDoc.save();
      }

      const ben = await BeneficiaryModel.findOne({ _id: helpReq.beneficiaryId }).lean<
        Record<string, unknown>
      >();
      if (ben) {
        await insertNotification(
          ben.userId ? String(ben.userId) : null,
          `Delivery Completed (${dist.requestId})`,
          `Your ${dist.resourceType} package has been delivered.`,
          "Delivered"
        );
        const vilFilter: Record<string, unknown>[] = [];
        if (ben.villageId) vilFilter.push({ _id: String(ben.villageId) });
        if (ben.village) vilFilter.push({ name: String(ben.village) });
        if (vilFilter.length > 0) {
          updatedVillage = await VillageModel.findOneAndUpdate(
            { $or: vilFilter },
            { $set: { lastDeliveryDate: todayStr } },
            { new: true }
          ).lean<Record<string, unknown>>();
        }
      }

      if (helpReq.fieldSurveyId) {
        updatedSurvey = await FieldSurveyModel.findOneAndUpdate(
          { _id: helpReq.fieldSurveyId },
          { $set: { status: "Delivered" } },
          { new: true }
        ).lean<Record<string, unknown>>();
      }
    }
  }

  return {
    distribution: mapDistribution(dist.toObject() as unknown as Record<string, unknown>),
    request: helpReq ? mapRequest(helpReq.toObject() as unknown as Record<string, unknown>) : null,
    village: updatedVillage ? mapVillage(updatedVillage) : null,
    survey: updatedSurvey ? mapFieldSurvey(updatedSurvey) : null,
  };
}

app.get(
  "/api/distributions",
  requireDatabase,
  requireAuth(),
  asyncHandler(async (req, res) => {
    const authUser = req.authUser!;
    let query: Record<string, unknown> = {};
    if (authUser.role === "Volunteer") {
      const vol = await getVolunteerByUserId(authUser._id);
      if (!vol) {
        res.json({ distributions: [] });
        return;
      }
      query = { volunteerId: vol._id };
    } else if (authUser.role === "Beneficiary") {
      const bens = await BeneficiaryModel.find({ userId: authUser._id })
        .select("_id")
        .lean<Array<{ _id: string }>>();
      const reqs = await RequestModel.find({ beneficiaryId: { $in: bens.map((b) => b._id) } })
        .select("_id")
        .lean<Array<{ _id: string }>>();
      query = { requestId: { $in: reqs.map((r) => r._id) } };
    } else if (authUser.role !== "Administrator") {
      res.status(403).json({ error: "Access denied." });
      return;
    }

    const rows = await DistributionModel.find(query)
      .sort({ distributionDate: -1, _id: -1 })
      .lean<Array<Record<string, unknown>>>();
    res.json({ distributions: rows.map(mapDistribution) });
  })
);

app.post(
  "/api/distributions/allocate",
  requireDatabase,
  requireAuth(),
  requireRole("Administrator"),
  asyncHandler(async (req, res) => {
    const requestId = asString(req.body?.requestId).trim();
    const inventoryItemId = asString(req.body?.inventoryItemId).trim();
    const volunteerId = asString(req.body?.volunteerId).trim();
    const quantity = Math.floor(asNumber(req.body?.quantity, 0));

    if (!requestId || !inventoryItemId || !volunteerId || quantity <= 0) {
      res.status(400).json({
        error: "Valid request, inventory item, volunteer, and positive quantity are required.",
      });
      return;
    }

    const [invRow, helpReq, volunteer] = await Promise.all([
      InventoryModel.findOne({ _id: inventoryItemId }).lean<Record<string, unknown>>(),
      RequestModel.findOne({ _id: requestId }),
      VolunteerModel.findOne({ _id: volunteerId }),
    ]);

    if (!invRow || !helpReq || !volunteer) {
      res.status(404).json({
        error: "Selected request, inventory item, or volunteer was not found.",
      });
      return;
    }

    const now = new Date().toISOString();
    // Atomic conditional stock decrement to prevent overselling under concurrent requests
    const updatedInv = await InventoryModel.findOneAndUpdate(
      { _id: inventoryItemId, availableQuantity: { $gte: quantity } },
      {
        $inc: { availableQuantity: -quantity, allocatedQuantity: quantity },
        $set: { lastUpdated: now },
      },
      { new: true }
    ).lean<Record<string, unknown>>();

    if (!updatedInv) {
      const invItem = mapInventory(invRow);
      const [allInv, centers] = await Promise.all([
        InventoryModel.find({
          _id: { $ne: invItem._id },
          $or: [{ resourceType: invItem.resourceType }, { category: invItem.category }],
          availableQuantity: { $gte: quantity },
        }).lean<Array<Record<string, unknown>>>(),
        CollectionCenterModel.find().lean<Array<Record<string, unknown>>>(),
      ]);
      const mappedCenters = centers.map(mapCollectionCenter);
      let suggestedCenter:
        | { center: CollectionCenter; distanceKm: number; available: number }
        | undefined;
      if (allInv.length > 0) {
        const ranked = allInv
          .map(mapInventory)
          .map((item) => {
            const center = mappedCenters.find((c) => c._id === item.collectionCenterId);
            if (!center) return null;
            return {
              center,
              distanceKm: calculateDistanceKm(
                helpReq.latitude,
                helpReq.longitude,
                center.latitude,
                center.longitude
              ),
              available: item.availableQuantity,
            };
          })
          .filter(Boolean) as Array<{
          center: CollectionCenter;
          distanceKm: number;
          available: number;
        }>;
        ranked.sort((a, b) => a.distanceKm - b.distanceKm);
        suggestedCenter = ranked[0];
      }

      const suggestionText = suggestedCenter
        ? ` Nearest center with stock: ${suggestedCenter.center.name} (${suggestedCenter.distanceKm} km away, ${suggestedCenter.available} available).`
        : "";
      res.status(400).json({
        error: `Insufficient stock at ${invItem.storageLocation}: only ${invItem.availableQuantity} ${invItem.unit} available, but ${quantity} requested.${suggestionText}`,
        suggestedCenter,
      });
      return;
    }

    const invMapped = mapInventory(updatedInv);
    const distId = `DIST-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;

    const [movement, distribution, task] = await Promise.all([
      StockMovementModel.create({
        _id: genId("MOV"),
        inventoryId: invMapped._id,
        type: "OUT",
        quantity,
        reference: requestId,
        campaignId: helpReq.campaignId || null,
        reason: `Allocated to ${requestId} (${invMapped.storageLocation})`,
        performedBy: req.authUser!.name,
        date: now,
      }),
      DistributionModel.create({
        _id: distId,
        requestId,
        volunteerId,
        collectionCenterId: invMapped.collectionCenterId,
        resourceType: invMapped.resourceType,
        quantity,
        distributionDate: getTodayStr(),
        deliveryStatus: "Allocated",
        deliveryPhoto: null,
        beneficiaryConfirmed: false,
        confirmationCode: null,
      }),
      TaskModel.create({
        _id: `TASK-${distId}`,
        title: `Deliver ${invMapped.resourceType} (${quantity} ${invMapped.unit})`,
        description: `Collect from ${invMapped.storageLocation} and deliver for ${requestId}.`,
        requestId,
        distributionId: distId,
        volunteerId,
        assignedBy: req.authUser!._id,
        collectionCenterId: invMapped.collectionCenterId,
        resourceType: invMapped.resourceType,
        quantity,
        status: "Assigned",
        priority: helpReq.urgency,
        dueDate: getTodayStr(),
        completedAt: null,
        notes: "",
      }),
    ]);

    if (!volunteer.assignedTask.includes(distId)) {
      volunteer.assignedTask.push(distId);
      await volunteer.save();
    }

    helpReq.status = "Approved";
    helpReq.assignedVolunteerId = volunteerId;
    helpReq.timeline.verified = helpReq.timeline.verified || now;
    helpReq.timeline.allocated = now;
    await helpReq.save();

    const ben = await BeneficiaryModel.findOne({ _id: helpReq.beneficiaryId }).lean<{
      userId?: string | null;
    }>();
    if (ben?.userId) {
      await insertNotification(
        ben.userId,
        `Resources Allocated (${requestId})`,
        `${quantity} ${invMapped.unit} of ${invMapped.resourceType} allocated from ${invMapped.storageLocation}.`,
        "Approved"
      );
    }

    await insertNotification(
      volunteer.userId,
      `New Delivery Task (${distId})`,
      `Collect ${quantity} ${invMapped.unit} from ${invMapped.storageLocation} for ${requestId}.`,
      "Approved"
    );

    res.status(201).json({
      distribution: mapDistribution(distribution.toObject() as unknown as Record<string, unknown>),
      task: mapTask(task.toObject() as unknown as Record<string, unknown>),
      inventoryItem: invMapped,
      movement: mapStockMovement(movement.toObject() as unknown as Record<string, unknown>),
      request: mapRequest(helpReq.toObject() as unknown as Record<string, unknown>),
      volunteer: mapVolunteer(volunteer.toObject() as unknown as Record<string, unknown>),
    });
  })
);

app.patch(
  "/api/distributions/:id/status",
  requireDatabase,
  requireAuth(),
  requireRole("Volunteer", "Administrator"),
  asyncHandler(async (req, res) => {
    const distId = String(req.params.id);
    const status = asString(req.body?.status) as DeliveryStatus;
    if (!["Allocated", "Collected", "Out for Delivery", "Delivered"].includes(status)) {
      res.status(400).json({ error: "Invalid delivery status." });
      return;
    }

    const existing = await DistributionModel.findOne({ _id: distId }).lean<Record<string, unknown>>();
    if (!existing) {
      res.status(404).json({ error: "Distribution record not found." });
      return;
    }

    if (req.authUser!.role === "Volunteer") {
      const ownVol = await getVolunteerByUserId(req.authUser!._id);
      if (!ownVol || String(existing.volunteerId) !== ownVol._id) {
        res.status(403).json({
          error: "You are only authorized to update delivery tasks assigned to you.",
        });
        return;
      }
    }

    const result = await syncDistributionAndRequestStatus(distId, status, {
      deliveryPhoto:
        req.body?.deliveryPhoto !== undefined
          ? asOptNullableString(req.body.deliveryPhoto)
          : (existing.deliveryPhoto as string | null),
      beneficiaryConfirmed:
        req.body?.beneficiaryConfirmed !== undefined
          ? Boolean(req.body.beneficiaryConfirmed)
          : Boolean(existing.beneficiaryConfirmed),
      confirmationCode:
        req.body?.confirmationCode !== undefined
          ? asOptNullableString(req.body.confirmationCode)
          : (existing.confirmationCode as string | null),
    });

    const pub = await buildPublicPayload();
    res.json({
      ...result,
      publicStats: pub.publicStats,
      transparencyFeed: pub.transparencyFeed,
    });
  })
);

app.patch(
  "/api/distributions/:id/assign",
  requireDatabase,
  requireAuth(),
  requireRole("Administrator"),
  asyncHandler(async (req, res) => {
    const distId = String(req.params.id);
    const volunteerId = asString(req.body?.volunteerId).trim();

    const dist = await DistributionModel.findOne({ _id: distId });
    if (!dist) {
      res.status(404).json({ error: "Distribution record not found." });
      return;
    }

    dist.volunteerId = volunteerId;
    await dist.save();

    await VolunteerModel.updateMany(
      { assignedTask: distId },
      { $pull: { assignedTask: distId } }
    );

    if (volunteerId) {
      const vol = await VolunteerModel.findOneAndUpdate(
        { _id: volunteerId },
        { $addToSet: { assignedTask: distId } },
        { new: true }
      ).lean<{ userId?: string }>();
      await TaskModel.updateOne({ distributionId: distId }, { $set: { volunteerId } });
      await RequestModel.updateOne(
        { _id: dist.requestId },
        { $set: { assignedVolunteerId: volunteerId } }
      );
      if (vol?.userId) {
        await insertNotification(
          vol.userId,
          `Delivery Task Assigned (${distId})`,
          `Please collect and deliver ${dist.quantity} ${dist.resourceType} for ${dist.requestId}.`,
          "Approved"
        );
      }
    }

    const allVols = await VolunteerModel.find().sort({ _id: 1 }).lean<Array<Record<string, unknown>>>();
    res.json({
      distribution: mapDistribution(dist.toObject() as unknown as Record<string, unknown>),
      volunteers: allVols.map(mapVolunteer),
    });
  })
);

app.delete(
  "/api/distributions/:id",
  requireDatabase,
  requireAuth(),
  requireRole("Administrator"),
  asyncHandler(async (req, res) => {
    const id = String(req.params.id);
    const deleted = await DistributionModel.findOneAndDelete({ _id: id });
    if (!deleted) {
      res.status(404).json({ error: "Distribution not found." });
      return;
    }
    await TaskModel.deleteMany({ distributionId: id });
    await VolunteerModel.updateMany({ assignedTask: id }, { $pull: { assignedTask: id } });
    res.json({ deleted: true, id });
  })
);

// ==================== DISASTERS / CAMPAIGNS CRUD (BOTH /api/campaigns & /api/disasters) ====================

const listDisastersHandler: AsyncRoute = async (_req, res) => {
  const rows = await DisasterModel.find()
    .sort({ emergencyMode: -1, startDate: -1 })
    .lean<Array<Record<string, unknown>>>();
  const mapped = rows.map(mapCampaign);
  res.json({ campaigns: mapped, disasters: mapped });
};

const getDisasterHandler: AsyncRoute = async (req, res) => {
  const row = await DisasterModel.findOne({ _id: String(req.params.id) }).lean<
    Record<string, unknown>
  >();
  if (!row) {
    res.status(404).json({ error: "Disaster campaign not found." });
    return;
  }
  const mapped = mapCampaign(row);
  res.json({ campaign: mapped, disaster: mapped });
};

const createDisasterHandler: AsyncRoute = async (req, res) => {
  const b = (req.body ?? {}) as Record<string, unknown>;
  const title = asString(b.title).trim();
  const area = asString(b.area).trim();
  if (!title || !area) {
    res.status(400).json({ error: "Campaign title and affected area are required." });
    return;
  }
  const bannerImage = asString(b.bannerImage);
  if (!isSafeUrl(bannerImage)) {
    res.status(400).json({ error: "Banner image URL must use http(s) or a relative path." });
    return;
  }

  const emergencyMode = Boolean(b.emergencyMode);
  if (emergencyMode) {
    await DisasterModel.updateMany({}, { $set: { emergencyMode: false } });
  }

  const neededItems = Array.isArray(b.neededItems)
    ? (b.neededItems as CampaignNeededItem[])
    : [];

  const created = await DisasterModel.create({
    _id: genId("CAMP"),
    title,
    disasterType: (asString(b.disasterType) || "Flood") as
      | "Flood"
      | "Earthquake"
      | "Cyclone"
      | "Fire"
      | "Drought"
      | "Landslide"
      | "Pandemic",
    area,
    latitude: asNumber(b.latitude, 15.8497),
    longitude: asNumber(b.longitude, 74.4977),
    radiusKm: asNumber(b.radiusKm, 15),
    startDate: asString(b.startDate) || getTodayStr(),
    endDate: asString(b.endDate) || getTodayStr(),
    description: asString(b.description),
    urgency: (["Critical", "High", "Medium"].includes(asString(b.urgency))
      ? asString(b.urgency)
      : "High") as "Critical" | "High" | "Medium",
    neededItems,
    bannerImage,
    status: asString(b.status) === "Closed" ? "Closed" : "Active",
    emergencyMode,
    createdBy: req.authUser!._id,
    volunteersAssigned: [],
    updates: [],
  });

  const mapped = mapCampaign(created.toObject() as unknown as Record<string, unknown>);
  res.status(201).json({ campaign: mapped, disaster: mapped });
};

const updateDisasterHandler: AsyncRoute = async (req, res) => {
  const id = String(req.params.id);
  const camp = await DisasterModel.findOne({ _id: id });
  if (!camp) {
    res.status(404).json({ error: "Disaster campaign not found." });
    return;
  }

  const b = (req.body ?? {}) as Record<string, unknown>;
  if (b.bannerImage !== undefined && !isSafeUrl(asString(b.bannerImage))) {
    res.status(400).json({ error: "Invalid banner image URL." });
    return;
  }
  if (b.emergencyMode === true) {
    await DisasterModel.updateMany({ _id: { $ne: id } }, { $set: { emergencyMode: false } });
  }

  if (b.title !== undefined) camp.title = asString(b.title).trim();
  if (b.disasterType !== undefined) camp.disasterType = asString(b.disasterType) as typeof camp.disasterType;
  if (b.area !== undefined) camp.area = asString(b.area).trim();
  if (b.latitude !== undefined) camp.latitude = asNumber(b.latitude, camp.latitude);
  if (b.longitude !== undefined) camp.longitude = asNumber(b.longitude, camp.longitude);
  if (b.radiusKm !== undefined) camp.radiusKm = asNumber(b.radiusKm, camp.radiusKm);
  if (b.startDate !== undefined) camp.startDate = asString(b.startDate);
  if (b.endDate !== undefined) camp.endDate = asString(b.endDate);
  if (b.description !== undefined) camp.description = asString(b.description);
  if (b.urgency !== undefined) camp.urgency = asString(b.urgency) as typeof camp.urgency;
  if (b.neededItems !== undefined && Array.isArray(b.neededItems)) {
    camp.neededItems = b.neededItems as CampaignNeededItem[];
  }
  if (b.bannerImage !== undefined) camp.bannerImage = asString(b.bannerImage);
  if (b.status === "Active" || b.status === "Closed") camp.status = b.status;
  if (b.emergencyMode !== undefined) camp.emergencyMode = Boolean(b.emergencyMode);

  await camp.save();
  const mapped = mapCampaign(camp.toObject() as unknown as Record<string, unknown>);
  res.json({ campaign: mapped, disaster: mapped });
};

const deleteDisasterHandler: AsyncRoute = async (req, res) => {
  const id = String(req.params.id);
  const deleted = await DisasterModel.findOneAndDelete({ _id: id });
  if (!deleted) {
    res.status(404).json({ error: "Disaster campaign not found." });
    return;
  }
  res.json({ deleted: true, id });
};

const postDisasterUpdateHandler: AsyncRoute = async (req, res) => {
  const id = String(req.params.id);
  const title = asString(req.body?.title).trim();
  const message = asString(req.body?.message).trim();
  if (!title || !message) {
    res.status(400).json({ error: "Update title and message are required." });
    return;
  }

  const camp = await DisasterModel.findOneAndUpdate(
    { _id: id },
    {
      $push: {
        updates: {
          $each: [{ id: genId("UPD"), date: getTodayStr(), title, message }],
          $position: 0,
        },
      },
    },
    { new: true }
  ).lean<Record<string, unknown>>();

  if (!camp) {
    res.status(404).json({ error: "Disaster campaign not found." });
    return;
  }
  const mapped = mapCampaign(camp);
  res.status(201).json({ campaign: mapped, disaster: mapped });
};

const volunteerDisasterHandler: AsyncRoute = async (req, res) => {
  const campaignId = String(req.params.id);
  let volId = asString(req.body?.volunteerId).trim();
  if (!volId && req.authUser?.role === "Volunteer") {
    const vol = await getVolunteerByUserId(req.authUser._id);
    if (vol) volId = vol._id;
  }
  if (!volId) {
    volId = genId("guest_vol");
  }

  const camp = await DisasterModel.findOneAndUpdate(
    { _id: campaignId },
    { $addToSet: { volunteersAssigned: volId } },
    { new: true }
  ).lean<Record<string, unknown>>();

  if (!camp) {
    res.status(404).json({ error: "Campaign not found." });
    return;
  }
  const mapped = mapCampaign(camp);
  res.json({ campaign: mapped, disaster: mapped });
};

for (const base of ["/api/campaigns", "/api/disasters"]) {
  app.get(base, requireDatabase, asyncHandler(listDisastersHandler));
  app.get(`${base}/:id`, requireDatabase, asyncHandler(getDisasterHandler));
  app.post(
    base,
    requireDatabase,
    requireAuth(),
    requireRole("Administrator"),
    asyncHandler(createDisasterHandler)
  );
  app.put(
    `${base}/:id`,
    requireDatabase,
    requireAuth(),
    requireRole("Administrator"),
    asyncHandler(updateDisasterHandler)
  );
  app.delete(
    `${base}/:id`,
    requireDatabase,
    requireAuth(),
    requireRole("Administrator"),
    asyncHandler(deleteDisasterHandler)
  );
  app.post(
    `${base}/:id/updates`,
    requireDatabase,
    requireAuth(),
    requireRole("Administrator"),
    asyncHandler(postDisasterUpdateHandler)
  );
  app.post(`${base}/:id/volunteer`, requireDatabase, optionalAuth(), asyncHandler(volunteerDisasterHandler));
}

// ==================== COLLECTION CENTERS ====================

app.get(
  "/api/collection-centers",
  requireDatabase,
  asyncHandler(async (_req, res) => {
    const rows = await CollectionCenterModel.find()
      .sort({ _id: 1 })
      .lean<Array<Record<string, unknown>>>();
    res.json({ centers: rows.map(mapCollectionCenter) });
  })
);

app.post(
  "/api/collection-centers",
  requireDatabase,
  requireAuth(),
  requireRole("Administrator"),
  asyncHandler(async (req, res) => {
    const b = (req.body ?? {}) as Record<string, unknown>;
    const name = asString(b.name).trim();
    const address = asString(b.address).trim();
    if (!name || !address) {
      res.status(400).json({ error: "Center name and address are required." });
      return;
    }
    const center = await CollectionCenterModel.create({
      _id: genId("CTR"),
      name,
      address,
      latitude: asNumber(b.latitude, 15.8497),
      longitude: asNumber(b.longitude, 74.4977),
      contactPerson: asString(b.contactPerson),
      phone: asString(b.phone),
      openingHours: asString(b.openingHours || "8:00 AM - 8:00 PM"),
    });
    res.status(201).json({
      center: mapCollectionCenter(center.toObject() as unknown as Record<string, unknown>),
    });
  })
);

app.put(
  "/api/collection-centers/:id",
  requireDatabase,
  requireAuth(),
  requireRole("Administrator"),
  asyncHandler(async (req, res) => {
    const id = String(req.params.id);
    const existing = await CollectionCenterModel.findOne({ _id: id });
    if (!existing) {
      res.status(404).json({ error: "Collection center not found." });
      return;
    }
    const b = (req.body ?? {}) as Record<string, unknown>;
    if (b.name !== undefined) existing.name = asString(b.name).trim();
    if (b.address !== undefined) existing.address = asString(b.address).trim();
    if (b.latitude !== undefined) existing.latitude = asNumber(b.latitude, existing.latitude);
    if (b.longitude !== undefined) existing.longitude = asNumber(b.longitude, existing.longitude);
    if (b.contactPerson !== undefined) existing.contactPerson = asString(b.contactPerson);
    if (b.phone !== undefined) existing.phone = asString(b.phone);
    if (b.openingHours !== undefined) existing.openingHours = asString(b.openingHours);
    await existing.save();

    res.json({
      center: mapCollectionCenter(existing.toObject() as unknown as Record<string, unknown>),
    });
  })
);

// ==================== NOTIFICATIONS CRUD ====================

app.get(
  "/api/notifications",
  requireDatabase,
  requireAuth(),
  asyncHandler(async (req, res) => {
    const rows = await NotificationModel.find({ userId: req.authUser!._id })
      .sort({ createdAt: -1, _id: -1 })
      .lean<Array<Record<string, unknown>>>();
    res.json({ notifications: rows.map(mapNotification) });
  })
);

app.post(
  "/api/notifications",
  requireDatabase,
  requireAuth(),
  requireRole("Administrator"),
  asyncHandler(async (req, res) => {
    const b = (req.body ?? {}) as Record<string, unknown>;
    const userId = asString(b.userId).trim();
    const title = asString(b.title).trim();
    const message = asString(b.message).trim();
    if (!userId || !title || !message) {
      res.status(400).json({ error: "userId, title, and message are required." });
      return;
    }
    const type = ["Pending", "Approved", "Rejected", "Delivered"].includes(asString(b.type))
      ? (asString(b.type) as "Pending" | "Approved" | "Rejected" | "Delivered")
      : "Pending";
    const doc = await NotificationModel.create({
      _id: genId("NOTIF"),
      userId,
      title,
      message,
      type,
      createdAt: new Date().toISOString(),
      read: false,
    });
    res.status(201).json({
      notification: mapNotification(doc.toObject() as unknown as Record<string, unknown>),
    });
  })
);

app.patch(
  "/api/notifications/:id/read",
  requireDatabase,
  requireAuth(),
  asyncHandler(async (req, res) => {
    const notifId = String(req.params.id);
    const updated = await NotificationModel.findOneAndUpdate(
      { _id: notifId, userId: req.authUser!._id },
      { $set: { read: true } },
      { new: true }
    ).lean();
    if (!updated) {
      res.status(404).json({ error: "Notification not found." });
      return;
    }
    res.json({ ok: true });
  })
);

app.patch(
  "/api/notifications/read-all",
  requireDatabase,
  requireAuth(),
  asyncHandler(async (req, res) => {
    await NotificationModel.updateMany(
      { userId: req.authUser!._id, read: false },
      { $set: { read: true } }
    );
    res.json({ ok: true });
  })
);

app.delete(
  "/api/notifications/:id",
  requireDatabase,
  requireAuth(),
  asyncHandler(async (req, res) => {
    const notifId = String(req.params.id);
    const query =
      req.authUser!.role === "Administrator"
        ? { _id: notifId }
        : { _id: notifId, userId: req.authUser!._id };
    const deleted = await NotificationModel.findOneAndDelete(query);
    if (!deleted) {
      res.status(404).json({ error: "Notification not found." });
      return;
    }
    res.json({ deleted: true, id: notifId });
  })
);

// ==================== ASSISTED BENEFICIARIES, VILLAGES, VISITS & SURVEYS ====================

app.get(
  "/api/beneficiaries",
  requireDatabase,
  requireAuth(),
  requireRole("Administrator", "Volunteer"),
  asyncHandler(async (req, res) => {
    let query: Record<string, unknown> = {};
    if (req.authUser!.role === "Volunteer") {
      const vol = await getVolunteerByUserId(req.authUser!._id);
      if (!vol) {
        res.json({ beneficiaries: [] });
        return;
      }
      query = { createdByVolunteerId: vol._id };
    }
    const rows = await BeneficiaryModel.find(query)
      .sort({ _id: -1 })
      .lean<Array<Record<string, unknown>>>();
    res.json({ beneficiaries: rows.map(mapBeneficiary) });
  })
);

app.post(
  "/api/beneficiaries/assisted",
  requireDatabase,
  requireAuth(),
  requireRole("Volunteer", "Administrator"),
  asyncHandler(async (req, res) => {
    const b = (req.body ?? {}) as Record<string, unknown>;
    const name = asString(b.beneficiaryName).trim();
    const address = asString(b.address).trim();
    if (!name || !address) {
      res.status(400).json({ error: "Beneficiary name and address are required." });
      return;
    }

    const ownVol =
      req.authUser!.role === "Volunteer" ? await getVolunteerByUserId(req.authUser!._id) : null;

    const ben = await BeneficiaryModel.create({
      _id: genId("BEN"),
      userId: null,
      beneficiaryName: name,
      beneficiaryType: (asString(b.beneficiaryType) || "Family") as
        | "Individual"
        | "Family"
        | "Old-Age Home"
        | "Orphanage"
        | "Ashram / Shelter"
        | "Village / Rural Community",
      address,
      contactNumber: asString(b.contactNumber),
      contactPerson: asOptNullableString(b.contactPerson) ?? undefined,
      registrationNumber: asOptNullableString(b.registrationNumber) ?? undefined,
      rationCardNumber: asOptNullableString(b.rationCardNumber) ?? undefined,
      age: b.age ? asNumber(b.age) : undefined,
      gender: asOptNullableString(b.gender) ?? undefined,
      numberOfPeople: asNumber(b.numberOfPeople, 1),
      numberOfChildren: b.numberOfChildren ? asNumber(b.numberOfChildren) : undefined,
      numberOfElderly: b.numberOfElderly ? asNumber(b.numberOfElderly) : undefined,
      numberOfStaff: b.numberOfStaff ? asNumber(b.numberOfStaff) : undefined,
      ageGroups: asOptNullableString(b.ageGroups) ?? undefined,
      specialNeeds: asOptNullableString(b.specialNeeds) ?? undefined,
      village: asOptNullableString(b.village) ?? undefined,
      villageId: asOptNullableString(b.villageId) ?? undefined,
      panchayat: asOptNullableString(b.panchayat) ?? undefined,
      taluk: asOptNullableString(b.taluk) ?? undefined,
      district: asString(b.district || "Belagavi"),
      nearestTown: asOptNullableString(b.nearestTown) ?? undefined,
      population: b.population ? asNumber(b.population) : undefined,
      households: b.households ? asNumber(b.households) : undefined,
      latitude: asNumber(b.latitude, 15.8497),
      longitude: asNumber(b.longitude, 74.4977),
      isAssisted: true,
      createdByVolunteerId: ownVol?._id || asOptNullableString(b.createdByVolunteerId),
    });

    res.status(201).json({
      beneficiary: mapBeneficiary(ben.toObject() as unknown as Record<string, unknown>),
    });
  })
);

app.post(
  "/api/villages",
  requireDatabase,
  requireAuth(),
  requireRole("Volunteer", "Administrator"),
  asyncHandler(async (req, res) => {
    const b = (req.body ?? {}) as Record<string, unknown>;
    const name = asString(b.name).trim();
    if (!name) {
      res.status(400).json({ error: "Village name is required." });
      return;
    }

    const village = await VillageModel.create({
      _id: genId("VIL"),
      name,
      panchayat: asOptNullableString(b.panchayat),
      taluk: asString(b.taluk || "Belagavi"),
      district: asString(b.district || "Belagavi"),
      nearestTown: asOptNullableString(b.nearestTown),
      population: asNumber(b.population, 0),
      households: asNumber(b.households, 0),
      contactPerson: asString(b.contactPerson),
      phone: asString(b.phone),
      latitude: asNumber(b.latitude, 15.8497),
      longitude: asNumber(b.longitude, 74.4977),
      lastVisitDate: null,
      lastDeliveryDate: null,
    });

    res.status(201).json({
      village: mapVillage(village.toObject() as unknown as Record<string, unknown>),
    });
  })
);

app.post(
  "/api/field-visits",
  requireDatabase,
  requireAuth(),
  requireRole("Administrator"),
  asyncHandler(async (req, res) => {
    const b = (req.body ?? {}) as Record<string, unknown>;
    const targetName = asString(b.targetName).trim();
    const volunteerId = asString(b.volunteerId).trim();
    if (!targetName || !volunteerId) {
      res.status(400).json({ error: "Target name and volunteer are required." });
      return;
    }

    const vol = await VolunteerModel.findOne({ _id: volunteerId }).lean<{ userId?: string }>();
    if (!vol) {
      res.status(404).json({ error: "Volunteer not found." });
      return;
    }

    const visit = await FieldVisitModel.create({
      _id: genId("FV"),
      villageId: asOptNullableString(b.villageId),
      beneficiaryId: asOptNullableString(b.beneficiaryId),
      targetType: asString(b.targetType) === "Institution" ? "Institution" : "Village",
      targetName,
      taluk: asOptNullableString(b.taluk),
      district: asString(b.district || "Belagavi"),
      latitude: asNumber(b.latitude, 15.8497),
      longitude: asNumber(b.longitude, 74.4977),
      volunteerId,
      plannedDate: asString(b.plannedDate) || getTodayStr(),
      completedDate: null,
      status: "Planned",
      route: asString(b.route),
      notes: asOptNullableString(b.notes),
    });

    await insertNotification(
      vol.userId,
      `New Field Visit Assigned (${visit._id})`,
      `Visit ${visit.targetName} on ${visit.plannedDate}.`,
      "Approved"
    );

    res.status(201).json({
      visit: mapFieldVisit(visit.toObject() as unknown as Record<string, unknown>),
    });
  })
);

app.patch(
  "/api/field-visits/:id/status",
  requireDatabase,
  requireAuth(),
  requireRole("Volunteer", "Administrator"),
  asyncHandler(async (req, res) => {
    const id = String(req.params.id);
    const status = asString(req.body?.status) as FieldVisitStatus;
    if (!["Planned", "In Progress", "Completed"].includes(status)) {
      res.status(400).json({ error: "Invalid field visit status." });
      return;
    }

    const visit = await FieldVisitModel.findOne({ _id: id });
    if (!visit) {
      res.status(404).json({ error: "Field visit not found." });
      return;
    }

    if (req.authUser!.role === "Volunteer") {
      const ownVol = await getVolunteerByUserId(req.authUser!._id);
      if (!ownVol || visit.volunteerId !== ownVol._id) {
        res.status(403).json({
          error: "You are only authorized to update your own assigned field visits.",
        });
        return;
      }
    }

    const completedDate = status === "Completed" ? getTodayStr() : visit.completedDate ?? null;
    visit.status = status;
    visit.completedDate = completedDate;
    await visit.save();

    if (status === "Completed" && visit.villageId) {
      await VillageModel.updateOne(
        { _id: visit.villageId },
        { $set: { lastVisitDate: getTodayStr() } }
      );
    }

    res.json({ visitId: id, status, completedDate });
  })
);

app.post(
  "/api/field-surveys",
  requireDatabase,
  requireAuth(),
  requireRole("Volunteer", "Administrator"),
  asyncHandler(async (req, res) => {
    const b = (req.body ?? {}) as Record<string, unknown>;
    const authUser = req.authUser!;
    const ownVol = authUser.role === "Volunteer" ? await getVolunteerByUserId(authUser._id) : null;
    const volunteerId = ownVol?._id || asString(b.volunteerId || "vol_01");
    const status = (["Draft", "Pending Sync", "Submitted"].includes(asString(b.status))
      ? asString(b.status)
      : "Submitted") as FieldSurveyStatus;
    const id = asString(b._id).trim() || genId("FS");
    const now = new Date().toISOString();

    const existing = await FieldSurveyModel.findOne({ _id: id });
    if (existing) {
      if (authUser.role === "Volunteer" && existing.volunteerId !== ownVol?._id) {
        res.status(403).json({ error: "Access denied for this survey." });
        return;
      }
      existing.visitId = asString(b.visitId || existing.visitId);
      existing.villageId = asOptNullableString(b.villageId);
      existing.beneficiaryId = asOptNullableString(b.beneficiaryId);
      existing.beneficiaryType = (asString(b.beneficiaryType) || existing.beneficiaryType) as typeof existing.beneficiaryType;
      existing.beneficiaryName = asString(b.beneficiaryName || existing.beneficiaryName);
      existing.villageName = asString(b.villageName);
      existing.taluk = asString(b.taluk);
      existing.district = asString(b.district || "Belagavi");
      existing.contactPerson = asString(b.contactPerson);
      existing.phone = asString(b.phone);
      existing.households = Array.isArray(b.households) ? (b.households as Array<Record<string, unknown>>) : [];
      existing.itemsNeeded = Array.isArray(b.itemsNeeded) ? (b.itemsNeeded as Array<{ itemName: string; quantity: number }>) : [];
      existing.peopleAffected = asNumber(b.peopleAffected, 1);
      existing.durationDays = asNumber(b.durationDays, 3);
      existing.urgency = (["Normal", "Urgent", "Critical"].includes(asString(b.urgency)) ? asString(b.urgency) : "Normal") as UrgencyLevel;
      existing.situationFlags = Array.isArray(b.situationFlags) ? b.situationFlags.map(String) : [];
      existing.notes = asString(b.notes);
      existing.voiceTranscript = asString(b.voiceTranscript);
      existing.photos = Array.isArray(b.photos) ? b.photos.map(String) : [];
      existing.latitude = asNumber(b.latitude, 15.8497);
      existing.longitude = asNumber(b.longitude, 74.4977);
      existing.consentGiven = b.consentGiven !== false;
      existing.status = status;
      existing.syncedAt = status === "Submitted" ? now : existing.syncedAt;
      await existing.save();

      res.status(200).json({
        survey: mapFieldSurvey(existing.toObject() as unknown as Record<string, unknown>),
      });
      return;
    }

    const created = await FieldSurveyModel.create({
      _id: id,
      visitId: asString(b.visitId),
      volunteerId,
      villageId: asOptNullableString(b.villageId),
      beneficiaryId: asOptNullableString(b.beneficiaryId),
      beneficiaryType: (asString(b.beneficiaryType) || "Family") as
        | "Individual"
        | "Family"
        | "Old-Age Home"
        | "Orphanage"
        | "Ashram / Shelter"
        | "Village / Rural Community",
      beneficiaryName: asString(b.beneficiaryName || "Community Group"),
      villageName: asString(b.villageName),
      taluk: asString(b.taluk),
      district: asString(b.district || "Belagavi"),
      contactPerson: asString(b.contactPerson),
      phone: asString(b.phone),
      households: Array.isArray(b.households) ? (b.households as Array<Record<string, unknown>>) : [],
      itemsNeeded: Array.isArray(b.itemsNeeded) ? (b.itemsNeeded as Array<{ itemName: string; quantity: number }>) : [],
      peopleAffected: asNumber(b.peopleAffected, 1),
      durationDays: asNumber(b.durationDays, 3),
      urgency: (["Normal", "Urgent", "Critical"].includes(asString(b.urgency)) ? asString(b.urgency) : "Normal") as UrgencyLevel,
      situationFlags: Array.isArray(b.situationFlags) ? b.situationFlags.map(String) : [],
      notes: asString(b.notes),
      voiceTranscript: asString(b.voiceTranscript),
      photos: Array.isArray(b.photos) ? b.photos.map(String) : [],
      latitude: asNumber(b.latitude, 15.8497),
      longitude: asNumber(b.longitude, 74.4977),
      consentGiven: b.consentGiven !== false,
      status,
      adminFeedback: null,
      rejectionReason: null,
      createdRequestIds: [],
      collectedOffline: Boolean(b.collectedOffline),
      createdAt: now,
      syncedAt: status === "Submitted" ? now : null,
    });

    if (status === "Submitted") {
      if (created.villageId) {
        await VillageModel.updateOne(
          { _id: created.villageId },
          { $set: { lastVisitDate: getTodayStr() } }
        );
      }
      await notifyActiveAdmins(
        `New Field Survey Submitted (${id})`,
        `${created.beneficiaryName} (${created.villageName}) — ${created.urgency} urgency.`,
        "Pending"
      );
    }

    res.status(201).json({
      survey: mapFieldSurvey(created.toObject() as unknown as Record<string, unknown>),
    });
  })
);

app.delete(
  "/api/field-surveys/:id",
  requireDatabase,
  requireAuth(),
  requireRole("Volunteer", "Administrator"),
  asyncHandler(async (req, res) => {
    const id = String(req.params.id);
    const survey = await FieldSurveyModel.findOne({ _id: id }).lean<Record<string, unknown>>();
    if (!survey) {
      res.status(404).json({ error: "Field survey not found." });
      return;
    }
    if (req.authUser!.role === "Volunteer") {
      const ownVol = await getVolunteerByUserId(req.authUser!._id);
      if (!ownVol || String(survey.volunteerId) !== ownVol._id) {
        res.status(403).json({ error: "You can only delete your own survey drafts." });
        return;
      }
    }
    await FieldSurveyModel.deleteOne({ _id: id });
    res.json({ deleted: true, id });
  })
);

app.patch(
  "/api/field-surveys/:id/review",
  requireDatabase,
  requireAuth(),
  requireRole("Administrator"),
  asyncHandler(async (req, res) => {
    const id = String(req.params.id);
    const decision = asString(req.body?.decision);
    const note = asString(req.body?.note).trim();

    if (!["approve", "reject", "request_info"].includes(decision)) {
      res.status(400).json({ error: "Invalid review decision." });
      return;
    }

    const survey = await FieldSurveyModel.findOne({ _id: id });
    if (!survey) {
      res.status(404).json({ error: "Field survey not found." });
      return;
    }

    const volRow = await VolunteerModel.findOne({ _id: survey.volunteerId }).lean<{
      userId?: string;
    }>();
    let createdBeneficiary = null;
    const createdRequests = [];
    const now = new Date().toISOString();

    if (decision === "approve") {
      let linkedBenId = survey.beneficiaryId || null;
      if (!linkedBenId) {
        linkedBenId = genId("BEN");
        const benDoc = await BeneficiaryModel.create({
          _id: linkedBenId,
          userId: null,
          beneficiaryName: survey.beneficiaryName || survey.villageName,
          beneficiaryType: survey.beneficiaryType,
          address: `${survey.villageName}, ${survey.taluk} Taluk, ${survey.district}`,
          contactNumber: survey.phone,
          contactPerson: survey.contactPerson,
          numberOfPeople: survey.peopleAffected,
          village: survey.villageName,
          villageId: survey.villageId || undefined,
          taluk: survey.taluk,
          district: survey.district,
          latitude: survey.latitude,
          longitude: survey.longitude,
          isAssisted: true,
          createdByVolunteerId: survey.volunteerId,
        });
        createdBeneficiary = mapBeneficiary(benDoc.toObject() as unknown as Record<string, unknown>);
      }

      const items = survey.itemsNeeded.length
        ? survey.itemsNeeded
        : [{ itemName: "Food", quantity: Math.max(1, survey.peopleAffected) }];
      const generatedIds: string[] = [];

      for (const item of items) {
        const reqId = `REQ-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
        const desc = [
          `Field Survey ${survey._id} (${survey.beneficiaryType}): ${survey.notes}`,
          survey.voiceTranscript ? `Voice note: "${survey.voiceTranscript}"` : "",
        ]
          .filter(Boolean)
          .join(" | ");
        const reqDoc = await RequestModel.create({
          _id: reqId,
          beneficiaryId: linkedBenId,
          resourceType: item.itemName,
          quantity: item.quantity,
          description: desc,
          requestDate: getTodayStr(),
          location: `${survey.villageName}, ${survey.taluk}, ${survey.district}`,
          latitude: survey.latitude,
          longitude: survey.longitude,
          urgency: survey.urgency,
          status: "Approved",
          campaignId: null,
          isPriority: survey.urgency === "Critical",
          voiceInputUsed: Boolean(survey.voiceTranscript),
          rejectionReason: "",
          timeline: {
            submitted: survey.createdAt,
            verified: now,
            allocated: null,
            outForDelivery: null,
            delivered: null,
          },
          submittedBy: volRow?.userId || req.authUser!._id,
          submittedVia: "Volunteer Field Visit",
          peopleToServe: survey.peopleAffected,
          durationDays: survey.durationDays,
          fieldSurveyId: survey._id,
          photos: survey.photos ?? [],
          situationNotes: survey.notes,
          situationFlags: survey.situationFlags ?? [],
          verifiedByVolunteerId: survey.volunteerId,
        });
        generatedIds.push(reqId);
        createdRequests.push(mapRequest(reqDoc.toObject() as unknown as Record<string, unknown>));
      }

      survey.status = "Verified";
      survey.beneficiaryId = linkedBenId;
      survey.createdRequestIds = generatedIds;
      survey.adminFeedback = note || "Verified & converted to relief request(s).";
      await survey.save();

      await insertNotification(
        volRow?.userId,
        `Field Survey ${id} Verified`,
        `Converted into ${generatedIds.length} relief request(s): ${generatedIds.join(", ")}.`,
        "Approved"
      );
    } else if (decision === "reject") {
      survey.status = "Rejected";
      survey.rejectionReason = note || "Rejected by coordinator";
      await survey.save();

      await insertNotification(
        volRow?.userId,
        `Field Survey ${id} Rejected`,
        note || "Please contact coordinator for clarification.",
        "Rejected"
      );
    } else {
      survey.status = "Draft";
      survey.adminFeedback = note || "More details needed (clarify quantities or phone).";
      await survey.save();

      await insertNotification(
        volRow?.userId,
        `More Info Needed on ${id}`,
        note || "Coordinator asked for additional field details. Re-open from My Surveys.",
        "Pending"
      );
    }

    const pub = await buildPublicPayload();
    res.json({
      survey: mapFieldSurvey(survey.toObject() as unknown as Record<string, unknown>),
      createdBeneficiary,
      createdRequests,
      publicStats: pub.publicStats,
      transparencyFeed: pub.transparencyFeed,
    });
  })
);

// ==================== SERVER-SIDE VOICE TRANSCRIPTION ====================

app.post(
  "/api/voice/transcribe",
  requireDatabase,
  requireAuth(),
  requireRole("Beneficiary", "Volunteer", "Administrator"),
  asyncHandler(async (req, res) => {
    if (!ai) {
      res.status(503).json({
        error: "Voice transcription service is unavailable because GEMINI_API_KEY is not configured.",
      });
      return;
    }

    const rawBase64 = asString(req.body?.audioBase64).trim();
    const rawMime = asString(req.body?.mimeType || "audio/webm").trim();
    const cleanMime = rawMime.split(";")[0].trim().toLowerCase();
    const langCode = asString(req.body?.language || "en");

    if (!rawBase64 || !cleanMime.startsWith("audio/")) {
      res.status(400).json({ error: "Valid audio recording data is required." });
      return;
    }

    const langLabel = langCode === "kn" ? "Kannada" : langCode === "hi" ? "Hindi" : "English";

    try {
      const response = await ai.models.generateContent({
        model: "gemini-3.5-transcribe",
        contents: {
          parts: [
            { inlineData: { mimeType: cleanMime, data: rawBase64 } },
            {
              text: `Transcribe the spoken emergency relief request or field note accurately in ${langLabel}. Return only the clean transcribed text with punctuation and no extra commentary.`,
            },
          ],
        },
      });

      const transcript = (response.text ?? "").trim();
      if (!transcript) {
        res.status(422).json({
          error: "No speech was detected in the recording. Please speak clearly and try again.",
        });
        return;
      }

      res.json({ transcript });
    } catch (err) {
      console.error("[SevaSetu Voice Transcribe Error]", err);
      res.status(502).json({
        error:
          err instanceof Error
            ? `Voice transcription failed: ${err.message}`
            : "Voice transcription failed. Please try again or type your request.",
      });
    }
  })
);

// Catch unknown /api routes with clean JSON 404
app.use("/api", (_req: Request, res: Response) => {
  res.status(404).json({ error: "API endpoint not found." });
});

// Express JSON error boundary
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error("[SevaSetu Server Error]", err);
  res.status(500).json({ error: "An internal server error occurred. Please try again." });
});

async function startServer(): Promise<void> {
  // Attempt MongoDB Atlas connection cleanly at boot (will retry lazily if secret added later)
  await connectMongoDB();

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), "dist");
    app.use(express.static(distDir));
    app.get("*", (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`SevaSetu portal running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start SevaSetu server:", err);
  process.exit(1);
});
