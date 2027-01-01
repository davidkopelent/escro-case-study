// Case data access. Every read and write goes through these functions so the role rules
// live in one place: `lawyer` sees only own cases, `escro_admin` sees all.
import { and, count, desc, eq, gt, isNull, sql, type SQL } from "drizzle-orm";
import { cache } from "react";
import { z } from "zod";
import { db } from "@/db";
import {
  auditLog,
  cases,
  parties,
  users,
  type CaseStatus,
  type Party,
  type PartySide,
  type Property,
  type PropertyType,
  type Terms,
} from "@/db/schema";
import type { SessionUser } from "./auth";
import { generateToken, hashToken, PARTY_LINK_TTL_MS, partyLinkPath } from "./tokens";
import { toFormValues, type PartyData } from "./validation/party";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

function visibleTo(user: SessionUser): SQL | undefined {
  return user.role === "lawyer" ? eq(cases.lawyerId, user.id) : undefined;
}

export async function listCases(user: SessionUser, status?: CaseStatus) {
  return db.query.cases.findMany({
    where: and(visibleTo(user), status ? eq(cases.status, status) : undefined),
    with: {
      lawyer: { columns: { name: true } },
      parties: {
        columns: { side: true, submittedAt: true, email: true },
        // Only whether a draft exists: the list must not load the party's personal data.
        extras: (table, { sql }) => ({ hasDraft: sql<boolean>`${table.draft} is not null`.as("has_draft") }),
      },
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
  const counts: Record<CaseStatus, number> = {
    created: 0,
    waiting_parties: 0,
    filled: 0,
    reviewed: 0,
    cancelled: 0,
  };
  for (const row of rows) counts[row.status] = row.n;
  return counts;
}

/**
 * Returns null both for a missing case and for another lawyer's case, so callers answer 404 either way.
 * Deduplicated per request: the detail's layout checks access and the page reads the same case.
 */
export const getCaseForUser = cache(async function getCaseForUser(user: SessionUser, caseId: string) {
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
});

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
    .set({ tokenHash: hashToken(token), tokenExpiresAt: expiresAt, tokenRevokedAt: null })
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
    // The hash stays so the old link shows "revoked"; without an expiry it can no longer read or write anything.
    .set({ tokenExpiresAt: null, tokenRevokedAt: sql`now()` })
    .where(and(eq(parties.caseId, caseId), eq(parties.side, side)));
  await tx.insert(auditLog).values({ caseId, userId, action: "party.link_revoked", detail: { side } });
}

export type PartyLink =
  | { state: "invalid" }
  | { state: "revoked"; lawyerName: string; lawyerEmail: string }
  | { state: "expired"; lawyerName: string; lawyerEmail: string }
  | { state: "submitted"; side: PartySide; lawyerName: string; submittedAt: Date }
  | {
      state: "active";
      partyId: string;
      caseId: string;
      side: PartySide;
      /** E-mail the lawyer entered for the party; prefills the form. */
      email: string;
      draft: Record<string, string> | null;
      propertyType: PropertyType;
      property: Property;
      terms: Terms;
      lawyerName: string;
      lawyerEmail: string;
    };

/**
 * Resolves a party link token. Unknown or replaced tokens are "invalid"; revoked links and cancelled cases
 * are "revoked"; a submitted form stays reachable so the party sees the confirmation instead of the form.
 * Only the party's own row is read, never the other side's.
 */
export async function resolvePartyLink(token: string): Promise<PartyLink> {
  if (!/^[A-Za-z0-9_-]{20,100}$/.test(token)) return { state: "invalid" };

  const [row] = await db
    .select({
      partyId: parties.id,
      side: parties.side,
      email: parties.email,
      submittedAt: parties.submittedAt,
      draft: parties.draft,
      // Compared in SQL so the check uses the database clock.
      active: sql<boolean>`${parties.tokenExpiresAt} > now()`,
      caseId: cases.id,
      status: cases.status,
      propertyType: cases.propertyType,
      property: cases.property,
      terms: cases.terms,
      revoked: sql<boolean>`${parties.tokenRevokedAt} is not null`,
      lawyerName: users.name,
      lawyerEmail: users.email,
    })
    .from(parties)
    .innerJoin(cases, eq(parties.caseId, cases.id))
    .innerJoin(users, eq(cases.lawyerId, users.id))
    .where(eq(parties.tokenHash, hashToken(token)))
    .limit(1);

  if (!row) return { state: "invalid" };
  const lawyer = { lawyerName: row.lawyerName, lawyerEmail: row.lawyerEmail };
  // A cancelled case stops all its links, which for the party is the same as the lawyer revoking them.
  if (row.revoked || row.status === "cancelled") return { state: "revoked", ...lawyer };
  if (row.submittedAt) {
    return { state: "submitted", side: row.side, lawyerName: row.lawyerName, submittedAt: row.submittedAt };
  }
  if (!row.active) return { state: "expired", ...lawyer };
  return {
    state: "active",
    partyId: row.partyId,
    caseId: row.caseId,
    side: row.side,
    email: row.email,
    draft: row.draft,
    propertyType: row.propertyType,
    property: row.property,
    terms: row.terms,
    lawyerName: row.lawyerName,
    lawyerEmail: row.lawyerEmail,
  };
}

/** Conditions under which a token may still change the party's row (re-checked inside every write). */
function writableByToken(token: string) {
  return and(
    eq(parties.tokenHash, hashToken(token)),
    gt(parties.tokenExpiresAt, sql`now()`),
    isNull(parties.submittedAt),
  );
}

export type DraftSaveResult = "saved" | Exclude<PartyLink["state"], "active">;

/** Autosaves the party's flat form values. The first save is recorded in the audit log, later ones are not. */
export async function savePartyDraft(token: string, draft: Record<string, string>): Promise<DraftSaveResult> {
  const link = await resolvePartyLink(token);
  if (link.state !== "active") return link.state;

  const [saved] = await db.transaction(async (tx) => {
    const rows = await tx
      .update(parties)
      .set({ draft })
      .where(and(eq(parties.id, link.partyId), writableByToken(token)))
      .returning({ id: parties.id });
    if (rows.length > 0 && link.draft === null) {
      await tx.insert(auditLog).values({
        caseId: link.caseId,
        action: "party.form_started",
        detail: { side: link.side },
      });
    }
    return rows;
  });
  if (saved) return "saved";

  // Revoked, expired or submitted between the lookup and the write.
  const now = await resolvePartyLink(token);
  return now.state === "active" ? "invalid" : now.state;
}

export type SubmitResult = { status: "submitted" | "duplicate"; submittedAt: Date } | { status: "invalid" | "expired" };

function refusedSubmission(link: PartyLink): SubmitResult {
  if (link.state === "submitted") return { status: "duplicate", submittedAt: link.submittedAt };
  return { status: link.state === "expired" ? "expired" : "invalid" };
}

/**
 * Stores the submitted data once. A second submission (double click, second tab) is refused as "duplicate".
 * When both parties have submitted, the case moves to `filled`.
 */
export async function submitPartyForm(token: string, data: PartyData): Promise<SubmitResult> {
  const link = await resolvePartyLink(token);
  if (link.state !== "active") return refusedSubmission(link);

  return db.transaction(async (tx): Promise<SubmitResult> => {
    // Lock the case so two parties submitting at the same moment cannot both miss the status change.
    const [current] = await tx
      .select({ status: cases.status })
      .from(cases)
      .where(eq(cases.id, link.caseId))
      .for("update");
    if (!current || current.status === "cancelled") return { status: "invalid" };

    const updated = await tx
      .update(parties)
      .set({ data, draft: null, submittedAt: sql`now()` })
      .where(and(eq(parties.id, link.partyId), writableByToken(token)))
      .returning({ submittedAt: parties.submittedAt });
    if (updated.length === 0) return refusedSubmission(await resolvePartyLink(token));

    await tx.insert(auditLog).values({
      caseId: link.caseId,
      action: "party.submitted",
      detail: {
        side: link.side,
        discrepancy: data.confirmation.status === "discrepancy",
        spouse: Boolean(data.spouse),
      },
    });

    const [{ submitted }] = await tx
      .select({ submitted: count(parties.submittedAt) })
      .from(parties)
      .where(eq(parties.caseId, link.caseId));
    if (submitted === 2 && (current.status === "created" || current.status === "waiting_parties")) {
      await tx.update(cases).set({ status: "filled" }).where(eq(cases.id, link.caseId));
      await tx.insert(auditLog).values({
        caseId: link.caseId,
        action: "case.status_changed",
        detail: { from: current.status, to: "filled" },
      });
    }
    return { status: "submitted", submittedAt: updated[0].submittedAt! };
  });
}

/**
 * Reopens a submitted party form, e.g. so the party can correct its data through a new link. The submitted
 * values go back to the draft (without consent), and a filled or reviewed case returns to waiting for parties.
 */
export async function reopenPartyForm(
  tx: Tx,
  caseId: string,
  party: Pick<Party, "side" | "data">,
  caseStatus: CaseStatus,
  userId: string,
) {
  const data = party.data as PartyData;
  await tx
    .update(parties)
    .set({ submittedAt: null, data: {}, draft: "person" in data ? toFormValues(data) : null })
    .where(and(eq(parties.caseId, caseId), eq(parties.side, party.side)));
  await tx.insert(auditLog).values({ caseId, userId, action: "party.reopened", detail: { side: party.side } });
  if (caseStatus === "filled" || caseStatus === "reviewed") {
    await tx.update(cases).set({ status: "waiting_parties" }).where(eq(cases.id, caseId));
    await tx.insert(auditLog).values({
      caseId,
      userId,
      action: "case.status_changed",
      detail: { from: caseStatus, to: "waiting_parties" },
    });
  }
}
