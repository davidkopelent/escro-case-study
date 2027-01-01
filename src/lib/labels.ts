import type { CaseStatus, Currency, Ownership, PartySide, PropertyType } from "@/db/schema";

export const caseStatusLabels: Record<CaseStatus, string> = {
  created: "Založeno",
  waiting_parties: "Čeká na strany",
  filled: "Vyplněno oběma stranami",
  reviewed: "Zkontrolováno",
  cancelled: "Zrušeno",
};

/** Badge variant per status, so every status is visually distinct (AGENTS.md: status always as Badge). */
export const caseStatusBadge: Record<CaseStatus, "neutral" | "warning" | "success" | "default" | "muted"> = {
  created: "neutral",
  waiting_parties: "warning",
  filled: "success",
  reviewed: "default",
  cancelled: "muted",
};

export const propertyTypeLabels: Record<PropertyType, string> = {
  flat: "Byt",
  house: "Rodinný dům",
};

export const partySideLabels: Record<PartySide, string> = {
  seller: "Prodávající",
  buyer: "Kupující",
};

/** Genitive, for "Odkaz pro prodávajícího". */
export const partySideGenitive: Record<PartySide, string> = {
  seller: "prodávajícího",
  buyer: "kupujícího",
};

export const ownershipLabels: Record<Ownership, string> = {
  sole: "Výlučné vlastnictví",
  community_property: "Společné jmění manželů (SJM)",
  co_ownership: "Podílové spoluvlastnictví",
};

export const currencySymbols: Record<Currency, string> = { CZK: "Kč", EUR: "€" };

export const roleLabels = {
  lawyer: "Advokát",
  escro_admin: "Escro admin",
} as const;

export const auditActionLabels: Record<string, string> = {
  "case.created": "Případ založen",
  "party.link_generated": "Vygenerován odkaz",
  "party.link_revoked": "Odkaz zrušen",
  "party.form_started": "Zahájeno vyplňování formuláře",
  "party.submitted": "Odeslány údaje",
  "case.status_changed": "Změna stavu případu",
  "case.reviewed": "Označeno jako zkontrolováno",
  "party.reopened": "Formulář otevřen k opravě",
  "case.updated": "Upraveny údaje případu",
};

export function formatMoney(amount: number, currency: Currency): string {
  // Whole amounts without decimals (8 250 000 Kč), otherwise two (8 250 000,50 Kč).
  const fractionDigits = Number.isInteger(amount) ? 0 : 2;
  return new Intl.NumberFormat("cs-CZ", {
    style: "currency",
    currency,
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(amount);
}

/** Formats an ISO date (YYYY-MM-DD) as 31. 12. 2026; older free-text values are shown as they are. */
export function formatIsoDate(value: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const [y, m, d] = value.split("-").map(Number);
  return keepTogether(`${d}. ${m}. ${y}`);
}

/** Non-breaking spaces, so a date like 31. 12. 2026 never wraps across two lines (narrow phone columns). */
const keepTogether = (text: string) => text.replace(/\s/g, "\u00a0");

export function formatDate(date: Date): string {
  return keepTogether(
    new Intl.DateTimeFormat("cs-CZ", { dateStyle: "medium", timeZone: "Europe/Prague" }).format(date),
  );
}

/** 31. 12. 2026 19:02: the date stays on one line, the time may move to the next one. */
export function formatDateTime(date: Date): string {
  const time = new Intl.DateTimeFormat("cs-CZ", { timeStyle: "short", timeZone: "Europe/Prague" }).format(date);
  return `${formatDate(date)} ${time}`;
}

/** Seller first, then buyer. */
export function bySide(a: { side: PartySide }, b: { side: PartySide }): number {
  const order: Record<PartySide, number> = { seller: 0, buyer: 1 };
  return order[a.side] - order[b.side];
}

/** IBAN in groups of four for reading (CZ65 0800 …); Czech account numbers as entered. */
export function formatAccount(account: string): string {
  const compact = account.replace(/\s+/g, "").toUpperCase();
  return /^[A-Z]{2}\d{2}/.test(compact) ? compact.replace(/(.{4})/g, "$1 ").trim() : account.trim();
}

/** Lowercase without diacritics, so „vinohradska“ finds „Vinohradská“ in the case list search. */
export function normalizeSearch(text: string) {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}
