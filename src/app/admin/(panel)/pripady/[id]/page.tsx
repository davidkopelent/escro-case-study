import type { Metadata } from "next";
import { ArrowLeft, Info, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { partySide, type CaseStatus, type Party, type PartySide, type Terms } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { getCaseForUser, linkState } from "@/lib/cases";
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
import { caseWarnings, defectLabels, depositAfterDeadline, submittedData, type CaseWarning } from "@/lib/review";
import type { PartyData } from "@/lib/validation/party";
import { cn } from "@/lib/utils";
import { PartyLinkControls } from "./party-link";
import { ReviewAction } from "./review-action";

const isPartySide = (value: unknown): value is PartySide =>
  typeof value === "string" && (partySide.enumValues as readonly string[]).includes(value);

export const metadata: Metadata = { title: "Případ — Escro" };

export default async function CaseDetailPage({ params }: PageProps<"/admin/pripady/[id]">) {
  const user = await requireUser();
  const { id } = await params;
  const found = await getCaseForUser(user, id);
  // Same 404 for a missing case and for another lawyer's case.
  if (!found) notFound();

  const { property, terms } = found;
  const parties = found.parties.toSorted(bySide);
  const cancelled = found.status === "cancelled";
  const warnings = caseWarnings(property, terms, parties);
  const reviewedEntry = found.auditLog.find((entry) => entry.action === "case.reviewed");
  const spouseMissing = warnings.some((w) => w.id === "seller-spouse-missing");

  return (
    <>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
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
          {found.status === "reviewed" && reviewedEntry && (
            <p className="text-sm">
              Zkontrolováno {formatDateTime(reviewedEntry.createdAt)}
              {reviewedEntry.user && ` · ${reviewedEntry.user.name}`}
            </p>
          )}
        </div>
        {found.status === "filled" &&
          (user.role === "lawyer" ? (
            <ReviewAction caseId={found.id} warningCount={warnings.length} />
          ) : (
            <p className="max-w-xs text-sm text-muted-foreground sm:text-right">
              Obě strany odeslaly údaje. Jako zkontrolovaný případ označí advokát, kterému patří.
            </p>
          ))}
      </div>

      {warnings.length > 0 && <Warnings warnings={warnings} />}

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="gap-3 p-4">
          <h2 className="font-semibold">Nemovitost</h2>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
            <Item label="Adresa">
              {property.address.text} {!property.address.verified && <Badge variant="outline">neověřeno v RÚIAN</Badge>}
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
        <h2 className="text-lg font-semibold">Strany</h2>
        <div className="grid items-start gap-4 md:grid-cols-2">
          {parties.map((party) => (
            <PartyCard
              key={party.side}
              caseId={found.id}
              party={party}
              terms={terms}
              spouseMissing={party.side === "seller" && spouseMissing}
              cancelled={cancelled}
            />
          ))}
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

function Warnings({ warnings }: { warnings: CaseWarning[] }) {
  return (
    <Card className="gap-3 p-4">
      <h2 className="font-semibold">Ke kontrole ({warnings.length})</h2>
      <ul className="flex flex-col gap-2 text-sm">
        {warnings.map((w) => {
          const Icon = w.tone === "warning" ? TriangleAlert : Info;
          return (
            <li
              key={w.id}
              className={cn(
                "flex items-start gap-2 rounded-md p-3",
                w.tone === "warning" ? "bg-warning text-warning-foreground" : "bg-secondary",
              )}
            >
              <Icon aria-hidden className="mt-0.5 size-4 shrink-0" />
              <div className="flex min-w-0 flex-col gap-0.5">
                <p className="font-medium">{w.title}</p>
                {w.detail && <p className="break-words">{w.detail}</p>}
              </div>
            </li>
          );
        })}
      </ul>
      <p className="text-xs text-muted-foreground">
        Upozornění jsou informativní a neblokují označení případu jako zkontrolovaného.
      </p>
    </Card>
  );
}

type FillState = "empty" | "draft" | "submitted";

const fillStates: Record<FillState, { label: string; variant: "muted" | "warning" | "success" }> = {
  empty: { label: "Nevyplněno", variant: "muted" },
  draft: { label: "Rozpracováno", variant: "warning" },
  submitted: { label: "Odesláno", variant: "success" },
};

function PartyCard({
  caseId,
  party,
  terms,
  spouseMissing,
  cancelled,
}: {
  caseId: string;
  party: Party;
  terms: Terms;
  spouseMissing: boolean;
  cancelled: boolean;
}) {
  const data = submittedData(party);
  const fill: FillState = party.submittedAt ? "submitted" : party.draft ? "draft" : "empty";
  const link = linkState(party);

  return (
    <Card className="gap-4 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-semibold">{partySideLabels[party.side]}</h3>
          <p className="text-sm break-all text-muted-foreground">{party.email}</p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <Badge variant={fillStates[fill].variant}>{fillStates[fill].label}</Badge>
          {party.submittedAt && (
            <span className="text-xs text-muted-foreground">{formatDateTime(party.submittedAt)}</span>
          )}
        </div>
      </div>

      {data?.confirmation.status === "discrepancy" && (
        <div role="note" className="flex items-start gap-2 rounded-md bg-warning p-3 text-sm text-warning-foreground">
          <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
          <div className="flex min-w-0 flex-col gap-0.5">
            <p className="font-medium">Nahlášená nesrovnalost v údajích případu</p>
            <p className="break-words">{data.confirmation.note}</p>
          </div>
        </div>
      )}

      {data ? (
        <PartyDetails side={party.side} data={data} terms={terms} spouseMissing={spouseMissing} />
      ) : (
        <p className="text-sm text-muted-foreground">
          {fill === "draft"
            ? "Strana formulář vyplňuje. Údaje uvidíte po odeslání."
            : "Strana zatím formulář nevyplnila."}
        </p>
      )}

      <div className="flex flex-col gap-3 border-t pt-4">
        <h4 className="text-sm font-semibold">Odkaz</h4>
        {link === "active" && party.tokenExpiresAt && (
          <p className="text-sm">Odkaz platí do {formatDateTime(party.tokenExpiresAt)}.</p>
        )}
        {link === "expired" && <p className="text-sm">Odkaz vypršel. Vygenerujte nový a pošlete ho straně.</p>}
        {link === "none" && <p className="text-sm">Strana zatím nemá platný odkaz.</p>}
        {link === "submitted" && (
          <p className="text-sm text-muted-foreground">
            Pokud je potřeba údaje opravit, otevřete straně formulář k opravě přes nový odkaz.
          </p>
        )}
        <PartyLinkControls
          caseId={caseId}
          side={party.side}
          hasActiveLink={link === "active"}
          submitted={link === "submitted"}
          disabled={cancelled}
        />
      </div>
    </Card>
  );
}

const financingLabels = {
  own: "Vlastní prostředky",
  mortgage: "Hypotéka",
  combination: "Kombinace vlastních prostředků a hypotéky",
} as const;

function PartyDetails({
  side,
  data,
  terms,
  spouseMissing,
}: {
  side: PartySide;
  data: PartyData;
  terms: Terms;
  spouseMissing: boolean;
}) {
  const { person, spouse } = data;
  return (
    <div className="flex flex-col gap-4">
      <Group title={person.type === "natural" ? "Fyzická osoba" : "Právnická osoba"}>
        {person.type === "natural" ? (
          <>
            <Item label="Jméno">
              {person.firstName} {person.lastName}
            </Item>
            <Item label="Datum narození">{formatIsoDate(person.birthDate)}</Item>
            <Item label="Trvalé bydliště">
              <AddressValue text={person.address.text} verified={person.address.verified} />
            </Item>
          </>
        ) : (
          <>
            <Item label="Společnost">{person.companyName}</Item>
            <Item label="IČO">{person.ico}</Item>
            <Item label="Sídlo">
              <AddressValue text={person.registeredOffice.text} verified={person.registeredOffice.verified} />
            </Item>
            <Item label="Jedná">
              {person.representative.name}, {person.representative.role}
            </Item>
          </>
        )}
        <Item label="E-mail">
          <span className="break-all">{person.email}</span>
        </Item>
        <Item label="Telefon">{formatPhone(person.phone)}</Item>
      </Group>

      {person.type === "natural" && (
        <Group title="Společné jmění manželů">
          <Item label="SJM">
            {data.communityProperty ? "Ano" : "Ne"}{" "}
            {spouseMissing && <Badge variant="warning">chybí manžel/manželka</Badge>}
          </Item>
          {spouse && (
            <>
              <Item label="Manžel/manželka">
                {spouse.firstName} {spouse.lastName}
              </Item>
              <Item label="Datum narození">{formatIsoDate(spouse.birthDate)}</Item>
              <Item label="Trvalé bydliště">
                {spouse.sameAddressAsParty ? (
                  "stejné jako strana"
                ) : (
                  <AddressValue text={spouse.address.text} verified={spouse.address.verified} />
                )}
              </Item>
              <Item label="E-mail">
                {spouse.email ? <span className="break-all">{spouse.email}</span> : <Missing />}
              </Item>
              <Item label="Telefon">{spouse.phone ? formatPhone(spouse.phone) : <Missing />}</Item>
            </>
          )}
        </Group>
      )}

      {side === "seller" && data.seller && (
        <Group title="Prodej">
          <Item label="Účet pro výplatu">{formatAccount(data.bankAccount)}</Item>
          {(Object.keys(defectLabels) as (keyof typeof defectLabels)[]).map((key) => (
            <Item key={key} label={capitalize(defectLabels[key])}>
              {data.seller!.defects[key] ? <Badge variant="warning">Ano</Badge> : "Ne"}
            </Item>
          ))}
          {data.seller.defects.note && <Item label="Poznámka k vadám">{data.seller.defects.note}</Item>}
          <Item label="PENB">{data.seller.penb ? "Ano" : <Badge variant="warning">Nemá</Badge>}</Item>
          <Item label="Navrhované předání">{formatIsoDate(data.seller.handoverDate)}</Item>
        </Group>
      )}

      {side === "buyer" && data.buyer && (
        <Group title="Koupě">
          <Item label="Financování">{financingLabels[data.buyer.financing]}</Item>
          <Item label="Účet pro vrácení">{formatAccount(data.bankAccount)}</Item>
          <Item label="Složení do úschovy">
            {formatIsoDate(data.buyer.depositDate)}{" "}
            {depositAfterDeadline(data, terms) && <Badge variant="warning">po lhůtě</Badge>}
          </Item>
        </Group>
      )}

      <p className="text-xs text-muted-foreground">
        Souhlas se zpracováním údajů udělen {formatDateTime(new Date(data.consentAt))}.
      </p>
    </div>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <h4 className="text-sm font-semibold">{title}</h4>
      <dl className="grid grid-cols-[9rem_1fr] gap-x-4 gap-y-1.5 text-sm">{children}</dl>
    </div>
  );
}

function AddressValue({ text, verified }: { text: string; verified: boolean }) {
  return (
    <>
      {text} {!verified && <Badge variant="outline">neověřeno v RÚIAN</Badge>}
    </>
  );
}

function Missing() {
  return <span className="text-muted-foreground">neuvedeno</span>;
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** +420777123456 → +420 777 123 456; other numbers as stored. */
function formatPhone(phone: string): string {
  const match = /^(\+420)?(\d{3})(\d{3})(\d{3})$/.exec(phone);
  return match ? [match[1], match[2], match[3], match[4]].filter(Boolean).join(" ") : phone;
}

/** IBAN in groups of four for reading; Czech account numbers as entered. */
function formatAccount(account: string): string {
  return /^[A-Z]{2}\d{2}/.test(account) ? account.replace(/(.{4})/g, "$1 ").trim() : account;
}

function Item({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </>
  );
}
