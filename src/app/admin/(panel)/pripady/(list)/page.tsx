import type { Metadata } from "next";
import { Plus } from "lucide-react";
import Link from "next/link";
import { partyFillState } from "@/components/party-state-badge";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { caseStatus, type CaseStatus } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { countCasesByStatus, listCases } from "@/lib/cases";
import { caseStatusLabels, formatDate, formatMoney, normalizeSearch, propertyTypeLabels } from "@/lib/labels";
import { cn } from "@/lib/utils";
import { CaseList, type CaseListItem } from "./case-list";

export const metadata: Metadata = { title: "Případy — Escro" };

function parseStatus(value: string | string[] | undefined): CaseStatus | undefined {
  return caseStatus.enumValues.find((s) => s === value);
}

/** What happens next when a status filter is empty, so the empty list still tells the lawyer where cases come from. */
const emptyFilterHints: Record<CaseStatus, string> = {
  created: "Nově založený případ tu zůstane, dokud stranám nevygenerujete odkazy.",
  waiting_parties:
    "Případ se sem dostane, jakmile stranám vygenerujete odkazy, a zůstane tu, dokud obě údaje neodešlou.",
  filled: "Případ se sem dostane, až obě strany odešlou údaje. Pak ho zkontrolujete v detailu.",
  reviewed: "Sem patří případy, které advokát po kontrole údajů označil jako zkontrolované.",
  cancelled: "Zrušené případy se zobrazí tady.",
};

export default async function CasesPage({ searchParams }: PageProps<"/admin/pripady">) {
  const user = await requireUser();
  const params = await searchParams;
  const status = parseStatus(params.stav);
  const query = typeof params.q === "string" ? params.q : "";
  const [rows, counts] = await Promise.all([listCases(user, status), countCasesByStatus(user)]);
  // A lawyer sees only own cases, so the lawyer column (and searching by lawyer) is for Escro admin only.
  const showLawyer = user.role === "escro_admin";

  const items: CaseListItem[] = rows.map((c) => {
    const seller = c.parties.find((p) => p.side === "seller");
    const buyer = c.parties.find((p) => p.side === "buyer");
    const { address, cadastralArea, municipality, parcelNumber, unitNumber } = c.property;
    return {
      id: c.id,
      address: address.text,
      propertyType: propertyTypeLabels[c.propertyType],
      status: c.status,
      seller: seller ? partyFillState(seller) : null,
      buyer: buyer ? partyFillState(buyer) : null,
      price: formatMoney(c.terms.price.amount, c.terms.price.currency),
      lawyerName: c.lawyer.name,
      createdAt: formatDate(c.createdAt),
      search: normalizeSearch(
        [
          address.text,
          cadastralArea,
          municipality,
          parcelNumber,
          unitNumber,
          ...c.parties.map((p) => p.email),
          showLawyer ? c.lawyer.name : "",
        ].join(" "),
      ),
    };
  });

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">Případy</h1>
        <Link href="/admin/pripady/novy" className={buttonVariants()}>
          <Plus aria-hidden data-icon="inline-start" />
          Založit případ
        </Link>
      </div>

      <CaseList
        items={items}
        counts={counts}
        status={status}
        showLawyer={showLawyer}
        initialQuery={query}
        empty={
          <Card className="items-center border-dashed p-8 text-center">
            {status ? (
              <>
                <p className="font-medium">Žádný případ ve stavu „{caseStatusLabels[status]}“.</p>
                <p className="mt-1 text-sm text-muted-foreground">{emptyFilterHints[status]}</p>
                <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
                  <Link href="/admin/pripady" className={buttonVariants({ variant: "outline" })}>
                    Zobrazit všechny případy
                  </Link>
                  <Link href="/admin/jak-to-funguje" className="text-sm text-accent underline underline-offset-4">
                    Jak to funguje?
                  </Link>
                </div>
              </>
            ) : (
              <>
                <p className="font-medium">Zatím žádné případy — založte první.</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Založte první případ a pošlete stranám odkazy k vyplnění údajů.
                </p>
                <Link href="/admin/pripady/novy" className={cn(buttonVariants({ variant: "outline" }), "mt-2")}>
                  Založit první případ
                </Link>
                <Link href="/admin/jak-to-funguje" className="text-sm text-accent underline underline-offset-4">
                  Jak to funguje?
                </Link>
              </>
            )}
          </Card>
        }
      />
    </>
  );
}
