import { cookies } from "next/headers";
import { signToken, verifyPassword, verifyToken, type SignedClaims } from "./crypto";
import { getUserById, type UserRecord } from "./storage";

export const USER_COOKIE_NAME = "vl_session";
export const ADMIN_COOKIE_NAME = "vl_admin";
export const CONSENT_COOKIE_NAME = "vl_cookie_consent";

interface UserClaims extends SignedClaims {
  sub: string;
  sv: number;
  kind: "user";
}

interface AdminClaims extends SignedClaims {
  email: string;
  kind: "admin";
}

export function isProdCookie(): boolean {
  return process.env.NODE_ENV === "production";
}

export function createUserSessionToken(user: UserRecord): string {
  return signToken(
    {
      sub: user.id,
      sv: user.sessionVersion,
      kind: "user",
    },
    60 * 60 * 24 * 7
  );
}

export function createAdminSessionToken(email: string): string {
  return signToken(
    {
      email: email.trim().toLowerCase(),
      kind: "admin",
    },
    60 * 60 * 2
  );
}

export function getAdminEmail(): string {
  return (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
}

export function verifyAdminCredentials(email: string, passcode: string): boolean {
  const configuredEmail = getAdminEmail();
  const configuredHash = process.env.ADMIN_PASSCODE_HASH?.trim();
  if (!configuredEmail || !configuredHash) {
    return false;
  }
  if (email.trim().toLowerCase() !== configuredEmail) {
    return false;
  }
  return verifyPassword(passcode, configuredHash);
}

export async function getSessionUser(): Promise<UserRecord | null> {
  const store = await cookies();
  const token = store.get(USER_COOKIE_NAME)?.value;
  const claims = verifyToken<UserClaims>(token);
  if (!claims || claims.kind !== "user" || !claims.sub) {
    return null;
  }
  const user = await getUserById(claims.sub);
  if (!user || user.sessionVersion !== claims.sv) {
    return null;
  }
  return user;
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const configuredEmail = getAdminEmail();
  if (!configuredEmail) {
    return false;
  }
  const store = await cookies();
  const token = store.get(ADMIN_COOKIE_NAME)?.value;
  const claims = verifyToken<AdminClaims>(token);
  if (!claims || claims.kind !== "admin") {
    return false;
  }
  return claims.email === configuredEmail;
}

export function sanitizeUser(user: UserRecord) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    company: user.company,
    plan: user.plan,
    createdAt: user.createdAt,
  };
}
