import type { Metadata } from "next";
import { ChevronDown, CircleCheck, Eye, Info, Pencil, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PartyStateBadge, partyFillState } from "@/components/party-state-badge";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { partySide, type Address, type CaseStatus, type Party, type PartySide, type Terms } from "@/db/schema";

import { requireUser, type SessionUser } from "@/lib/auth";
import { editState, type CaseChange } from "@/lib/case-edit";
import { getCaseForUser, linkState } from "@/lib/cases";
import {
  auditActionLabels,
  bySide,
  caseStatusBadge,
  caseStatusLabels,
  formatDate,
  formatAccount,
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
import { CaseTabs, type CaseTab } from "./case-tabs";
import { GenerateLinksButton, IssuedLinksHint, IssuedLinksProvider } from "./issued-links";
import { PartyLinkAction } from "./party-link";
import { ReviewAction } from "./review-action";

const isPartySide = (value: unknown): value is PartySide =>
  typeof value === "string" && (partySide.enumValues as readonly string[]).includes(value);

export const metadata: Metadata = { title: "Případ — Escro" };

type CaseDetail = NonNullable<Awaited<ReturnType<typeof getCaseForUser>>>;

export default async function CaseDetailPage({ params, searchParams }: PageProps<"/admin/pripady/[id]">) {
  const user = await requireUser();
  const { id } = await params;
  const query = await searchParams;
  const justEdited = query.upraveno === "1";
  const initialTab: CaseTab = query.zalozka === "historie" ? "historie" : "prehled";
  const found = await getCaseForUser(user, id);
  // Same 404 for a missing case and for another lawyer's case.
  if (!found) notFound();

  const { property, terms } = found;
  const parties = found.parties.toSorted(bySide);
  const cancelled = found.status === "cancelled";
  const warnings = caseWarnings(property, terms, parties);
  const spouseMissing = warnings.some((w) => w.id === "seller-spouse-missing");
  // Only the owning lawyer edits, and only before the parties submit or after one reported a discrepancy.
  const canEdit = user.role === "lawyer" && editState(found.status, found.parties).editable;
  const statusBadge = (
    // Cancelled is struck through here in the detail, not in the list.
    <Badge variant={caseStatusBadge[found.status]} className={cancelled ? "line-through" : undefined}>
      {caseStatusLabels[found.status]}
    </Badge>
  );

  return (
    <IssuedLinksProvider>
      <div className="flex flex-col gap-3">
        {/* Type and creation date sit right under the name, as its subtitle; the edit action comes after them. */}
        <div className="flex flex-col gap-0.5">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl leading-tight font-semibold tracking-tight">{property.address.text}</h1>
            <span className="hidden shrink-0 sm:inline-flex">{statusBadge}</span>
          </div>
          {/* On a phone the long address takes the whole row, so the status joins the type and date below it. */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
            <span className="sm:hidden">{statusBadge}</span>
            <span>
              {propertyTypeLabels[found.propertyType]} · založeno {formatDate(found.createdAt)}
            </span>
          </div>
        </div>
        {/* Escro admin never owns a case: make it obvious at first sight that this is someone else's case. */}
        {user.role === "escro_admin" && (
          <div>
            <Badge variant="outline" className="h-auto whitespace-normal">
              <Eye aria-hidden data-icon="inline-start" />
              Admin pohled — případ advokáta {found.lawyer.name}
            </Badge>
          </div>
        )}
        {canEdit && (
          <div>
            <Link href={`/admin/pripady/${found.id}/upravit`} className={buttonVariants({ variant: "outline" })}>
              <Pencil aria-hidden data-icon="inline-start" />
              Upravit případ
            </Link>
          </div>
        )}
      </div>

      {justEdited && (
        <p role="status" className="flex items-center gap-2 rounded-lg bg-success p-3 text-sm text-success-foreground">
          <CircleCheck aria-hidden className="size-4 shrink-0" />
          Změny případu jsou uložené a zapsané v historii změn.
        </p>
      )}

      <NextStep found={found} parties={parties} user={user} warningCount={warnings.length} />

      <CaseTabs
        initialTab={initialTab}
        historyCount={found.auditLog.length}
        overview={
          <>
            {warnings.length > 0 && <Warnings warnings={warnings} />}

            <section aria-labelledby="parties" className="flex flex-col gap-2">
              <h2 id="parties" className="text-base font-semibold">
                Smluvní strany
              </h2>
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

            <PropertySummary found={found} />
          </>
        }
        history={
          <ol className="flex flex-col gap-2 text-sm sm:gap-1.5">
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
                // Fixed date column, so every action starts at the same place whatever the date's length;
                // on a phone the date sits above the action.
                <li key={entry.id} className="grid gap-x-4 sm:grid-cols-[9.5rem_1fr]">
                  <span className="text-muted-foreground tabular-nums">{formatDateTime(entry.createdAt)}</span>
                  <span>
                    {auditActionLabels[entry.action] ?? entry.action}
                    {entry.user && side && ` pro ${partySideGenitive[side]}`}
                    {entry.action === "case.status_changed" &&
                      typeof to === "string" &&
                      to in caseStatusLabels &&
                      `: ${caseStatusLabels[to as CaseStatus]}`}
                    <span className="text-muted-foreground"> · {actor}</span>
                    {entry.action === "case.updated" && <ChangeList changes={entry.detail.changes} />}
                  </span>
                </li>
              );
            })}
          </ol>
        }
      />
    </IssuedLinksProvider>
  );
}

