"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { auditLog, cases, parties, partySide, users, type PartySide } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { getCaseForUser, issuePartyLink, reopenPartyForm, revokePartyLink } from "@/lib/cases";
import { caseWarnings } from "@/lib/review";
import { verifyAddress } from "@/lib/ruian";
import { caseFormSchema, formDataToObject, toCaseRecord, toFieldErrors, type FieldErrors } from "@/lib/validation/case";

export type IssuedLink = { side: PartySide; path: string; expiresAt: Date };

export type CreateCaseState =
  | { status: "idle" }
  | { status: "error"; errors: FieldErrors }
  | { status: "created"; caseId: string; links: IssuedLink[] };

export async function createCase(_prev: CreateCaseState, formData: FormData): Promise<CreateCaseState> {
  const user = await requireUser();
  const isAdmin = user.role === "escro_admin";

  const parsed = caseFormSchema({ requireLawyer: isAdmin }).safeParse(formDataToObject(formData));
  if (!parsed.success) {
    return { status: "error", errors: toFieldErrors(parsed.error) };
  }
  const data = parsed.data;

  // A lawyer always creates cases for themself; only Escro admin chooses the lawyer.
  let lawyerId = user.id;
  if (isAdmin) {
    const [lawyer] = await db
      .select({ id: users.id })
      .from(users)
      .where(and(eq(users.id, data.lawyerId ?? ""), eq(users.role, "lawyer")))
      .limit(1)
      .catch(() => []);
    if (!lawyer) return { status: "error", errors: { lawyerId: "Vyberte advokáta ze seznamu." } };
    lawyerId = lawyer.id;
  }

  const record = toCaseRecord(data);
  const property = { ...record.property, address: await verifyAddress(record.property.address) };
  const terms = record.terms;

  const result = await db.transaction(async (tx) => {
    const [created] = await tx
      .insert(cases)
      .values({ lawyerId, status: "waiting_parties", propertyType: data.propertyType, property, terms })
      .returning({ id: cases.id });

    await tx.insert(parties).values([
      { caseId: created.id, side: "seller", email: data.sellerEmail },
      { caseId: created.id, side: "buyer", email: data.buyerEmail },
    ]);
    await tx.insert(auditLog).values({
      caseId: created.id,
      userId: user.id,
      action: "case.created",
      detail: { propertyType: data.propertyType, lawyerId },
    });

    const links = [
      await issuePartyLink(tx, created.id, "seller", user.id),
      await issuePartyLink(tx, created.id, "buyer", user.id),
    ];
    return { caseId: created.id, links };
  });

  revalidatePath("/admin/pripady");
  return { status: "created", ...result };
}

export type LinkActionState =
  | { status: "idle" }
  | { status: "error"; message: string }
  | { status: "issued"; link: IssuedLink }
  | { status: "revoked" };

// Server Action arguments come from the client, so they are checked here, not trusted.
async function loadEditableCase(caseId: string, side: PartySide) {
  const user = await requireUser();
  if (!partySide.enumValues.includes(side)) return { error: "Neznámá strana případu." } as const;
  const found = await getCaseForUser(user, caseId);
  if (!found) return { error: "Případ nebyl nalezen." } as const;
  if (found.status === "cancelled") return { error: "Případ je zrušený, odkazy nelze měnit." } as const;
  return { user, found } as const;
}

export async function regenerateLink(caseId: string, side: PartySide): Promise<LinkActionState> {
  const loaded = await loadEditableCase(caseId, side);
  if (loaded.error !== undefined) return { status: "error", message: loaded.error };
  const { user, found } = loaded;

  const party = found.parties.find((p) => p.side === side);
  const link = await db.transaction(async (tx) => {
    // A new link for a party that already submitted reopens its form, so it can correct the data.
    if (party?.submittedAt) await reopenPartyForm(tx, caseId, party, found.status, user.id);
    const issued = await issuePartyLink(tx, caseId, side, user.id);
    if (found.status === "created") {
      await tx.update(cases).set({ status: "waiting_parties" }).where(eq(cases.id, caseId));
    }
    return issued;
  });

  revalidatePath(`/admin/pripady/${caseId}`);
  return { status: "issued", link };
}

export async function revokeLink(caseId: string, side: PartySide): Promise<LinkActionState> {
  const loaded = await loadEditableCase(caseId, side);
  if (loaded.error !== undefined) return { status: "error", message: loaded.error };

  await db.transaction((tx) => revokePartyLink(tx, caseId, side, loaded.user.id));

  revalidatePath(`/admin/pripady/${caseId}`);
  return { status: "revoked" };
}

export type ReviewState = { status: "idle" } | { status: "error"; message: string } | { status: "reviewed" };

/** Only the case's own lawyer marks it as reviewed (Escro admin does not change case content). */
export async function markReviewed(caseId: string): Promise<ReviewState> {
  const user = await requireUser();
  if (user.role !== "lawyer") {
    return { status: "error", message: "Případ může označit jako zkontrolovaný jen advokát, kterému případ patří." };
  }
  const found = await getCaseForUser(user, caseId);
  if (!found) return { status: "error", message: "Případ nebyl nalezen." };
  if (found.status !== "filled") {
    return {
      status: "error",
      message: "Jako zkontrolovaný lze označit jen případ, ve kterém obě strany odeslaly údaje.",
    };
  }

  const warnings = caseWarnings(found.property, found.terms, found.parties).length;
  const updated = await db.transaction(async (tx) => {
    // Conditional update: a concurrent reopen or second click cannot mark a case that is no longer filled.
    const rows = await tx
      .update(cases)
      .set({ status: "reviewed" })
      .where(and(eq(cases.id, caseId), eq(cases.status, "filled")))
      .returning({ id: cases.id });
    if (rows.length > 0) {
      await tx.insert(auditLog).values({
        caseId,
        userId: user.id,
        action: "case.reviewed",
        detail: { from: "filled", to: "reviewed", warnings },
      });
    }
    return rows.length > 0;
  });
  if (!updated)
    return { status: "error", message: "Stav případu se mezitím změnil. Obnovte stránku a zkuste to znovu." };

  revalidatePath(`/admin/pripady/${caseId}`);
  return { status: "reviewed" };
}
