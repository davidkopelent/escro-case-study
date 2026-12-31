import type { Metadata } from "next";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { caseStatus, type CaseStatus } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { linkState, listCases } from "@/lib/cases";
import { bySide, caseStatusLabels, formatDate, partySideLabels, propertyTypeLabels } from "@/lib/labels";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Případy — Escro" };
const linkStateLabels = {
  none: "bez odkazu",
  active: "čeká",
  expired: "odkaz vypršel",
  submitted: "odesláno",
} as const;

function parseStatus(value: string | string[] | undefined): CaseStatus | undefined {
  return caseStatus.enumValues.find((s) => s === value);
}

export default async function CasesPage({ searchParams }: PageProps<"/admin/pripady">) {
  const user = await requireUser();
  const status = parseStatus((await searchParams).stav);
  const rows = await listCases(user, status);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">Případy</h1>
        <Link href="/admin/pripady/novy" className={buttonVariants()}>
          Založit případ
        </Link>
      </div>

      <nav aria-label="Filtr podle stavu" className="flex flex-wrap gap-2">
        <FilterLink href="/admin/pripady" active={!status}>
          Vše
        </FilterLink>
        {caseStatus.enumValues.map((s) => (
          <FilterLink key={s} href={`/admin/pripady?stav=${s}`} active={status === s}>
            {caseStatusLabels[s]}
          </FilterLink>
        ))}
      </nav>

      {rows.length === 0 ? (
        <div className="rounded-lg border border-dashed p-10 text-center">
          {status ? (
            <>
              <p className="font-medium">Žádný případ ve stavu „{caseStatusLabels[status]}“.</p>
              <Link href="/admin/pripady" className="mt-2 inline-block text-sm underline underline-offset-4">
                Zobrazit všechny případy
              </Link>
            </>
          ) : (
            <>
              <p className="font-medium">Zatím tu nejsou žádné případy.</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Založte první případ a pošlete stranám odkazy k vyplnění údajů.
              </p>
              <Link href="/admin/pripady/novy" className={cn(buttonVariants(), "mt-4")}>
                Založit první případ
              </Link>
            </>
          )}
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nemovitost</TableHead>
              <TableHead>Stav</TableHead>
              <TableHead>Strany</TableHead>
              <TableHead>Advokát</TableHead>
              <TableHead>Založeno</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((c) => (
              <TableRow key={c.id}>
                <TableCell className="whitespace-normal">
                  <Link href={`/admin/pripady/${c.id}`} className="font-medium underline-offset-4 hover:underline">
                    {c.property.address.text}
                  </Link>
                  <div className="text-xs text-muted-foreground">{propertyTypeLabels[c.propertyType]}</div>
                </TableCell>
                <TableCell>
                  <Badge variant={c.status === "cancelled" ? "outline" : "secondary"}>
                    {caseStatusLabels[c.status]}
                  </Badge>
                </TableCell>
                <TableCell className="text-sm">
                  {c.parties.toSorted(bySide).map((p) => (
                      <div key={p.side}>
                        <span className="text-muted-foreground">{partySideLabels[p.side]}:</span> {p.email}{" "}
                        <span className="text-xs text-muted-foreground">({linkStateLabels[linkState(p)]})</span>
                      </div>
                    ))}
                </TableCell>
                <TableCell className="text-sm">{c.lawyer.name}</TableCell>
                <TableCell className="text-sm">{formatDate(c.createdAt)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </>
  );
}

function FilterLink({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={buttonVariants({ variant: active ? "default" : "outline", size: "sm" })}
    >
      {children}
    </Link>
  );
}
