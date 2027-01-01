// When the lawyer may edit a case's property and terms, and what an edit changed (for the audit log).
import type { CaseStatus, Party, PartySide, Property, Terms } from "@/db/schema";
import { formatIsoDate, formatMoney, ownershipLabels } from "./labels";
import { submittedData } from "./review";

export type EditState = {
  editable: boolean;
  /** Parties that already submitted, i.e. confirmed the original data; saving then needs a confirmation. */
  submitted: PartySide[];
};

/**
 * Editable while no party has submitted yet, or when a party reported a discrepancy in the lawyer's data
 * (the edit is then the fix). Never for a cancelled case. Who may edit (only the owning lawyer) is checked
 * separately, by the caller.
 */
export function editState(status: CaseStatus, parties: Pick<Party, "side" | "submittedAt" | "data">[]): EditState {
  const submitted = parties.filter((p) => p.submittedAt).map((p) => p.side);
  const discrepancy = parties.some((p) => submittedData(p)?.confirmation.status === "discrepancy");
  return { editable: status !== "cancelled" && (submitted.length === 0 || discrepancy), submitted };
}

/** One changed field with both values already formatted for the history, e.g. 7 500 000 Kč → 7 800 000 Kč. */
export type CaseChange = { label: string; from: string; to: string };

export function describeCaseChanges(
  before: { property: Property; terms: Terms },
  after: { property: Property; terms: Terms },
): CaseChange[] {
  const money = (terms: Terms, amount: number | undefined) =>
    amount === undefined ? "—" : formatMoney(amount, terms.price.currency);
  const address = (p: Property) => `${p.address.text}${p.address.verified ? " (ověřeno v RÚIAN)" : " (neověřeno)"}`;
  const value = (text: string | undefined) => (text ? text : "—");

  const fields: [string, (side: { property: Property; terms: Terms }) => string][] = [
    ["Adresa", ({ property }) => address(property)],
    ["Číslo jednotky", ({ property }) => value(property.unitNumber)],
    ["Podíl na spol. částech", ({ property }) => value(property.commonPartsShare)],
    ["Číslo popisné", ({ property }) => value(property.houseNumber)],
    ["Související pozemky", ({ property }) => value(property.relatedParcels?.join(", "))],
    ["Parcelní číslo", ({ property }) => value(property.parcelNumber)],
    ["List vlastnictví", ({ property }) => value(property.ownershipSheetNumber)],
    ["Katastrální území", ({ property }) => value(property.cadastralArea)],
    ["Obec", ({ property }) => value(property.municipality)],
    ["Vlastnictví", ({ property }) => (property.ownership ? ownershipLabels[property.ownership] : "—")],
    ["Kupní cena", ({ terms }) => money(terms, terms.price.amount)],
    ["Záloha", ({ terms }) => money(terms, terms.deposit?.amount)],
    ["Lhůta pro úhradu", ({ terms }) => formatIsoDate(terms.paymentDeadline)],
    ["Způsob úhrady", ({ terms }) => terms.paymentMethod],
    ["Typ úschovy", ({ terms }) => terms.escrowType],
  ];

  return fields
    .map(([label, read]) => ({ label, from: read(before), to: read(after) }))
    .filter((change) => change.from !== change.to);
}
