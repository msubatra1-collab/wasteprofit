import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, double } from "drizzle-orm/mysql-core";

/** Existing starter auth table: intentionally unchanged. */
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
export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

export const predictions = mysqlTable("waste_predictions", {
  id: varchar("id", { length: 32 }).primaryKey(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  category: mysqlEnum("category", ["Plastic", "Paper", "Metal", "Glass", "Organic"]).notNull(),
  quantityKg: double("quantityKg").notNull(),
  purity: int("purity").notNull(),
  zone: mysqlEnum("zone", ["Local", "Regional", "Extended"]).notNull(),
  frequency: mysqlEnum("frequency", ["One-time", "Weekly", "Daily"]).notNull(),
  marketValue: double("marketValue").notNull(),
  processingCost: double("processingCost").notNull(),
  transportCost: double("transportCost").notNull(),
  revenue: double("revenue").notNull(),
  profit: double("profit").notNull(),
  pathway: mysqlEnum("pathway", ["Recycling", "Composting", "Reusable Raw Materials"]).notNull(),
});
export const contacts = mysqlTable("waste_contacts", {
  id: varchar("id", { length: 32 }).primaryKey(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  name: varchar("name", { length: 100 }).notNull(),
  email: varchar("email", { length: 320 }).notNull(),
  subject: varchar("subject", { length: 160 }).notNull(),
  message: text("message").notNull(),
});