function isCaseChange(value: unknown): value is CaseChange {
  if (!value || typeof value !== "object") return false;
  const { label, from, to } = value as Record<string, unknown>;
  return typeof label === "string" && typeof from === "string" && typeof to === "string";
}

/** What a case edit changed, one field per line: „Kupní cena: 7 500 000 Kč → 7 800 000 Kč“. */
function ChangeList({ changes }: { changes: unknown }) {
  const items = Array.isArray(changes) ? changes.filter(isCaseChange) : [];
  if (items.length === 0) return null;
  return (
    <ul className="mt-0.5 flex flex-col text-muted-foreground">
      {items.map((c) => (
        <li key={c.label} className="break-words">
          {c.label}: {c.from} → <span className="text-foreground">{c.to}</span>
        </li>
      ))}
    </ul>
  );
}

/** One sentence with what to do next for the case's status, plus its primary action when there is one. */
function NextStep({
  found,
  parties,
  user,
  warningCount,
}: {
  found: CaseDetail;
  parties: Party[];
  user: SessionUser;
  warningCount: number;
}) {
  let title: string;
  let detail: string | null = null;
  let action: React.ReactNode = null;
  let showLinksHint = false;

  switch (found.status) {
    case "cancelled":
      title = "Případ je zrušený.";
      detail = "Údaje ani odkazy stran už nelze měnit.";
      break;
    case "reviewed": {
      const entry = found.auditLog.find((e) => e.action === "case.reviewed");
      title = "Případ je zkontrolovaný. Údaje jsou připravené pro kupní smlouvu.";
      if (entry)
        detail = `Zkontrolováno ${formatDateTime(entry.createdAt)}${entry.user ? ` · ${entry.user.name}` : ""}`;
      break;
    }
    case "filled":
      if (user.role === "lawyer") {
        title = "Další krok: zkontrolujte údaje obou stran a označte případ jako zkontrolovaný.";
        if (warningCount > 0) detail = `Nejdřív projděte upozornění níže (${warningCount}).`;
        action = <ReviewAction caseId={found.id} warningCount={warningCount} />;
      } else {
        title = "Obě strany odeslaly údaje.";
        detail = `Jako zkontrolovaný případ označí advokát, kterému patří (${found.lawyer.name}).`;
      }
      break;
    default: {
      // created / waiting_parties: first make sure every party has a link, then wait for submissions.
      const withoutLink = parties.filter((p) => ["none", "expired"].includes(linkState(p)));
      const pending = parties.filter((p) => !p.submittedAt);
      if (withoutLink.length === parties.length) {
        title = "Další krok: vygenerujte odkazy a pošlete je stranám.";
        action = <GenerateLinksButton caseId={found.id} label="Vygenerovat odkazy pro obě strany" />;
      } else if (withoutLink.length > 0) {
        const who = partySideGenitive[withoutLink[0].side];
        title = `Další krok: vygenerujte odkaz pro ${who} a pošlete ho straně.`;
        action = <GenerateLinksButton caseId={found.id} label={`Vygenerovat odkaz pro ${who}`} />;
      } else {
        title = `Čeká se na ${pending.map((p) => partySideGenitive[p.side]).join(" a ")}.`;
        showLinksHint = true;
      }
      // With no links at all the sentence says everything; otherwise show where each party is.
      if (withoutLink.length < parties.length) detail = parties.map(partyProgress).join(" · ");
    }
  }

  return (
    <Card className="flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 flex-col gap-1">
        <p className="font-medium">{title}</p>
        {detail && <p className="text-sm text-muted-foreground">{detail}</p>}
        {showLinksHint && <IssuedLinksHint />}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </Card>
  );
}

