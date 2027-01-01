import { relations } from "drizzle-orm";
import { jsonb, pgEnum, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";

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

/** Ownership as recorded in the list of ownership (list vlastnictví). */
export const ownershipValues = ["sole", "community_property", "co_ownership"] as const;
export type Ownership = (typeof ownershipValues)[number];

/** Označení nemovitosti, entered by the lawyer (katastrální zákon § 8). */
export type Property = {
  address: Address;
  ownership: Ownership;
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
  /** ISO date (YYYY-MM-DD). */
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

/** Admin login sessions. The cookie holds a random token, the database only its SHA-256 hash. */
export const sessions = pgTable("sessions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull().unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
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
  // Set when the lawyer revokes the link. The hash is kept, so the party sees "link revoked" instead of
  // "invalid link"; a newly issued link replaces the hash and clears this.
  tokenRevokedAt: timestamp("token_revoked_at", { withTimezone: true }),
  submittedAt: timestamp("submitted_at", { withTimezone: true }),
  // Submitted data; shape is `PartyData` in src/lib/validation/party.ts, incl. nested `spouse`. Empty until submitted.
  data: jsonb("data").$type<Record<string, unknown>>().notNull().default({}),
  // Flat form values autosaved while the party fills the form; cleared on submission.
  draft: jsonb("draft").$type<Record<string, string>>(),
  // A unique index rather than a unique constraint: drizzle-kit 0.31 does not read composite
  // unique constraints back from Postgres 18 and would offer to truncate the table on every push.
}, (t) => [uniqueIndex("parties_case_side_idx").on(t.caseId, t.side)]);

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

export const usersRelations = relations(users, ({ many }) => ({
  cases: many(cases),
}));

export const casesRelations = relations(cases, ({ one, many }) => ({
  lawyer: one(users, { fields: [cases.lawyerId], references: [users.id] }),
  parties: many(parties),
  auditLog: many(auditLog),
}));

export const partiesRelations = relations(parties, ({ one }) => ({
  case: one(cases, { fields: [parties.caseId], references: [cases.id] }),
}));

export const auditLogRelations = relations(auditLog, ({ one }) => ({
  case: one(cases, { fields: [auditLog.caseId], references: [cases.id] }),
  user: one(users, { fields: [auditLog.userId], references: [users.id] }),
}));

export type User = typeof users.$inferSelect;
export type Party = typeof parties.$inferSelect;
export type CaseStatus = (typeof caseStatus.enumValues)[number];
export type PropertyType = (typeof propertyType.enumValues)[number];
export type PartySide = (typeof partySide.enumValues)[number];
