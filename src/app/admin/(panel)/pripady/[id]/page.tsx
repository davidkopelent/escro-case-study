import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { requireUser } from "@/lib/auth";
import { getCaseForUser, linkState } from "@/lib/cases";
import {
  auditActionLabels,
  bySide,
  caseStatusLabels,
  formatDateTime,
  formatMoney,
  partySideLabels,
  propertyTypeLabels,
} from "@/lib/labels";
import { PartyLinkControls } from "./party-link";

export const metadata: Metadata = { title: "Případ — Escro" };
const linkStateText = {
  none: "Bez platného odkazu",
  active: "Odkaz platný",
  expired: "Odkaz vypršel",
  submitted: "Formulář odeslán",
} as const;

// Party data, editing and review come with spec 05; this page covers the case summary and links.
export default async function CaseDetailPage({ params }: PageProps<"/admin/pripady/[id]">) {
  const user = await requireUser();
  const { id } = await params;
  const found = await getCaseForUser(user, id);
  // Same 404 for a missing case and for another lawyer's case.
  if (!found) notFound();

  const { property, terms } = found;
  const parties = found.parties.toSorted(bySide);
  const cancelled = found.status === "cancelled";

  return (
    <>
      <div className="flex flex-col gap-2">
        <Link href="/admin/pripady" className="text-sm text-muted-foreground hover:text-foreground">
          ← Případy
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-tight">{property.address.text}</h1>
          <Badge variant="secondary">{caseStatusLabels[found.status]}</Badge>
        </div>
        <p className="text-sm text-muted-foreground">
          {propertyTypeLabels[found.propertyType]} · advokát {found.lawyer.name} · založeno{" "}
          {formatDateTime(found.createdAt)}
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-lg border p-4">
          <h2 className="mb-3 font-semibold">Nemovitost</h2>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
            <Item label="Adresa">
              {property.address.text}{" "}
              {!property.address.verified && <Badge variant="outline">neověřeno v RÚIAN</Badge>}
            </Item>
            <Item label="Parcelní číslo">{property.parcelNumber}</Item>
            <Item label="Katastrální území">{property.cadastralArea}</Item>
            <Item label="Obec">{property.municipality}</Item>
            <Item label="List vlastnictví">{property.ownershipSheetNumber}</Item>
            {property.unitNumber && <Item label="Číslo jednotky">{property.unitNumber}</Item>}
            {property.commonPartsShare && <Item label="Podíl na spol. částech">{property.commonPartsShare}</Item>}
            {property.houseNumber && <Item label="Číslo popisné">{property.houseNumber}</Item>}
            {property.relatedParcels && property.relatedParcels.length > 0 && (
              <Item label="Související pozemky">{property.relatedParcels.join(", ")}</Item>
            )}
          </dl>
        </section>

        <section className="rounded-lg border p-4">
          <h2 className="mb-3 font-semibold">Podmínky</h2>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
            <Item label="Kupní cena">{formatMoney(terms.price.amount, terms.price.currency)}</Item>
            <Item label="Záloha">{terms.deposit ? formatMoney(terms.deposit.amount, terms.price.currency) : "—"}</Item>
            <Item label="Způsob úhrady">{terms.paymentMethod}</Item>
            <Item label="Lhůta úhrady">{terms.paymentDeadline}</Item>
            <Item label="Typ úschovy">{terms.escrowType}</Item>
          </dl>
        </section>
      </div>

      <section className="flex flex-col gap-4">
        <h2 className="text-lg font-semibold">Odkazy pro strany</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {parties.map((party) => {
            const state = linkState(party);
            return (
              <div key={party.side} className="flex flex-col gap-3 rounded-lg border p-4">
                <div>
                  <p className="font-medium">{partySideLabels[party.side]}</p>
                  <p className="text-sm text-muted-foreground">{party.email}</p>
                </div>
                <p className="text-sm">
                  {linkStateText[state]}
                  {state === "active" && party.tokenExpiresAt && (
                    <span className="text-muted-foreground"> do {formatDateTime(party.tokenExpiresAt)}</span>
                  )}
                </p>
                <PartyLinkControls
                  caseId={found.id}
                  side={party.side}
                  hasLink={party.tokenHash !== null}
                  disabled={cancelled}
                />
              </div>
            );
          })}
        </div>
        <p className="text-xs text-muted-foreground">
          Odkaz se z bezpečnostních důvodů zobrazí jen při vygenerování. Pokud ho strana ztratí, vygenerujte nový —
          starý tím přestane platit.
        </p>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Historie změn</h2>
        <ol className="flex flex-col gap-1.5 text-sm">
          {found.auditLog.map((entry) => {
            const side = typeof entry.detail.side === "string" ? entry.detail.side : null;
            return (
              <li key={entry.id} className="flex flex-wrap gap-x-2">
                <span className="text-muted-foreground">{formatDateTime(entry.createdAt)}</span>
                <span>
                  {auditActionLabels[entry.action] ?? entry.action}
                  {side && side in partySideLabels && ` (${partySideLabels[side as keyof typeof partySideLabels].toLowerCase()})`}
                </span>
                <span className="text-muted-foreground">· {entry.user?.name ?? "strana přes odkaz"}</span>
              </li>
            );
          })}
        </ol>
      </section>
    </>
  );
}

function Item({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <>
      <dt className="text-muted-foreground">{label}</dt>
      <dd>{children}</dd>
    </>
  );
}
