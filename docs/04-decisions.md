# 04 — Rozhodnutí

Záznam rozhodnutí z 30. 12. 2026. Formát: rozhodnutí, proč, zvažovaná alternativa.

## Dva admin přístupy jako role v jednom adminu
**Rozhodnutí:** Advokát a Escro admin jsou role (`lawyer`, `escro_admin`) v jedné administraci. Advokát vidí a upravuje jen svoje případy, Escro admin vidí všechny a obsah nemění.
**Proč:** Z callu jsem pochopil dva přístupy; role pokrývají obě možnosti a oprávnění se vynucují na serveru.
**Alternativa:** Jen jeden admin (advokát) — kdyby zadání bylo takhle, je to jen konfigurace.

## Typ a označení nemovitosti určuje advokát
**Rozhodnutí:** Advokát při založení případu určí typ nemovitosti (byt/dům), předvyplní její označení a podmínky a vygeneruje linky. Strany předvyplněné údaje potvrzují, případně označí nesrovnalost.
**Proč:** Advokát údaje zná z katastru a listu vlastnictví, strany parcelní číslo ani podíl na společných částech často neznají. Míň chyb, kratší formulář, advokát má kontrolu nad tím, co jde do smlouvy.
**Alternativa:** Nemovitost vyplňuje prodávající — zamítnuto, vyšší chybovost v údajích pro katastr.

## Kupní cena má měnu (CZK / EUR), kurz řeší smlouva
**Rozhodnutí:** Kupní cena se eviduje jako částka a měna, na výběr CZK (výchozí) a EUR. Záloha je ve stejné měně. Přepočet kurzem aplikace nepočítá ani nesbírá.
**Proč:** Cena musí být určitá, v jiné měně než CZK s uvedením kurzu; částka a měna se hlásí i do Elektronické knihy úschov. Měna jako pole od začátku je levnější než její doplňování do datového modelu později. Samotné ujednání o kurzu je právní formulace do smlouvy, ne údaj z formuláře.
**Alternativa:** Jen CZK — zamítnuto, zahraniční kupující nejsou výjimka. Všechny měny — mimo rozsah, CZK a EUR pokryjí reálné případy.

## Strany bez účtů, přístup přes link s tokenem
**Rozhodnutí:** Každá strana dostane unikátní link s náhodným tokenem (v DB jen hash, expirace 14 dní, revokace advokátem). Po odeslání formuláře link slouží jen k zobrazení potvrzení.
**Proč:** Jednorázový úkol, účty s heslem by byly tření navíc a větší plocha pro útok.
**Alternativa:** Účty s ověřením identity (BankID) — v produkci možné, pro MVP zbytečné.

## RÚIAN jen na ověření adres, snapshot místo živého odkazu
**Rozhodnutí:** Adresy se ověřují přes veřejnou službu ČÚZK GeocodeSOE suggest; ukládá se kód adresního místa, snapshot adresy a čas ověření. Když adresa v RÚIAN není, povolí se ruční zadání s příznakem neověřeno.
**Proč:** RÚIAN neprokazuje vlastnictví (to je katastr) a veřejná data mají informativní charakter. Smlouva se nesmí změnit tím, že se registr později změní.
**Alternativa:** Vlastní kopie registru nebo placená API třetích stran — pro MVP zbytečné, veřejná služba stačí.

## Rodné číslo se ve formuláři nesbírá
**Rozhodnutí:** Formulář sbírá datum narození, ne rodné číslo. Do Elektronické knihy úschov je rodné číslo potřeba, ale jeho sběr necháváme na AML identifikaci advokátem z dokladu.
**Proč:** Citlivý údaj, sbírat co nejpozději a jen tam, kde je to nutné. Ve formuláři přes link by byl zbytečným rizikem.
**Alternativa:** Sbírat rovnou ve formuláři a maskovat v adminu — otevřená otázka pro Escro.

## Společné jmění manželů řeší formulář, režim jmění posuzuje advokát
**Rozhodnutí:** Formulář obou stran zjišťuje, zda nemovitost spadá do SJM, a pokud ano, sbírá identifikační údaje obou manželů. Zúžené SJM a předmanželské smlouvy aplikace neřeší.
**Proč:** U kupujícího do SJM se ve smlouvě a katastru uvádějí oba manželé; nemovitost v SJM můžou prodat jen oba společně. Posouzení režimu je právní otázka pro advokáta.
**Alternativa:** SJM neřešit — zamítnuto, častý případ.

