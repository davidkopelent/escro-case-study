import type { CaseStatus, Currency, PartySide, PropertyType } from "@/db/schema";

export const caseStatusLabels: Record<CaseStatus, string> = {
  created: "Založeno",
  waiting_parties: "Čeká na strany",
  filled: "Vyplněno oběma stranami",
  reviewed: "Zkontrolováno",
  cancelled: "Zrušeno",
};

export const propertyTypeLabels: Record<PropertyType, string> = {
  flat: "Byt",
  house: "Rodinný dům",
};

export const partySideLabels: Record<PartySide, string> = {
  seller: "Prodávající",
  buyer: "Kupující",
};

export const roleLabels = {
  lawyer: "Advokát",
  escro_admin: "Escro admin",
} as const;

export const auditActionLabels: Record<string, string> = {
  "case.created": "Případ založen",
  "party.link_generated": "Vygenerován odkaz",
  "party.link_revoked": "Odkaz zrušen",
};

export function formatMoney(amount: number, currency: Currency): string {
  return new Intl.NumberFormat("cs-CZ", { style: "currency", currency, maximumFractionDigits: 2 }).format(
    amount,
  );
}

export function formatDate(date: Date): string {
  return new Intl.DateTimeFormat("cs-CZ", { dateStyle: "medium", timeZone: "Europe/Prague" }).format(date);
}

export function formatDateTime(date: Date): string {
  return new Intl.DateTimeFormat("cs-CZ", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Europe/Prague",
  }).format(date);
}

/** Seller first, then buyer. */
export function bySide(a: { side: PartySide }, b: { side: PartySide }): number {
  const order: Record<PartySide, number> = { seller: 0, buyer: 1 };
  return order[a.side] - order[b.side];
}
