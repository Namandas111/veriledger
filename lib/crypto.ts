import crypto from "node:crypto";

let devFallbackSecret: string | null = null;
let devFallbackEncKey: string | null = null;

function resolveSecret(envKey: "AUTH_SECRET" | "DATA_ENCRYPTION_KEY"): string {
  const value = process.env[envKey]?.trim();
  if (value && value.length >= 32) {
    return value;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error(`Missing required security environment variable: ${envKey}`);
  }
  if (envKey === "AUTH_SECRET") {
    if (!devFallbackSecret) {
      devFallbackSecret = crypto.randomBytes(32).toString("hex");
    }
    return devFallbackSecret;
  }
  if (!devFallbackEncKey) {
    devFallbackEncKey = crypto.randomBytes(32).toString("hex");
  }
  return devFallbackEncKey;
}

function getEncryptionKeyBuffer(): Buffer {
  const raw = resolveSecret("DATA_ENCRYPTION_KEY");
  if (/^[0-9a-fA-F]{64}$/.test(raw)) {
    return Buffer.from(raw, "hex");
  }
  return crypto.createHash("sha256").update(raw, "utf8").digest();
}

export function sha256Hex(value: string): string {
  return crypto.createHash("sha256").update(value, "utf8").digest("hex");
}

export function randomId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(12).toString("hex")}`;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$${salt}$${derived.toString("hex")}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") {
    return false;
  }
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) {
    return false;
  }
  const expected = Buffer.from(expectedHex, "hex");
  const actual = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
  if (expected.length !== actual.length) {
    return false;
  }
  return crypto.timingSafeEqual(expected, actual);
}

export function encryptJson(data: unknown): string {
  const key = getEncryptionKeyBuffer();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const plaintext = Buffer.from(JSON.stringify(data), "utf8");
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `v1.${iv.toString("base64url")}.${tag.toString("base64url")}.${encrypted.toString("base64url")}`;
}

export function decryptJson<T>(payload: string): T {
  const parts = payload.split(".");
  if (parts.length !== 4 || parts[0] !== "v1") {
    throw new Error("Invalid encrypted payload format");
  }
  const [, ivB64, tagB64, dataB64] = parts;
  const key = getEncryptionKeyBuffer();
  const decipher = crypto.createDecipheriv(
    "aes-256-gcm",
    key,
    Buffer.from(ivB64, "base64url")
  );
  decipher.setAuthTag(Buffer.from(tagB64, "base64url"));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataB64, "base64url")),
    decipher.final(),
  ]);
  return JSON.parse(decrypted.toString("utf8")) as T;
}

export interface SignedClaims {
  exp: number;
  iat: number;
  [key: string]: unknown;
}

export function signToken(
  payload: Record<string, unknown>,
  ttlSeconds: number
): string {
  const now = Math.floor(Date.now() / 1000);
  const claims: SignedClaims = {
    ...payload,
    iat: now,
    exp: now + ttlSeconds,
  };
  const encoded = Buffer.from(JSON.stringify(claims), "utf8").toString("base64url");
  const signature = crypto
    .createHmac("sha256", resolveSecret("AUTH_SECRET"))
    .update(encoded, "utf8")
    .digest("base64url");
  return `${encoded}.${signature}`;
}

export function verifyToken<T extends SignedClaims>(token: string | undefined): T | null {
  if (!token) {
    return null;
  }
  const parts = token.split(".");
  if (parts.length !== 2) {
    return null;
  }
  const [encoded, sig] = parts;
  if (!encoded || !sig) {
    return null;
  }
  const expectedSig = crypto
    .createHmac("sha256", resolveSecret("AUTH_SECRET"))
    .update(encoded, "utf8")
    .digest();
  let actualSig: Buffer;
  try {
    actualSig = Buffer.from(sig, "base64url");
  } catch {
    return null;
  }
  if (actualSig.length !== expectedSig.length) {
    return null;
  }
  if (!crypto.timingSafeEqual(actualSig, expectedSig)) {
    return null;
  }
  try {
    const decoded = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as T;
    const now = Math.floor(Date.now() / 1000);
    if (typeof decoded.exp !== "number" || decoded.exp <= now) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}