## Typy nemovitosti: byt a rodinný dům
**Rozhodnutí:** MVP podporuje byt (jednotku) a rodinný dům s podmíněnými poli podle typu. Pozemek a nebytové prostory jsou mimo rozsah.
**Proč:** Dva nejčastější případy, stejný mechanismus podmíněných polí zvládne další typy později.
**Alternativa:** Všechny typy hned — zamítnuto, rozsah.

## Údaje stran v JSONB
**Rozhodnutí:** Vyplněné údaje strany se ukládají jako JSONB, strukturované jsou jen klíčové sloupce (strana, stav, odeslání).
**Proč:** Pole se liší podle typu osoby, role a SJM; pevné schéma by bylo plné prázdných sloupců. Validaci drží Zod schéma.
**Alternativa:** Plně normalizované tabulky — pro MVP pomalejší vývoj bez přínosu.

## Jednoduchý admin login místo auth knihovny
**Rozhodnutí:** Přihlášení e-mailem a heslem se session cookie, seed demo účtů. Žádné NextAuth.
**Proč:** Kód má být čitelný pro code review; v produkci by login nahradilo SSO a dvoufaktorové ověření.
**Alternativa:** NextAuth / Clerk — víc magie, míň přehlednosti pro hodnocení.

## Linky v MVP kopíruje advokát, e-maily jsou další krok
**Rozhodnutí:** Aplikace linky vygeneruje a zobrazí ke zkopírování; odesílání e-mailem z aplikace je mimo rozsah MVP.
**Proč:** E-mailová deliverability a šablony jsou vlastní téma; tok aplikace na nich nestojí.
**Alternativa:** Transakční e-maily hned — další krok po ověření toku.

## Dokumentace česky, kód anglicky
**Rozhodnutí:** Zadání, specifikace a UI česky; názvy souborů, kód, tabulky a commit messages anglicky.
**Proč:** Produkt i zadání jsou české, doménové pojmy nemají přesné anglické ekvivalenty. Identifikátory v kódu anglicky, jak je zvykem.
**Alternativa:** Vše anglicky — zamítnuto, ztráta přesnosti v doménových pojmech.

## Závislosti pro scaffold a databázi
**Rozhodnutí:** Kromě stacku z `AGENTS.md` (Next.js, Tailwind, Drizzle, Zod) přidávám:
- `postgres` (postgres.js) — driver pro Drizzle; funguje stejně s lokálním Postgresem v Dockeru i s Neonem, bez zvláštního kódu pro každé prostředí.
- `bcryptjs` — hashování hesel admin účtů (architektura počítá s bcrypt); čistý JS, bez nativní kompilace na Vercelu.
- `drizzle-kit` (dev) — `db:push` a Drizzle Studio.
- `tsx` (dev) — spuštění TypeScript seed skriptu bez build kroku.
- shadcn/ui a co přidal jeho `init`: `@base-ui/react`, `class-variance-authority`, `cn`, `lucide-react`, `tw-animate-css`, `shadcn` (CSS preset). Komponenty se kopírují do `src/components/ui`, takže jsou čitelné a upravitelné.

**Proč:** Každá řeší konkrétní potřebu specu 01–02 a nic z toho se nedá rozumně napsat ručně.
**Alternativa:** `@neondatabase/serverless` driver — vázal by lokální vývoj na Neon; `bcrypt` (nativní) — zbytečné riziko při buildu.

## Schéma přes `db:push`, bez migračních souborů
**Rozhodnutí:** Schéma se do databáze aplikuje přes `drizzle-kit push` přímo z `src/db/schema.ts`, lokálně i na produkci.
**Proč:** Jedna produkční databáze s demo daty, žádná produkční data k zachování; push je pro case study nejjednodušší a čitelný.
**Alternativa:** `drizzle-kit generate` + `migrate` s verzovanými SQL migracemi — správná volba, jakmile budou v produkci skutečná data.

## Seed je opakovatelný
**Rozhodnutí:** `npm run db:seed` upsertuje demo uživatele podle e-mailu a demo případ (pevné ID) smaže a založí znovu. Ostatní případy nemění.
**Proč:** Seed jde bezpečně pustit znovu proti produkci, třeba po úpravě demo dat, bez ručního mazání.
**Alternativa:** Seed jen do prázdné databáze — křehké, druhé spuštění by selhalo na duplicitách.

