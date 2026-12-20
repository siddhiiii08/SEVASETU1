import crypto from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import type { User, UserRole } from "../src/types/models.ts";
import { UserModel } from "./models.ts";

export interface AuthenticatedRequest extends Request {
  authUser?: User;
}

interface TokenPayload {
  sub: string;
  role: UserRole;
  iat: number;
  exp: number;
}

const TOKEN_TTL_MS = 24 * 60 * 60 * 1000;
const EPHEMERAL_SECRET = crypto.randomBytes(32).toString("hex");

function getSigningSecret(): string {
  const configured = process.env.SESSION_SECRET?.trim();
  return configured && configured.length >= 16 ? configured : EPHEMERAL_SECRET;
}

export function isAdminEnvConfigured(): boolean {
  const passcode = process.env.ADMIN_PASSCODE?.trim();
  const envPass = process.env.ADMIN_PASSWORD?.trim();
  return Boolean((passcode && passcode.length > 0) || (envPass && envPass.length > 0));
}

export function getConfiguredAdminEmail(): string | null {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  return email && email.length > 0 ? email : null;
}

export function verifyEnvAdminPasscode(candidate: string): boolean {
  const passcode = process.env.ADMIN_PASSCODE?.trim();
  if (!passcode || !candidate) return false;
  const a = crypto.createHash("sha256").update(candidate).digest();
  const b = crypto.createHash("sha256").update(passcode).digest();
  return crypto.timingSafeEqual(a, b);
}

export function verifyEnvAdminPassword(candidate: string): boolean {
  const envPass = process.env.ADMIN_PASSWORD?.trim();
  if (!envPass || !candidate) return false;
  const a = crypto.createHash("sha256").update(candidate).digest();
  const b = crypto.createHash("sha256").update(envPass).digest();
  return crypto.timingSafeEqual(a, b);
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string | null | undefined): boolean {
  if (!storedHash || !password) return false;
  const parts = storedHash.split(":");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHex, "hex");
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function signAuthToken(user: { _id: string; role: UserRole }): string {
  const now = Date.now();
  const payload: TokenPayload = {
    sub: user._id,
    role: user.role,
    iat: now,
    exp: now + TOKEN_TTL_MS,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const signature = crypto
    .createHmac("sha256", getSigningSecret())
    .update(encodedPayload)
    .digest("base64url");
  return `${encodedPayload}.${signature}`;
}

export function verifyAuthToken(token: string): TokenPayload | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encodedPayload, signature] = parts;
  if (!encodedPayload || !signature) return null;

  const expectedSig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(encodedPayload)
    .digest("base64url");

  const sigBuf = Buffer.from(signature, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encodedPayload, "base64url").toString("utf8")
    ) as TokenPayload;
    if (!parsed?.sub || !parsed?.role || typeof parsed.exp !== "number") return null;
    if (parsed.exp <= Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function sanitizeUser(row: Record<string, unknown>): User {
  return {
    _id: String(row._id),
    name: String(row.name ?? ""),
    email: String(row.email ?? ""),
    phone: String(row.phone ?? ""),
    role: row.role as UserRole,
    address: String(row.address ?? ""),
    location: String(row.location ?? ""),
    latitude: Number(row.latitude ?? 15.8497),
    longitude: Number(row.longitude ?? 74.4977),
    active: Boolean(row.active),
  };
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) return null;
  const token = header.slice(7).trim();
  return token.length > 0 ? token : null;
}

export function requireAuth() {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const token = extractBearerToken(req);
      if (!token) {
        res.status(401).json({ error: "Authentication required. Please sign in." });
        return;
      }

      const payload = verifyAuthToken(token);
      if (!payload || typeof payload.sub !== "string") {
        res.status(401).json({ error: "Session expired or invalid. Please sign in again." });
        return;
      }

      const row = await UserModel.findOne({ _id: String(payload.sub) })
        .select("-passwordHash")
        .lean<Record<string, unknown>>();

      if (!row) {
        res.status(401).json({ error: "Account not found. Please sign in again." });
        return;
      }

      if (!Boolean(row.active)) {
        res.status(403).json({
          error: "Your account has been deactivated by an administrator.",
        });
        return;
      }

      req.authUser = sanitizeUser(row);
      next();
    } catch (err) {
      next(err);
    }
  };
}

export function optionalAuth() {
  return async (req: AuthenticatedRequest, _res: Response, next: NextFunction): Promise<void> => {
    try {
      const token = extractBearerToken(req);
      if (!token) {
        next();
        return;
      }

      const payload = verifyAuthToken(token);
      if (!payload || typeof payload.sub !== "string") {
        next();
        return;
      }

      const row = await UserModel.findOne({ _id: String(payload.sub) })
        .select("-passwordHash")
        .lean<Record<string, unknown>>();

      if (row && Boolean(row.active)) {
        req.authUser = sanitizeUser(row);
      }
      next();
    } catch {
      next();
    }
  };
}

export function requireRole(...allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.authUser) {
      res.status(401).json({ error: "Authentication required." });
      return;
    }
    if (!allowedRoles.includes(req.authUser.role)) {
      res.status(403).json({
        error: "Access denied. You do not have permission for this action.",
      });
      return;
    }
    next();
  };
}
