import fs from "node:fs/promises";
import path from "node:path";
import { del, get, list, put } from "@vercel/blob";
import { decryptJson, encryptJson, randomId, sha256Hex } from "./crypto";
import type { AuditResult, ContractRuleSet } from "./audit-engine";
import type { PlanKey } from "./plans";

export interface UserRecord {
  id: string;
  email: string;
  name: string;
  company: string;
  passwordHash: string;
  plan: PlanKey;
  stripeCustomerId: string | null;
  sessionVersion: number;
  createdAt: string;
  updatedAt: string;
}

export interface SavedAuditRecord {
  id: string;
  userId: string;
  title: string;
  createdAt: string;
  result: AuditResult;
}

export interface SavedRuleRecord {
  id: string;
  userId: string;
  createdAt: string;
  rule: ContractRuleSet;
}

export interface InquiryRecord {
  id: string;
  name: string;
  email: string;
  company: string;
  monthlyVolume: string;
  message: string;
  createdAt: string;
}

export interface SecurityEventRecord {
  id: string;
  event: string;
  actor: string;
  detail: string;
  createdAt: string;
}

function useBlobStorage(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN?.trim());
}

function getLocalDir(): string {
  return process.env.VERILEDGER_DATA_DIR || path.join(process.cwd(), ".data", "vault");
}

function resolveLocalPath(key: string): string {
  const base = path.resolve(/*turbopackIgnore: true*/ getLocalDir());
  const normalizedKey = key.replace(/^\/+/, "");
  const full = path.resolve(/*turbopackIgnore: true*/ base, normalizedKey);
  if (!full.startsWith(base + path.sep)) {
    throw new Error("Invalid storage key path");
  }
  return full;
}

async function writeEncryptedObject(key: string, data: unknown): Promise<void> {
  const payload = encryptJson(data);
  if (useBlobStorage()) {
    await put(key, payload, {
      access: "private",
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: "text/plain",
    });
    return;
  }

  if (
    process.env.NODE_ENV === "production" &&
    process.env.VERILEDGER_ALLOW_LOCAL_STORAGE !== "1"
  ) {
    throw new Error("BLOB_READ_WRITE_TOKEN is required in production.");
  }

  const filePath = resolveLocalPath(key);
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, payload, "utf8");
}

async function readEncryptedObject<T>(key: string): Promise<T | null> {
  if (useBlobStorage()) {
    try {
      const res = await get(key, { access: "private", useCache: false });
      if (!res || res.statusCode !== 200 || !res.stream) {
        return null;
      }
      const text = await new Response(res.stream).text();
      return decryptJson<T>(text);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      if (msg.toLowerCase().includes("not found") || msg.includes("404")) {
        return null;
      }
      throw err;
    }
  }

  const filePath = resolveLocalPath(key);
  try {
    const raw = await fs.readFile(/*turbopackIgnore: true*/ filePath, "utf8");
    return decryptJson<T>(raw);
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") {
      return null;
    }
    throw err;
  }
}

async function deleteObject(key: string): Promise<void> {
  if (useBlobStorage()) {
    await del(key);
    return;
  }
  const filePath = resolveLocalPath(key);
  try {
    await fs.unlink(filePath);
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== "ENOENT") {
      throw err;
    }
  }
}

async function listKeys(prefix: string): Promise<string[]> {
  if (useBlobStorage()) {
    const keys: string[] = [];
    let cursor: string | undefined;
    do {
      const page = await list({ prefix, cursor, limit: 1000 });
      for (const blob of page.blobs) {
        keys.push(blob.pathname);
      }
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
    return keys;
  }

  const base = path.resolve(/*turbopackIgnore: true*/ getLocalDir());
  const prefixDir = resolveLocalPath(prefix);
  const results: string[] = [];

  async function walk(dir: string) {
    let entries;
    try {
      entries = await fs.readdir(dir, { withFileTypes: true });
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === "ENOENT") return;
      throw err;
    }
    for (const entry of entries) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        await walk(full);
      } else if (entry.isFile()) {
        results.push(path.relative(base, full).replace(/\\/g, "/"));
      }
    }
  }

  await walk(prefixDir);
  return results;
}

