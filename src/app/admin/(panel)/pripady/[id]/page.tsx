import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PartyStateBadge } from "@/components/party-state-badge";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { requireUser } from "@/lib/auth";
import { getCaseForUser, linkState, sellerSpouseMissing } from "@/lib/cases";
import {
  auditActionLabels,
  bySide,
  caseStatusBadge,
  caseStatusLabels,
  formatDateTime,
  formatIsoDate,
  formatMoney,
  ownershipLabels,
  partySideGenitive,
  partySideLabels,
  propertyTypeLabels,
} from "@/lib/labels";
import { partySide, type CaseStatus, type PartySide } from "@/db/schema";
import { PartyLinkControls } from "./party-link";

const isPartySide = (value: unknown): value is PartySide =>
  typeof value === "string" && (partySide.enumValues as readonly string[]).includes(value);

export const metadata: Metadata = { title: "Případ — Escro" };

// Party data, editing and review come with a later spec; this page covers the case summary and links.
export default async function CaseDetailPage({ params }: PageProps<"/admin/pripady/[id]">) {
  const user = await requireUser();
  const { id } = await params;
  const found = await getCaseForUser(user, id);
  // Same 404 for a missing case and for another lawyer's case.
  if (!found) notFound();

  const { property, terms } = found;
  const parties = found.parties.toSorted(bySide);
  const cancelled = found.status === "cancelled";
  const spouseMissing = sellerSpouseMissing(property, parties.find((p) => p.side === "seller"));

  return (
    <>
      <div className="flex flex-col gap-2">
        <Link href="/admin/pripady" className="flex w-fit items-center gap-1 text-sm text-accent hover:underline">
          <ArrowLeft aria-hidden className="size-4" />
          Případy
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-tight">{property.address.text}</h1>
          {/* Cancelled is struck through here in the detail, not in the list. */}
          <Badge variant={caseStatusBadge[found.status]} className={cancelled ? "line-through" : undefined}>
            {caseStatusLabels[found.status]}
          </Badge>
        </div>
        <p className="text-sm text-muted-foreground">
          {propertyTypeLabels[found.propertyType]} · advokát {found.lawyer.name} · založeno{" "}
          {formatDateTime(found.createdAt)}
        </p>
      </div>

      {spouseMissing && (
        <div role="alert" className="rounded-lg border border-destructive/40 bg-card p-4 text-sm">
          <p className="font-medium text-destructive">Nesrovnalost: chybí manžel/manželka prodávajícího</p>
          <p className="mt-1">
            Podle listu vlastnictví je nemovitost ve společném jmění manželů, ale prodávající ve formuláři neuvedl
            manžela/manželku. Nemovitost v SJM musí prodat oba manželé společně.
          </p>
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="gap-3 p-4">
          <h2 className="font-semibold">Nemovitost</h2>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
            <Item label="Adresa">
              {property.address.text}{" "}
              {!property.address.verified && <Badge variant="outline">neověřeno v RÚIAN</Badge>}
            </Item>
            {property.unitNumber && <Item label="Číslo jednotky">{property.unitNumber}</Item>}
            {property.commonPartsShare && <Item label="Podíl na spol. částech">{property.commonPartsShare}</Item>}
            {property.houseNumber && <Item label="Číslo popisné">{property.houseNumber}</Item>}
            {property.relatedParcels && property.relatedParcels.length > 0 && (
              <Item label="Související pozemky">{property.relatedParcels.join(", ")}</Item>
            )}
            <Item label="Parcelní číslo">{property.parcelNumber}</Item>
            <Item label="List vlastnictví">{property.ownershipSheetNumber}</Item>
            <Item label="Katastrální území">{property.cadastralArea}</Item>
            <Item label="Obec">{property.municipality}</Item>
            <Item label="Vlastnictví">{property.ownership ? ownershipLabels[property.ownership] : "—"}</Item>
          </dl>
        </Card>

        <Card className="gap-3 p-4">
          <h2 className="font-semibold">Podmínky</h2>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
            <Item label="Kupní cena">{formatMoney(terms.price.amount, terms.price.currency)}</Item>
            <Item label="Záloha">{terms.deposit ? formatMoney(terms.deposit.amount, terms.price.currency) : "—"}</Item>
            <Item label="Lhůta pro úhradu">{formatIsoDate(terms.paymentDeadline)}</Item>
            <Item label="Způsob úhrady">{terms.paymentMethod}</Item>
            <Item label="Typ úschovy">{terms.escrowType}</Item>
          </dl>
        </Card>
      </div>

      <section className="flex flex-col gap-4">
        <h2 className="text-lg font-semibold">Odkazy pro strany</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {parties.map((party) => {
            const state = linkState(party);
            return (
              <Card key={party.side} className="gap-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-medium">Odkaz pro {partySideGenitive[party.side]}</h3>
                    <p className="text-sm text-muted-foreground">
                      {partySideLabels[party.side]}: {party.email}
                    </p>
                  </div>
                  <PartyStateBadge state={state} />
                </div>
                {state === "active" && party.tokenExpiresAt && (
                  <p className="text-sm">Odkaz platí do {formatDateTime(party.tokenExpiresAt)}.</p>
                )}
                {state === "expired" && <p className="text-sm">Odkaz vypršel. Vygenerujte nový a pošlete ho straně.</p>}
                {state === "none" && <p className="text-sm">Strana zatím nemá platný odkaz.</p>}
                {state === "submitted" && party.submittedAt && (
                  <p className="text-sm">Formulář odeslán {formatDateTime(party.submittedAt)}.</p>
                )}
                <PartyLinkControls
                  caseId={found.id}
                  side={party.side}
                  hasActiveLink={state === "active"}
                  disabled={cancelled}
                />
              </Card>
            );
          })}
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Historie změn</h2>
        <ol className="flex flex-col gap-1.5 text-sm">
          {found.auditLog.map((entry) => {
            const side = isPartySide(entry.detail.side) ? entry.detail.side : null;
            const to = entry.detail.to;
            // Without a user, the action came from a party's link, or the app changed the status after a submission.
            const actor =
              entry.user?.name ??
              (entry.action === "case.status_changed"
                ? "automaticky"
                : side
                  ? `${partySideLabels[side]} přes odkaz`
                  : "strana přes odkaz");
            return (
              <li key={entry.id} className="flex flex-wrap gap-x-2">
                <span className="text-muted-foreground">{formatDateTime(entry.createdAt)}</span>
                <span>
                  {auditActionLabels[entry.action] ?? entry.action}
                  {entry.user && side && ` pro ${partySideGenitive[side]}`}
                  {entry.action === "case.status_changed" &&
                    typeof to === "string" &&
                    to in caseStatusLabels &&
                    `: ${caseStatusLabels[to as CaseStatus]}`}
                </span>
                <span className="text-muted-foreground">· {actor}</span>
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
