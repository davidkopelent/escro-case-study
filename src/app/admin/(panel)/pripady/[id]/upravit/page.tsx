import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { editState } from "@/lib/case-edit";
import { getCaseForUser } from "@/lib/cases";
import { bySide, propertyTypeLabels } from "@/lib/labels";
import { submittedData } from "@/lib/review";
import { EditCaseForm } from "./edit-form";

export const metadata: Metadata = { title: "Upravit případ — Escro" };

export default async function EditCasePage({ params }: PageProps<"/admin/pripady/[id]/upravit">) {
  const user = await requireUser();
  const { id } = await params;
  const found = await getCaseForUser(user, id);
  if (!found) notFound();
  // Escro admin never edits case content, and a case past the editable point goes back to its detail.
  // updateCase checks the same again on the server.
  const edit = editState(found.status, found.parties);
  if (user.role !== "lawyer" || !edit.editable) redirect(`/admin/pripady/${id}`);

  const parties = found.parties.toSorted(bySide);
  const discrepancies = parties.flatMap((p) => {
    const confirmation = submittedData(p)?.confirmation;
    return confirmation?.status === "discrepancy" ? [{ side: p.side, note: confirmation.note }] : [];
  });

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Upravit případ</h1>
        <p className="text-sm text-muted-foreground">
          {found.property.address.text} · {propertyTypeLabels[found.propertyType]}
        </p>
      </div>
      <EditCaseForm
        caseId={found.id}
        propertyType={found.propertyType}
        property={found.property}
        terms={found.terms}
        emails={Object.fromEntries(parties.map((p) => [p.side, p.email]))}
        submitted={edit.submitted}
        discrepancies={discrepancies}
      />
    </div>
  );
}