export async function getRawRecord<T>(key: string): Promise<T | null> {
  return readEncryptedObject<T>(key);
}

export async function putRawRecord(key: string, data: unknown): Promise<void> {
  return writeEncryptedObject(key, data);
}

export async function createUser(input: {
  email: string;
  name: string;
  company: string;
  passwordHash: string;
}): Promise<UserRecord> {
  const emailNorm = input.email.trim().toLowerCase();
  const emailHash = sha256Hex(emailNorm);
  const existingIndex = await readEncryptedObject<{ userId: string }>(
    `users/by-email/${emailHash}.enc`
  );
  if (existingIndex) {
    throw new Error("EMAIL_EXISTS");
  }

  const now = new Date().toISOString();
  const user: UserRecord = {
    id: randomId("usr"),
    email: emailNorm,
    name: input.name.trim(),
    company: input.company.trim(),
    passwordHash: input.passwordHash,
    plan: "free",
    stripeCustomerId: null,
    sessionVersion: 1,
    createdAt: now,
    updatedAt: now,
  };

  await writeEncryptedObject(`users/records/${user.id}.enc`, user);
  await writeEncryptedObject(`users/by-email/${emailHash}.enc`, { userId: user.id });
  return user;
}

export async function getUserByEmail(email: string): Promise<UserRecord | null> {
  const emailHash = sha256Hex(email.trim().toLowerCase());
  const idx = await readEncryptedObject<{ userId: string }>(
    `users/by-email/${emailHash}.enc`
  );
  if (!idx?.userId) return null;
  return readEncryptedObject<UserRecord>(`users/records/${idx.userId}.enc`);
}

export async function getUserById(userId: string): Promise<UserRecord | null> {
  if (!userId.startsWith("usr_")) return null;
  return readEncryptedObject<UserRecord>(`users/records/${userId}.enc`);
}

export async function updateUser(user: UserRecord): Promise<UserRecord> {
  const updated: UserRecord = {
    ...user,
    updatedAt: new Date().toISOString(),
  };
  await writeEncryptedObject(`users/records/${updated.id}.enc`, updated);
  return updated;
}

export async function saveAuditForUser(
  userId: string,
  title: string,
  result: AuditResult
): Promise<SavedAuditRecord> {
  const record: SavedAuditRecord = {
    id: randomId("aud"),
    userId,
    title: title.trim() || "Ledger Audit",
    createdAt: new Date().toISOString(),
    result,
  };
  await writeEncryptedObject(`audits/${userId}/${record.id}.enc`, record);
  return record;
}

