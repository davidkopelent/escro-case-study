// RÚIAN address lookup through the public ČÚZK GeocodeSOE suggest service (no key needed).
// Server only: the browser calls our proxy (/api/ruian/suggest), never ČÚZK directly.
import type { Address } from "@/db/schema";

const SUGGEST_URL = "https://ags.cuzk.gov.cz/arcgis/rest/services/RUIAN/MapServer/exts/GeocodeSOE/tables/1/suggest";
const TIMEOUT_MS = 3000;
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const CACHE_MAX_ENTRIES = 500;
const MAX_SUGGESTIONS = 8;

/** One address suggestion: label is the address text, code the RÚIAN kód adresního místa. */
export type AddressSuggestion = { label: string; code: string };

export class RuianUnavailableError extends Error {}

// Small in-memory cache per server instance; the proxy response is also cached by the CDN.
const cache = new Map<string, { at: number; value: AddressSuggestion[] }>();

const normalize = (text: string) => text.trim().replace(/\s+/g, " ");

type SuggestResponse = { suggestions?: { text?: unknown; magicKey?: unknown; type?: unknown }[] };

export async function suggestAddresses(text: string): Promise<AddressSuggestion[]> {
  const query = normalize(text);
  const cached = cache.get(query.toLowerCase());
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) return cached.value;

  const url = `${SUGGEST_URL}?${new URLSearchParams({ text: query, maxSuggestions: String(MAX_SUGGESTIONS), f: "json" })}`;
  let body: SuggestResponse;
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS), cache: "no-store" });
    if (!response.ok) throw new RuianUnavailableError(`ČÚZK responded ${response.status}`);
    body = (await response.json()) as SuggestResponse;
  } catch (error) {
    throw error instanceof RuianUnavailableError ? error : new RuianUnavailableError(String(error));
  }

  const value = (body.suggestions ?? [])
    .filter((s) => s.type === "AdresniMisto" && typeof s.text === "string" && /^\d+$/.test(String(s.magicKey)))
    .map((s) => ({ label: String(s.text), code: String(s.magicKey) }))
    .slice(0, MAX_SUGGESTIONS);

  if (cache.size >= CACHE_MAX_ENTRIES) cache.delete(cache.keys().next().value!);
  cache.set(query.toLowerCase(), { at: Date.now(), value });
  return value;
}

/**
 * Re-checks an address the browser claims was picked from RÚIAN: the code must come back for its own text.
 * A forged or edited code, or an unavailable service, leaves the address unverified (never blocks saving).
 */
export async function verifyAddress(address: Address): Promise<Address> {
  if (!address.ruianCode) return { ...address, ruianCode: null, verified: false, verifiedAt: null };
  try {
    const suggestions = await suggestAddresses(address.text);
    const match = suggestions.some((s) => s.code === address.ruianCode && s.label === address.text);
    if (!match) return { ...address, ruianCode: null, verified: false, verifiedAt: null };
    const at = address.verifiedAt && !Number.isNaN(Date.parse(address.verifiedAt)) ? address.verifiedAt : null;
    return { ...address, verified: true, verifiedAt: at ?? new Date().toISOString() };
  } catch {
    // ČÚZK down while saving: keep the code for the lawyer, but do not claim verification.
    return { ...address, verified: false, verifiedAt: null };
  }
}