function partyProgress(party: Party): string {
  const label = partySideLabels[party.side];
  if (party.submittedAt) return `${label} odeslal údaje`;
  if (party.draft) return `${label} formulář vyplňuje`;
  const link = linkState(party);
  if (link === "expired") return `${label}: odkaz vypršel`;
  if (link === "none") return `${label}: bez odkazu`;
  return `${label} zatím nezačal vyplňovat`;
}

function Warnings({ warnings }: { warnings: CaseWarning[] }) {
  return (
    <section aria-labelledby="warnings" className="flex flex-col gap-2">
      <h2 id="warnings" className="text-base font-semibold">
        Ke kontrole ({warnings.length})
      </h2>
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
      <p className="text-sm text-muted-foreground">
        Upozornění jsou informativní a neblokují označení případu jako zkontrolovaného.
      </p>
    </section>
  );
}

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
  const link = linkState(party);
  const meta = party.submittedAt
    ? `Odesláno ${formatDateTime(party.submittedAt)}`
    : link === "active" && party.tokenExpiresAt
      ? `Odkaz platí do ${formatDateTime(party.tokenExpiresAt)}`
      : link === "expired" && party.tokenExpiresAt
        ? `Odkaz vypršel ${formatDateTime(party.tokenExpiresAt)}`
        : null;
  const action = <PartyLinkAction caseId={caseId} side={party.side} link={link} disabled={cancelled} />;

  return (
    <Card data-side={party.side} className="gap-4 p-4">
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-semibold">{partySideLabels[party.side]}</h3>
          <PartyStateBadge
            state={partyFillState({
              submittedAt: party.submittedAt,
              hasDraft: party.draft !== null,
            })}
          />
        </div>
        <p className="text-sm break-all text-muted-foreground">
          {party.email}
          {meta && ` · ${meta}`}
        </p>
      </div>

      {data ? (
        <>
          <PartyDetails side={party.side} data={data} terms={terms} spouseMissing={spouseMissing} />
          {!cancelled && <div className="border-t pt-4">{action}</div>}
        </>
      ) : (
        action
      )}
    </Card>
  );
}

function PropertySummary({ found }: { found: CaseDetail }) {
  const { property, terms } = found;
  return (
    <section aria-labelledby="property" className="flex flex-col gap-2">
      <h2 id="property" className="text-base font-semibold">
        Nemovitost a podmínky
      </h2>
      <Card className="gap-0 py-0">
        <dl className="grid grid-cols-[8rem_1fr] gap-x-4 gap-y-1.5 p-4 text-sm">
          <Item label="Adresa">
            <AddressValue address={property.address} />
          </Item>
          <Item label="Kupní cena">{formatMoney(terms.price.amount, terms.price.currency)}</Item>
          <Item label="Záloha">{terms.deposit ? formatMoney(terms.deposit.amount, terms.price.currency) : "—"}</Item>
          <Item label="Lhůta pro úhradu">{formatIsoDate(terms.paymentDeadline)}</Item>
        </dl>
        <details className="group border-t">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 px-4 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset [&::-webkit-details-marker]:hidden">
            Detail nemovitosti a podmínek
            <ChevronDown
              aria-hidden
              className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
            />
          </summary>
          <dl className="grid grid-cols-[8rem_1fr] gap-x-4 gap-y-1.5 px-4 pb-4 text-sm sm:grid-cols-[12rem_1fr]">
            <Item label="Typ nemovitosti">{propertyTypeLabels[found.propertyType]}</Item>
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
            <Item label="Způsob úhrady">{terms.paymentMethod}</Item>
            <Item label="Typ úschovy">{terms.escrowType}</Item>
          </dl>
        </details>
      </Card>
    </section>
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
              <AddressValue address={person.address} />
            </Item>
          </>
        ) : (
          <>
            <Item label="Společnost">{person.companyName}</Item>
            <Item label="IČO">{person.ico}</Item>
            <Item label="Sídlo">
              <AddressValue address={person.registeredOffice} />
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
                {spouse.sameAddressAsParty ? "stejné jako strana" : <AddressValue address={spouse.address} />}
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

/** Address with its RÚIAN state: verified (code and time on hover) or entered manually. */
function AddressValue({ address }: { address: Address }) {
  return (
    <>
      {address.text}{" "}
      {address.verified ? (
        <Badge
          variant="success"
          title={`Kód adresního místa ${address.ruianCode}${address.verifiedAt ? `, ověřeno ${formatDateTime(new Date(address.verifiedAt))}` : ""}`}
        >
          ověřeno v RÚIAN
        </Badge>
      ) : (
        <Badge variant="outline">neověřeno</Badge>
      )}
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

function Item({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </>
  );
}
