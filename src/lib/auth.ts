import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { NextRequest } from "next/server";

const JWT_SECRET = process.env.JWT_SECRET || "xoddogxona-pos-secret";

export interface JwtPayload {
  userId: number;
  tenantId: number;
  tenantSlug: string;
  login: string;
  role: string;
  name: string;
}

export function signToken(payload: JwtPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: "24h" });
}

export function verifyToken(token: string): JwtPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as JwtPayload;
  } catch {
    return null;
  }
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function comparePassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function getTokenFromRequest(req: NextRequest): string | null {
  const authHeader = req.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) return authHeader.slice(7);
  return req.cookies.get("token")?.value || null;
}

export function getUserFromRequest(req: NextRequest): JwtPayload | null {
  const token = getTokenFromRequest(req);
  if (!token) return null;
  return verifyToken(token);
}

// Dev (super-admin) token
const DEV_SECRET = process.env.DEV_SECRET || "dev-super-secret-2024";

export function signDevToken(): string {
  return jwt.sign({ role: "DEV" }, DEV_SECRET, { expiresIn: "12h" });
}

export function verifyDevToken(token: string): boolean {
  try {
    const payload = jwt.verify(token, DEV_SECRET) as { role: string };
    return payload.role === "DEV";
  } catch {
    return false;
  }
}

export function getDevTokenFromRequest(req: NextRequest): string | null {
  return req.cookies.get("dev_token")?.value || null;
}

export function isDevAuthenticated(req: NextRequest): boolean {
  const token = getDevTokenFromRequest(req);
  if (!token) return false;
  return verifyDevToken(token);
}