export async function listAuditsForUser(userId: string): Promise<SavedAuditRecord[]> {
  const keys = await listKeys(`audits/${userId}/`);
  const items = await Promise.all(
    keys.map((k) => readEncryptedObject<SavedAuditRecord>(k))
  );
  return items
    .filter((item): item is SavedAuditRecord => Boolean(item && item.userId === userId))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getAuditForUser(
  userId: string,
  auditId: string
): Promise<SavedAuditRecord | null> {
  if (!auditId.startsWith("aud_")) return null;
  const item = await readEncryptedObject<SavedAuditRecord>(
    `audits/${userId}/${auditId}.enc`
  );
  if (!item || item.userId !== userId) return null;
  return item;
}

export async function deleteAuditForUser(
  userId: string,
  auditId: string
): Promise<boolean> {
  const existing = await getAuditForUser(userId, auditId);
  if (!existing) return false;
  await deleteObject(`audits/${userId}/${auditId}.enc`);
  return true;
}

export async function saveRuleForUser(
  userId: string,
  rule: ContractRuleSet
): Promise<SavedRuleRecord> {
  const record: SavedRuleRecord = {
    id: randomId("rul"),
    userId,
    createdAt: new Date().toISOString(),
    rule,
  };
  await writeEncryptedObject(`rules/${userId}/${record.id}.enc`, record);
  return record;
}

export async function listRulesForUser(userId: string): Promise<SavedRuleRecord[]> {
  const keys = await listKeys(`rules/${userId}/`);
  const items = await Promise.all(
    keys.map((k) => readEncryptedObject<SavedRuleRecord>(k))
  );
  return items
    .filter((item): item is SavedRuleRecord => Boolean(item && item.userId === userId))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function deleteRuleForUser(
  userId: string,
  ruleId: string
): Promise<boolean> {
  if (!ruleId.startsWith("rul_")) return false;
  const existing = await readEncryptedObject<SavedRuleRecord>(
    `rules/${userId}/${ruleId}.enc`
  );
  if (!existing || existing.userId !== userId) return false;
  await deleteObject(`rules/${userId}/${ruleId}.enc`);
  return true;
}

export async function saveInquiry(input: {
  name: string;
  email: string;
  company: string;
  monthlyVolume: string;
  message: string;
}): Promise<InquiryRecord> {
  const record: InquiryRecord = {
    id: randomId("inq"),
    name: input.name.trim(),
    email: input.email.trim().toLowerCase(),
    company: input.company.trim(),
    monthlyVolume: input.monthlyVolume.trim(),
    message: input.message.trim(),
    createdAt: new Date().toISOString(),
  };
  await writeEncryptedObject(`inquiries/${record.id}.enc`, record);
  return record;
}

export async function logSecurityEvent(
  event: string,
  actor: string,
  detail: string
): Promise<void> {
  const now = new Date().toISOString();
  const id = randomId("sec");
  const record: SecurityEventRecord = {
    id,
    event,
    actor,
    detail,
    createdAt: now,
  };
  await writeEncryptedObject(`security/${now.replace(/[:.]/g, "-")}_${id}.enc`, record);
}

export async function getAdminOverviewData() {
  const [userKeys, auditKeys, inquiryKeys, securityKeys] = await Promise.all([
    listKeys("users/records/"),
    listKeys("audits/"),
    listKeys("inquiries/"),
    listKeys("security/"),
  ]);

  const usersRaw = await Promise.all(
    userKeys.map((k) => readEncryptedObject<UserRecord>(k))
  );
  const users = usersRaw
    .filter((u): u is UserRecord => Boolean(u))
    .map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      company: u.company,
      plan: u.plan,
      createdAt: u.createdAt,
    }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const inquiriesRaw = await Promise.all(
    inquiryKeys.map((k) => readEncryptedObject<InquiryRecord>(k))
  );
  const inquiries = inquiriesRaw
    .filter((i): i is InquiryRecord => Boolean(i))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const recentSecurityKeys = securityKeys.sort().reverse().slice(0, 30);
  const securityRaw = await Promise.all(
    recentSecurityKeys.map((k) => readEncryptedObject<SecurityEventRecord>(k))
  );
  const securityEvents = securityRaw
    .filter((e): e is SecurityEventRecord => Boolean(e))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return {
    storageBackend: useBlobStorage() ? "vercel-private-blob-aes256" : "local-encrypted-vault",
    totals: {
      users: users.length,
      auditsStored: auditKeys.length,
      inquiries: inquiries.length,
      securityEvents: securityKeys.length,
    },
    users,
    inquiries,
    securityEvents,
  };
}

export function checkStorageHealth(): { ok: boolean; backend: string } {
  if (useBlobStorage()) {
    return { ok: true, backend: "vercel-private-blob" };
  }
  if (
    process.env.NODE_ENV === "production" &&
    process.env.VERILEDGER_ALLOW_LOCAL_STORAGE !== "1"
  ) {
    return { ok: false, backend: "unconfigured" };
  }
  return { ok: true, backend: "local-vault" };
}
