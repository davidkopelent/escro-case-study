"use client";

import { Search, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { PartyStateBadge, type PartyFillState } from "@/components/party-state-badge";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { CaseStatus } from "@/db/schema";
import { caseStatusBadge, caseStatusLabels, normalizeSearch } from "@/lib/labels";
import { cn } from "@/lib/utils";

export type CaseListItem = {
  id: string;
  address: string;
  propertyType: string;
  status: CaseStatus;
  seller: PartyFillState | null;
  buyer: PartyFillState | null;
  price: string;
  lawyerName: string;
  createdAt: string;
  /** Normalized text the quick search matches against (property, party e-mails, lawyer for admin). */
  search: string;
};

export function CaseList({
  items,
  counts,
  status,
  showLawyer,
  initialQuery,
  empty,
}: {
  items: CaseListItem[];
  counts: Record<CaseStatus, number>;
  status: CaseStatus | undefined;
  showLawyer: boolean;
  initialQuery: string;
  /** Shown instead of the search and table when the status filter itself has no cases. */
  empty: React.ReactNode;
}) {
  const [query, setQuery] = useState(initialQuery);
  const filtersRef = useRef<HTMLElement>(null);

  // The active chip may sit off-screen in the swipeable row on a phone: bring it into view.
  useEffect(() => {
    const active = filtersRef.current?.querySelector<HTMLElement>("[aria-current=page]");
    active?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [status]);
  const total = Object.values(counts).reduce((sum, n) => sum + n, 0);

  // Every word must match somewhere, so „vinohrady novak“ narrows down instead of widening.
  const words = normalizeSearch(query).split(/\s+/).filter(Boolean);
  const shown = words.length ? items.filter((c) => words.every((w) => c.search.includes(w))) : items;

  function changeQuery(value: string) {
    setQuery(value);
    // Kept in the URL, so going back from a case detail returns to the same results.
    const url = new URL(window.location.href);
    if (value.trim()) url.searchParams.set("q", value);
    else url.searchParams.delete("q");
    window.history.replaceState(null, "", url);
  }

  function filterHref(s?: CaseStatus) {
    const params = new URLSearchParams();
    if (s) params.set("stav", s);
    if (query.trim()) params.set("q", query);
    const qs = params.toString();
    return qs ? `/admin/pripady?${qs}` : "/admin/pripady";
  }

  return (
    <>
      {/* On a phone the chips are one swipeable row running to the screen edges, instead of three wrapped rows. */}
      <nav
        ref={filtersRef}
        aria-label="Filtr podle stavu"
        className="-mx-4 flex snap-x scroll-px-4 gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden"
      >
        <FilterLink href={filterHref()} active={!status} count={total}>
          Vše
        </FilterLink>
        {/* The labels follow the status order; the schema itself is not imported into client code. */}
        {(Object.keys(caseStatusLabels) as CaseStatus[]).map((s) => (
          <FilterLink key={s} href={filterHref(s)} active={status === s} count={counts[s]}>
            {caseStatusLabels[s]}
          </FilterLink>
        ))}
      </nav>

      {items.length > 0 && (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
          <div className="relative sm:w-96">
            <Search
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              type="search"
              value={query}
              onChange={(e) => changeQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Escape" && changeQuery("")}
              aria-label="Hledat případy"
              placeholder={showLawyer ? "Adresa, e-mail strany nebo advokát" : "Adresa nebo e-mail strany"}
              // The browser's own clear button ignores the theme colours, so it is replaced by ours.
              className="pr-11 pl-9 [&::-webkit-search-cancel-button]:appearance-none"
            />
            {query && (
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => changeQuery("")}
                aria-label="Vymazat hledání"
                className="absolute top-1/2 right-1.5 -translate-y-1/2 text-muted-foreground"
              >
                <X aria-hidden />
              </Button>
            )}
          </div>
          {words.length > 0 && (
            <p aria-live="polite" className="text-sm text-muted-foreground">
              Nalezeno {shown.length} z {items.length}
            </p>
          )}
        </div>
      )}

      {items.length === 0 ? (
        empty
      ) : (
        <>
          {shown.length === 0 ? (
            <Card className="items-center border-dashed p-8 text-center">
              <p className="font-medium">Hledání „{query.trim()}“ neodpovídá žádný případ.</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Hledá se v adrese a údajích nemovitosti{showLawyer ? ", jménu advokáta" : ""} a v e-mailech stran.
              </p>
              <Button variant="outline" className="mt-2" onClick={() => changeQuery("")}>
                Vymazat hledání
              </Button>
            </Card>
          ) : (
            <>
              {/* Below 640 px a card per case (a table with two columns does not fit); from sm up the table. */}
              <CaseCards items={shown} showLawyer={showLawyer} />
              <div className="hidden sm:block">
                <CaseTable items={shown} showLawyer={showLawyer} />
              </div>
            </>
          )}
        </>
      )}
    </>
  );
}

/** Keeps the postcode (120 00) in one piece, so a narrow card never breaks it across lines. */
const keepPostcode = (address: string) => address.replace(/\b(\d{3}) (\d{2})\b/g, "$1\u00a0$2");

function CaseCards({ items, showLawyer }: { items: CaseListItem[]; showLawyer: boolean }) {
  return (
    <ul className="flex flex-col gap-2 sm:hidden">
      {items.map((c) => (
        <li key={c.id}>
          {/* The whole card is clickable: the address link stretches over it (after:absolute). */}
          <Card className="relative gap-2 p-4 has-focus-visible:ring-3 has-focus-visible:ring-ring/50">
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-sm font-medium">
                <Link
                  href={`/admin/pripady/${c.id}`}
                  className="outline-none after:absolute after:inset-0 after:rounded-xl"
                >
                  {keepPostcode(c.address)}
                </Link>
              </h2>
              <Badge variant={caseStatusBadge[c.status]} className="shrink-0">
                {caseStatusLabels[c.status]}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              <span className="whitespace-nowrap">{c.propertyType}</span> ·{" "}
              <span className="whitespace-nowrap">{c.price}</span> ·{" "}
              <span className="whitespace-nowrap">{c.createdAt}</span>
              {showLawyer && (
                <>
                  {" "}
                  · <span className="whitespace-nowrap">{c.lawyerName}</span>
                </>
              )}
            </p>
            {/* One row from 360 px; on the narrowest phones the buyer wraps instead of being cut off. */}
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
              {c.seller && <PartyMobile label="Prodávající" state={c.seller} />}
              {c.buyer && <PartyMobile label="Kupující" state={c.buyer} />}
            </div>
          </Card>
        </li>
      ))}
    </ul>
  );
}

function CaseTable({ items, showLawyer }: { items: CaseListItem[]; showLawyer: boolean }) {
  return (
    <Card className="gap-0 py-0">
      <Table className="[&_td:first-child]:pl-4 [&_td:last-child]:pr-4 [&_th:first-child]:pl-4 [&_th:last-child]:pr-4">
        <TableHeader>
          <TableRow>
            <TableHead>Nemovitost</TableHead>
            <TableHead className="hidden md:table-cell">Typ</TableHead>
            <TableHead>Stav</TableHead>
            <TableHead className="hidden md:table-cell">Prodávající</TableHead>
            <TableHead className="hidden md:table-cell">Kupující</TableHead>
            <TableHead className="hidden text-right md:table-cell">Cena</TableHead>
            {showLawyer && <TableHead className="hidden md:table-cell">Advokát</TableHead>}
            <TableHead className="hidden md:table-cell">Založeno</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((c) => (
            // The whole row is clickable: the address link stretches over the row (after:absolute).
            <TableRow key={c.id} className="relative cursor-pointer">
              <TableCell className="whitespace-normal">
                <Link
                  href={`/admin/pripady/${c.id}`}
                  className="font-medium after:absolute after:inset-0 focus-visible:outline-none after:focus-visible:ring-3 after:focus-visible:ring-ring/50"
                >
                  {c.address}
                </Link>
                {/* On small screens the other columns are hidden, so show their values here. */}
                <div className="text-xs text-muted-foreground md:hidden">
                  {c.propertyType} · {c.price}
                  {showLawyer && ` · ${c.lawyerName}`} · {c.createdAt}
                </div>
                <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs md:hidden">
                  {c.seller && <PartyMobile label="Prodávající" state={c.seller} />}
                  {c.buyer && <PartyMobile label="Kupující" state={c.buyer} />}
                </div>
              </TableCell>
              <TableCell className="hidden text-sm md:table-cell">{c.propertyType}</TableCell>
              <TableCell>
                <Badge variant={caseStatusBadge[c.status]}>{caseStatusLabels[c.status]}</Badge>
              </TableCell>
              <TableCell className="hidden md:table-cell">{c.seller && <PartyStateBadge state={c.seller} />}</TableCell>
              <TableCell className="hidden md:table-cell">{c.buyer && <PartyStateBadge state={c.buyer} />}</TableCell>
              <TableCell className="hidden text-right text-sm tabular-nums md:table-cell">{c.price}</TableCell>
              {showLawyer && <TableCell className="hidden text-sm md:table-cell">{c.lawyerName}</TableCell>}
              <TableCell className="hidden text-sm md:table-cell">{c.createdAt}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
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
      className={cn(buttonVariants({ variant: active ? "secondary" : "ghost", size: "sm" }), "shrink-0 snap-start")}
    >
      {children}
      <span className="tabular-nums text-muted-foreground">{count}</span>
    </Link>
  );
}

function PartyMobile({ label, state }: { label: string; state: PartyFillState }) {
  return (
    <span className="flex items-center gap-1">
      <span className="text-muted-foreground">{label}</span>
      <PartyStateBadge state={state} />
    </span>
  );
}
