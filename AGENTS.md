# AGENTS.md

Instrukce pro AI agenty pracující na tomto projektu. Platí pro všechny nástroje (Claude Code, Codex, Cursor…).

## Projekt
Case study pro Escro: jednoduchá webová aplikace pro sběr údajů smluvních stran (kupující/prodávající) do kupní smlouvy v realitní transakci, s administračním prostředím pro advokáta a Escro admina a napojením na RÚIAN kvůli ověření adres.

Před implementací si vždy přečti:
- `docs/01-assignment.md` — zadání a předpoklady
- `docs/02-technical-specification.md` — co aplikace umí, pole formulářů, toky
- `docs/03-architecture.md` — datový model, role, integrace
- `docs/04-decisions.md` — proč jsou věci tak, jak jsou

Když je specifikace v rozporu s tímto souborem, platí specifikace a rozpor nahlas.

## Stack
- Next.js (App Router), TypeScript, Tailwind CSS
- Postgres přes Drizzle ORM
- Validace přes Zod (sdílená schémata klient/server)
- Deploy na Vercel

## Konvence
- Kód, názvy tabulek/sloupců/proměnných a commit messages anglicky.
- Uživatelské rozhraní a dokumentace česky. Doménové pojmy nepřekládat (advokátní úschova, návrh na vklad, rodné číslo).
- Jednoduchý, čitelný kód bez zbytečných abstrakcí.
- Žádné nové závislosti bez důvodu; když ji přidáš, napiš proč do `docs/04-decisions.md`.
- Typy všude, žádný `any` bez komentáře proč.

## Bezpečnost a data
- Tokeny stran ukládat jen jako hash, s expirací.
- Rodné číslo je citlivý údaj: v adminu maskovat, nikdy nelogovat.
- Role: `lawyer` vidí a upravuje jen svoje případy; `escro_admin` vidí všechny, obsah nemění. Oprávnění vynucovat na serveru, ne jen v UI.
- Každá změna údajů a stavu případu se zapisuje do audit logu.
- Adresa z RÚIAN se ukládá jako kód adresního místa + snapshot textu + čas ověření. Když RÚIAN adresu nenajde, formulář povolí ruční zadání s příznakem neověřeno.

## Práce na úkolech
- Implementuj po malých krocích podle specifikace a specifikací v `docs/specs/`; po každém kroku řekni, jak ho ověřit.
- Neměň rozsah ani pole formulářů bez záznamu rozhodnutí v `docs/04-decisions.md`.
- Chybové stavy jsou součást zadání: neplatný/expirovaný token, duplicitní odeslání, RÚIAN bez výsledku, přístup k cizímu případu.
- Po změně spusť `npm run build` a relevantní testy; výsledek nahlas, i když selžou.

## Příkazy
- `npm run dev` — lokální vývoj
- `npm run build` — produkční build
- `npm run db:push` — aplikace schématu do databáze
- `npm run db:seed` — demo uživatelé a data

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
