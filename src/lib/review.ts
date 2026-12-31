// Checks shown to the lawyer in the case detail. They are informative only and never block marking the case
// as reviewed: the lawyer decides.
import type { Party, PartySide, Property, Terms } from "@/db/schema";
import { formatIsoDate, partySideLabels } from "./labels";
import type { PartyData } from "./validation/party";

export type CaseWarning = {
  id: string;
  side: PartySide | null;
  title: string;
  detail?: string;
  /** "warning" needs the lawyer's attention, "info" is a reminder (e.g. addresses not verified in RÚIAN). */
  tone: "warning" | "info";
};

type PartyRow = Pick<Party, "side" | "submittedAt" | "data">;

/** Submitted data of a party, or null while the party has not submitted. */
export function submittedData(party: PartyRow | undefined): PartyData | null {
  if (!party?.submittedAt || !party.data || typeof party.data !== "object" || !("person" in party.data)) return null;
  return party.data as PartyData;
}

export const defectLabels = {
  mortgage: "zástavní právo",
  easement: "věcné břemeno",
  execution: "exekuce",
  lease: "nájem",
} as const;

/** Buyer's escrow deposit date later than the agreed payment deadline. */
export function depositAfterDeadline(data: PartyData | null, terms: Terms): boolean {
  return !!data?.buyer && data.buyer.depositDate > terms.paymentDeadline;
}

/** Labels of the party's addresses that were entered manually, not verified in RÚIAN. */
export function unverifiedAddresses(data: PartyData): string[] {
  const labels: string[] = [];
  if (data.person.type === "natural" && !data.person.address.verified) labels.push("trvalé bydliště");
  if (data.person.type === "legal" && !data.person.registeredOffice.verified) labels.push("sídlo");
  if (data.spouse && !data.spouse.sameAddressAsParty && !data.spouse.address.verified) {
    labels.push("bydliště manžela/manželky");
  }
  return labels;
}

export function caseWarnings(property: Property, terms: Terms, parties: PartyRow[]): CaseWarning[] {
  const warnings: CaseWarning[] = [];
  const seller = submittedData(parties.find((p) => p.side === "seller"));
  const buyer = submittedData(parties.find((p) => p.side === "buyer"));

  for (const [side, data] of [
    ["seller", seller],
    ["buyer", buyer],
  ] as const) {
    if (data?.confirmation.status === "discrepancy") {
      warnings.push({
        id: `${side}-discrepancy`,
        side,
        title: `${partySideLabels[side]}: nahlášená nesrovnalost v údajích případu`,
        detail: data.confirmation.note,
        tone: "warning",
      });
    }
  }

  if (property.ownership === "community_property" && seller && !seller.spouse) {
    warnings.push({
      id: "seller-spouse-missing",
      side: "seller",
      title: "Prodávající: chybí manžel/manželka, ale nemovitost je v SJM",
      detail: "Podle listu vlastnictví je nemovitost ve společném jmění manželů; prodat ji musí oba manželé.",
      tone: "warning",
    });
  }

  if (buyer?.buyer && depositAfterDeadline(buyer, terms)) {
    warnings.push({
      id: "buyer-deposit-late",
      side: "buyer",
      title: "Kupující: složení do úschovy po lhůtě",
      detail: `Uvedené datum ${formatIsoDate(buyer.buyer.depositDate)} je po lhůtě pro úhradu ${formatIsoDate(terms.paymentDeadline)}.`,
      tone: "warning",
    });
  }

  if (seller?.seller) {
    const defects = (Object.keys(defectLabels) as (keyof typeof defectLabels)[]).filter(
      (key) => seller.seller!.defects[key],
    );
    if (defects.length > 0) {
      warnings.push({
        id: "seller-defects",
        side: "seller",
        title: `Prodávající: právní vady — ${defects.map((key) => defectLabels[key]).join(", ")}`,
        detail: seller.seller.defects.note ?? undefined,
        tone: "warning",
      });
    }
    if (!seller.seller.penb) {
      warnings.push({
        id: "seller-penb",
        side: "seller",
        title: "Prodávající: chybí průkaz energetické náročnosti (PENB)",
        tone: "warning",
      });
    }
  }

  if (!property.address.verified) {
    warnings.push({
      id: "property-unverified",
      side: null,
      title: "Nemovitost: neověřená adresa",
      detail: "Adresa nemovitosti je zadaná ručně, bez ověření v RÚIAN. Zkontrolujte ji podle listu vlastnictví.",
      tone: "info",
    });
  }

  for (const [side, data] of [
    ["seller", seller],
    ["buyer", buyer],
  ] as const) {
    const addresses = data ? unverifiedAddresses(data) : [];
    if (addresses.length > 0) {
      warnings.push({
        id: `${side}-unverified`,
        side,
        title: `${partySideLabels[side]}: neověřená adresa (${addresses.join(", ")})`,
        detail: "Adresa je zadaná ručně, bez ověření v RÚIAN. Zkontrolujte ji podle dokladu.",
        tone: "info",
      });
    }
  }

  return warnings;
}
