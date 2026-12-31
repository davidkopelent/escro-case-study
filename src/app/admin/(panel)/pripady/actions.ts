"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { auditLog, cases, parties, partySide, users, type PartySide } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { getCaseForUser, issuePartyLink, revokePartyLink } from "@/lib/cases";
import {
  caseFormSchema,
  formDataToObject,
  toCaseRecord,
  toFieldErrors,
  type FieldErrors,
} from "@/lib/validation/case";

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

  const { property, terms } = toCaseRecord(data);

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

  const link = await db.transaction(async (tx) => {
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
