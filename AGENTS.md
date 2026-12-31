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

## UI/UX pravidla

Produkt je právní nástroj. Cíl vzhledu je důvěryhodnost a přehlednost, ne originalita. Když váháš mezi efektním a jednoduchým, zvol jednoduché.

### Design systém
- Stavěj obrazovky ze shadcn/ui komponent (`components/ui`). Než napíšeš vlastní markup, ověř, že komponenta neexistuje.
- Barvy jen přes sémantické tokeny (`bg-background`, `text-muted-foreground`, `bg-primary`). Nikdy hex hodnoty ani paletové třídy typu `bg-blue-500` v komponentách obrazovek.
- Jedna akcentní barva, neutrální pozadí. Žádné gradienty, dekorativní tvary ani stock ilustrace.
- Typografie: jeden font (Inter nebo Geist), max 3 velikosti textu na obrazovku, nadpisy krátké a věcné.
- Mezery na 4px škále (4/8/16/24/32). Karty s jemným ohraničením, stíny jen výjimečně.
- Stav případu vždy jako `Badge` s variantou podle stavu, nikdy jako barevný text.

### Akce a hierarchie
- Jedna primární (plná) akce na obrazovku. Ostatní akce `outline` nebo `ghost`.
- Destruktivní akce (revokace linku, zrušení případu) vyžadují potvrzení dialogem a jsou vizuálně odlišené.
- Každá obrazovka má jeden jasný účel a nadpis, který ho pojmenuje.

### Formulář strany (laici, vyplňují jednou)
- Mobil-first: velké dotykové cíle (min. 44 px), jeden sloupec, žádné horizontální scrollování.
- Kroky s indikátorem postupu („Krok 1 ze 3“), jeden úkol na krok.
- U polí, kde nemusí být jasné proč, krátká nápověda („Proč to potřebujeme“).
- Validace po opuštění pole, chybové hlášky konkrétní a česky („IČO musí mít 8 číslic“, ne „Neplatná hodnota“).
- Průběžné ukládání s viditelným stavem „Uloženo“.
- Souhrn před odesláním, po odeslání jasné potvrzení s informací, co se stane dál.

### Admin (pracovní nástroj advokáta)
- Hustší layout než formulář strany: tabulky, kompaktní řádky, filtry podle stavu.
- Detail případu: obě strany vedle sebe (na mobilu pod sebou), nesrovnalosti a chybějící údaje zvýrazněné.
- Časté akce (kopírovat link, označit zkontrolováno) na jedno kliknutí, bez mezikroků.
- Prázdné stavy vždy s pokynem, co dál („Zatím žádné případy — založte první“).

### Texty a formáty
- Celé UI česky, bez chyb, vykání. Žádné anglické zbytky ani placeholder texty.
- Čísla, měna a data v českém formátu (1 250 000 Kč, 31. 12. 2026). Částky vždy s měnou.
- Tlačítka pojmenovaná slovesem a výsledkem („Odeslat údaje“, ne „OK“).

### Přístupnost a stavy
- Kontrast textu min. WCAG AA, focus stavy viditelné, formulář ovladatelný klávesnicí.
- Každá asynchronní akce má loading stav a ošetřenou chybu s možností opakování.
- Nikdy nenechávej uživatele hádat, jestli se akce povedla — vždy zpětná vazba.

### Kontrola
- Po dokončení obrazovky ji ověř na mobilní i desktopové šířce.
- Když obrazovka vypadá jako generická AI šablona (gradient, tři ikonky v řadě, dekorativní nadpisy), zjednoduš ji.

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
