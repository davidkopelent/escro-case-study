// Case data access. Every read and write goes through these functions so the role rules
// live in one place: `lawyer` sees only own cases, `escro_admin` sees all.
import { and, count, desc, eq, gt, ne, sql, type SQL } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { auditLog, cases, parties, users, type CaseStatus, type Party, type PartySide } from "@/db/schema";
import type { SessionUser } from "./auth";
import { generateToken, hashToken, PARTY_LINK_TTL_MS, partyLinkPath } from "./tokens";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

function visibleTo(user: SessionUser): SQL | undefined {
  return user.role === "lawyer" ? eq(cases.lawyerId, user.id) : undefined;
}

export async function listCases(user: SessionUser, status?: CaseStatus) {
  return db.query.cases.findMany({
    where: and(visibleTo(user), status ? eq(cases.status, status) : undefined),
    with: {
      lawyer: { columns: { name: true } },
      parties: { columns: { side: true, email: true, submittedAt: true, tokenExpiresAt: true } },
    },
    orderBy: desc(cases.createdAt),
  });
}

/** Number of visible cases per status, for the filter chips. */
export async function countCasesByStatus(user: SessionUser): Promise<Record<CaseStatus, number>> {
  const rows = await db
    .select({ status: cases.status, n: count() })
    .from(cases)
    .where(visibleTo(user))
    .groupBy(cases.status);
  const counts: Record<CaseStatus, number> = { created: 0, waiting_parties: 0, filled: 0, reviewed: 0, cancelled: 0 };
  for (const row of rows) counts[row.status] = row.n;
  return counts;
}

/** Returns null both for a missing case and for another lawyer's case, so callers answer 404 either way. */
export async function getCaseForUser(user: SessionUser, caseId: string) {
  if (!z.uuid().safeParse(caseId).success) return null;

  const found = await db.query.cases.findFirst({
    where: and(eq(cases.id, caseId), visibleTo(user)),
    with: {
      lawyer: { columns: { name: true, email: true } },
      parties: true,
      auditLog: {
        with: { user: { columns: { name: true } } },
        orderBy: desc(auditLog.createdAt),
      },
    },
  });
  return found ?? null;
}

export async function listLawyers() {
  return db
    .select({ id: users.id, name: users.name, email: users.email })
    .from(users)
    .where(eq(users.role, "lawyer"))
    .orderBy(users.name);
}

export type LinkState = "none" | "active" | "expired" | "submitted";

export function linkState(party: Pick<Party, "submittedAt" | "tokenExpiresAt">, now = new Date()): LinkState {
  if (party.submittedAt) return "submitted";
  if (!party.tokenExpiresAt) return "none";
  return party.tokenExpiresAt > now ? "active" : "expired";
}

/** Issues a new token for a party; the previous one stops working. Returns the plain link path (shown once). */
export async function issuePartyLink(tx: Tx, caseId: string, side: PartySide, userId: string) {
  const token = generateToken();
  const expiresAt = new Date(Date.now() + PARTY_LINK_TTL_MS);
  await tx
    .update(parties)
    .set({ tokenHash: hashToken(token), tokenExpiresAt: expiresAt })
    .where(and(eq(parties.caseId, caseId), eq(parties.side, side)));
  await tx.insert(auditLog).values({
    caseId,
    userId,
    action: "party.link_generated",
    detail: { side, expiresAt: expiresAt.toISOString() },
  });
  return { side, path: partyLinkPath(token), expiresAt };
}

export async function revokePartyLink(tx: Tx, caseId: string, side: PartySide, userId: string) {
  await tx
    .update(parties)
    .set({ tokenHash: null, tokenExpiresAt: null })
    .where(and(eq(parties.caseId, caseId), eq(parties.side, side)));
  await tx.insert(auditLog).values({ caseId, userId, action: "party.link_revoked", detail: { side } });
}

/** Looks up a party by its link token. Null when the token is unknown, expired or the case is cancelled. */
export async function findPartyByToken(token: string) {
  const [row] = await db
    .select({ side: parties.side, submittedAt: parties.submittedAt })
    .from(parties)
    .innerJoin(cases, eq(parties.caseId, cases.id))
    .where(
      and(
        eq(parties.tokenHash, hashToken(token)),
        gt(parties.tokenExpiresAt, sql`now()`),
        ne(cases.status, "cancelled"),
      ),
    )
    .limit(1);

  return row ?? null;
}

/**
 * SJM check: when the property is in community property (SJM), the seller's submitted form must name
 * the spouse, because both spouses have to sell. Only meaningful once the party form exists (docs/specs/04-party-form.md).
 */
export function sellerSpouseMissing(
  property: { ownership?: string },
  seller: Pick<Party, "submittedAt" | "data"> | undefined,
): boolean {
  return property.ownership === "community_property" && !!seller?.submittedAt && !seller.data.spouse;
}
