import type { Metadata } from "next";
import { Plus } from "lucide-react";
import Link from "next/link";
import { partyFillState, PartyStateBadge, type PartyFillState } from "@/components/party-state-badge";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { caseStatus, type CaseStatus } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { countCasesByStatus, listCases } from "@/lib/cases";
import { caseStatusBadge, caseStatusLabels, formatDate, formatMoney, propertyTypeLabels } from "@/lib/labels";
import { cn } from "@/lib/utils";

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
  const status = parseStatus((await searchParams).stav);
  const [rows, counts] = await Promise.all([listCases(user, status), countCasesByStatus(user)]);
  const total = Object.values(counts).reduce((sum, n) => sum + n, 0);
  // A lawyer sees only own cases, so the lawyer column is for Escro admin only.
  const showLawyer = user.role === "escro_admin";

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">Případy</h1>
        <Link href="/admin/pripady/novy" className={buttonVariants()}>
          <Plus aria-hidden data-icon="inline-start" />
          Založit případ
        </Link>
      </div>

      <nav aria-label="Filtr podle stavu" className="flex flex-wrap gap-2">
        <FilterLink href="/admin/pripady" active={!status} count={total}>
          Vše
        </FilterLink>
        {caseStatus.enumValues.map((s) => (
          <FilterLink key={s} href={`/admin/pripady?stav=${s}`} active={status === s} count={counts[s]}>
            {caseStatusLabels[s]}
          </FilterLink>
        ))}
      </nav>

      {rows.length === 0 ? (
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
      ) : (
        <Card className="gap-0 py-0">
          <Table className="[&_td:first-child]:pl-4 [&_td:last-child]:pr-4 [&_th:first-child]:pl-4 [&_th:last-child]:pr-4">
            <TableHeader>
              <TableRow>
                <TableHead>Nemovitost</TableHead>
                <TableHead>Stav</TableHead>
                <TableHead className="hidden md:table-cell">Prodávající</TableHead>
                <TableHead className="hidden md:table-cell">Kupující</TableHead>
                <TableHead className="hidden text-right md:table-cell">Cena</TableHead>
                {showLawyer && <TableHead className="hidden md:table-cell">Advokát</TableHead>}
                <TableHead className="hidden md:table-cell">Založeno</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((c) => {
                const seller = c.parties.find((p) => p.side === "seller");
                const buyer = c.parties.find((p) => p.side === "buyer");
                const price = formatMoney(c.terms.price.amount, c.terms.price.currency);
                return (
                  // The whole row is clickable: the address link stretches over the row (after:absolute).
                  <TableRow key={c.id} className="relative cursor-pointer">
                    <TableCell className="whitespace-normal">
                      <Link
                        href={`/admin/pripady/${c.id}`}
                        className="font-medium after:absolute after:inset-0 focus-visible:outline-none after:focus-visible:ring-3 after:focus-visible:ring-ring/50"
                      >
                        {c.property.address.text}
                      </Link>
                      <div className="text-xs text-muted-foreground">
                        {propertyTypeLabels[c.propertyType]}
                        {/* On small screens the other columns are hidden, so show their values here. */}
                        <span className="md:hidden">
                          {" "}
                          · {price}
                          {showLawyer && ` · ${c.lawyer.name}`} · {formatDate(c.createdAt)}
                        </span>
                      </div>
                      <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs md:hidden">
                        {seller && <PartyMobile label="Prodávající" state={partyFillState(seller)} />}
                        {buyer && <PartyMobile label="Kupující" state={partyFillState(buyer)} />}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={caseStatusBadge[c.status]}>{caseStatusLabels[c.status]}</Badge>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      {seller && <PartyStateBadge state={partyFillState(seller)} />}
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      {buyer && <PartyStateBadge state={partyFillState(buyer)} />}
                    </TableCell>
                    <TableCell className="hidden text-right text-sm tabular-nums md:table-cell">{price}</TableCell>
                    {showLawyer && <TableCell className="hidden text-sm md:table-cell">{c.lawyer.name}</TableCell>}
                    <TableCell className="hidden text-sm md:table-cell">{formatDate(c.createdAt)}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Card>
      )}
    </>
  );
}

function FilterLink({
  href,
  active,
  count,
  children,
}: {
  href: string;
  active: boolean;
  count: number;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={buttonVariants({ variant: active ? "secondary" : "ghost", size: "sm" })}
    >
      {children}
      <span className="tabular-nums text-muted-foreground">{count}</span>
    </Link>
  );
}

function PartyMobile({ label, state }: { label: string; state: PartyFillState }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className="text-muted-foreground">{label}</span>
      <PartyStateBadge state={state} />
    </span>
  );
}
