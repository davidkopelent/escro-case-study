import type { Metadata } from "next";
import { Plus } from "lucide-react";
import Link from "next/link";
import { PartyStateBadge } from "@/components/party-state-badge";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { caseStatus, type CaseStatus } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { countCasesByStatus, linkState, listCases } from "@/lib/cases";
import {
  bySide,
  caseStatusBadge,
  caseStatusLabels,
  formatDate,
  partySideLabels,
  propertyTypeLabels,
} from "@/lib/labels";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Případy — Escro" };

function parseStatus(value: string | string[] | undefined): CaseStatus | undefined {
  return caseStatus.enumValues.find((s) => s === value);
}

export default async function CasesPage({ searchParams }: PageProps<"/admin/pripady">) {
  const user = await requireUser();
  const status = parseStatus((await searchParams).stav);
  const [rows, counts] = await Promise.all([listCases(user, status), countCasesByStatus(user)]);
  const total = Object.values(counts).reduce((sum, n) => sum + n, 0);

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
              <Link href="/admin/pripady" className="text-sm text-accent underline underline-offset-4">
                Zobrazit všechny případy
              </Link>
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
                <TableHead>Strany</TableHead>
                <TableHead className="hidden md:table-cell">Advokát</TableHead>
                <TableHead className="hidden md:table-cell">Založeno</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((c) => (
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
                      {/* On small screens the lawyer and date columns are hidden, so show them here. */}
                      <span className="md:hidden">
                        {" "}
                        · {c.lawyer.name} · {formatDate(c.createdAt)}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={caseStatusBadge[c.status]}>{caseStatusLabels[c.status]}</Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col gap-1.5 text-sm">
                      {c.parties.toSorted(bySide).map((p) => (
                        <div key={p.side} className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span className="w-24 text-muted-foreground">{partySideLabels[p.side]}</span>
                          <PartyStateBadge state={linkState(p)} />
                          <span className="break-all text-muted-foreground md:break-normal">{p.email}</span>
                        </div>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell className="hidden text-sm md:table-cell">{c.lawyer.name}</TableCell>
                  <TableCell className="hidden text-sm md:table-cell">{formatDate(c.createdAt)}</TableCell>
                </TableRow>
              ))}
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
