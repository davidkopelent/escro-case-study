import { jsonb, pgEnum, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";

export const userRole = pgEnum("user_role", ["lawyer", "escro_admin"]);
export const caseStatus = pgEnum("case_status", [
  "created",
  "waiting_parties",
  "filled",
  "reviewed",
  "cancelled",
]);
export const propertyType = pgEnum("property_type", ["flat", "house"]);
export const partySide = pgEnum("party_side", ["seller", "buyer"]);

/** Address verified against RÚIAN, stored as a snapshot so the contract does not change with the registry. */
export type Address = {
  text: string;
  /** Kód adresního místa; null when entered manually. */
  ruianCode: string | null;
  verified: boolean;
  verifiedAt: string | null;
};

/** Označení nemovitosti, entered by the lawyer (katastrální zákon § 8). */
export type Property = {
  address: Address;
  parcelNumber: string;
  cadastralArea: string;
  municipality: string;
  ownershipSheetNumber: string;
  /** Flat only. */
  unitNumber?: string;
  /** Flat only, e.g. "6420/125430". */
  commonPartsShare?: string;
  /** House only. */
  houseNumber?: string;
  /** House only. */
  relatedParcels?: string[];
};

export type Currency = "CZK" | "EUR";

/** Dohodnuté podmínky, entered by the lawyer. Deposit shares the price currency. */
export type Terms = {
  price: { amount: number; currency: Currency };
  deposit: { amount: number } | null;
  paymentMethod: string;
  paymentDeadline: string;
  escrowType: string;
};

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  name: text("name").notNull(),
  role: userRole("role").notNull(),
});

export const cases = pgTable("cases", {
  id: uuid("id").primaryKey().defaultRandom(),
  lawyerId: uuid("lawyer_id")
    .notNull()
    .references(() => users.id),
  status: caseStatus("status").notNull().default("created"),
  propertyType: propertyType("property_type").notNull(),
  property: jsonb("property").$type<Property>().notNull(),
  terms: jsonb("terms").$type<Terms>().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const parties = pgTable("parties", {
  id: uuid("id").primaryKey().defaultRandom(),
  caseId: uuid("case_id")
    .notNull()
    .references(() => cases.id, { onDelete: "cascade" }),
  side: partySide("side").notNull(),
  email: text("email").notNull(),
  // SHA-256 of the access token; null until the lawyer generates a link.
  tokenHash: text("token_hash").unique(),
  tokenExpiresAt: timestamp("token_expires_at", { withTimezone: true }),
  submittedAt: timestamp("submitted_at", { withTimezone: true }),
  // Shape is defined by the party form Zod schema (spec 03), incl. nested `spouse`.
  data: jsonb("data").$type<Record<string, unknown>>().notNull().default({}),
}, (t) => [unique("parties_case_side_unique").on(t.caseId, t.side)]);

export const auditLog = pgTable("audit_log", {
  id: uuid("id").primaryKey().defaultRandom(),
  caseId: uuid("case_id")
    .notNull()
    .references(() => cases.id, { onDelete: "cascade" }),
  // Null for actions done by a party through its link.
  userId: uuid("user_id").references(() => users.id),
  action: text("action").notNull(),
  detail: jsonb("detail").$type<Record<string, unknown>>().notNull().default({}),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
