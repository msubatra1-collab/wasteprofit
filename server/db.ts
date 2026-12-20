import { eq, desc } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import { InsertUser, users, predictions, contacts } from "../drizzle/schema";
import { ENV } from './_core/env';
import type { Estimate, PredictionInput } from "@shared/waste";

const IDLE_TIMEOUT_MS = 240_000;
const CONNECTION_LOST_CODES = new Set(["PROTOCOL_CONNECTION_LOST", "ECONNRESET", "EPIPE"]);
function isConnectionLost(error: unknown): boolean {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === "string" && CONNECTION_LOST_CODES.has(code);
}
function isReadStatement(query: unknown): boolean {
  const sql = typeof query === "string" ? query : (query as { sql?: unknown } | null)?.sql;
  return typeof sql === "string" && /^\s*(select|show)\b/i.test(sql);
}
function createDb(uri: string) {
  const pool = mysql.createPool({ uri, connectionLimit: 10, maxIdle: 5, idleTimeout: IDLE_TIMEOUT_MS });
  for (const method of ["query", "execute"] as const) {
    const run = pool[method].bind(pool) as (...args: unknown[]) => Promise<unknown>;
    const runWithRetry = async (...args: unknown[]) => {
      try { return await run(...args); }
      catch (error) { if (!isReadStatement(args[0]) || !isConnectionLost(error)) throw error; return run(...args); }
    };
    Object.assign(pool, { [method]: runWithRetry });
  }
  return drizzle(pool);
}
let _db: ReturnType<typeof createDb> | null = null;
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) { try { _db = createDb(process.env.DATABASE_URL); } catch (error) { console.warn("[Database] Failed to connect:", error); _db = null; } }
  return _db;
}
export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb(); if (!db) throw new Error("Database is not available");
  const values: InsertUser = { openId: user.openId };
  const updateSet: Record<string, unknown> = {};
  const textFields = ["name", "email", "loginMethod"] as const;
  for (const field of textFields) { const value = user[field]; if (value !== undefined) { values[field] = value ?? null; updateSet[field] = value ?? null; } }
  if (user.lastSignedIn !== undefined) { values.lastSignedIn = user.lastSignedIn; updateSet.lastSignedIn = user.lastSignedIn; }
  if (user.role !== undefined) { values.role = user.role; updateSet.role = user.role; }
  else if (user.openId === ENV.ownerOpenId) { values.role = "admin"; updateSet.role = "admin"; }
  if (!values.lastSignedIn) values.lastSignedIn = new Date();
  if (!Object.keys(updateSet).length) updateSet.lastSignedIn = new Date();
  await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
}
export async function getUserByOpenId(openId: string) {
  const db = await getDb(); if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result[0];
}
export async function listPredictions() {
  const db = await getDb(); if (!db) throw new Error("Database is not available");
  return db.select().from(predictions).orderBy(desc(predictions.createdAt)).limit(500);
}
export async function savePrediction(row: typeof predictions.$inferInsert) {
  const db = await getDb(); if (!db) throw new Error("Database is not available");
  await db.insert(predictions).values(row); return row;
}
export async function saveContact(row: typeof contacts.$inferInsert) {
  const db = await getDb(); if (!db) throw new Error("Database is not available");
  await db.insert(contacts).values(row); return { success: true as const };
}
export type PredictionRecord = { id: string; createdAt: Date; category: PredictionInput["category"]; quantityKg: number; purity: number; zone: PredictionInput["zone"]; frequency: PredictionInput["frequency"] } & Estimate;
