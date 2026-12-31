import type { NextRequest } from "next/server";
import { RuianUnavailableError, suggestAddresses } from "@/lib/ruian";

// Public proxy for the address autocomplete (the party form has no login). Returns { suggestions: [{ label, code }] }.
export async function GET(request: NextRequest) {
  const text = request.nextUrl.searchParams.get("text")?.trim() ?? "";
  if (text.length < 3 || text.length > 120) {
    return Response.json({ error: "Zadejte 3 až 120 znaků." }, { status: 400 });
  }

  try {
    const suggestions = await suggestAddresses(text);
    return Response.json(
      { suggestions },
      // Addresses change rarely; let the CDN serve repeated queries for a day.
      { headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=3600" } },
    );
  } catch (error) {
    if (!(error instanceof RuianUnavailableError)) throw error;
    return Response.json(
      { error: "Služba RÚIAN teď neodpovídá." },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}
