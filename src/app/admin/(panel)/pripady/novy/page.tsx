import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { listLawyers } from "@/lib/cases";
import { CaseForm } from "./case-form";

export const metadata: Metadata = { title: "Nový případ — Escro" };
export default async function NewCasePage() {
  const user = await requireUser();
  // Only Escro admin assigns the lawyer; a lawyer's case is always their own.
  const lawyers = user.role === "escro_admin" ? await listLawyers() : null;

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <h1 className="text-2xl font-semibold tracking-tight">Nový případ</h1>
      <CaseForm lawyers={lawyers} />
    </div>
  );
}
