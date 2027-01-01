# Spec — Chybové stavy a finální doladění

## Cíl
Poslední spec před odesláním: aplikace se chová slušně i tehdy, když něco selže, a působí jako jeden celek. Žádné nové funkce — jen chybové stavy, prázdné stavy a konzistence. Když čas tlačí, stačí část „Musí být“; část „Když zbude čas“ lze vědomě vynechat a nic se tím nerozbije.

## Musí být

### Chybové stránky a stavy odkazů
- Neplatný, zrušený a expirovaný odkaz strany mají **rozlišitelné** klidné stránky v češtině, každá s dalším krokem („obraťte se na advokáta, který vám odkaz poslal“). Žádné technické detaily, žádný stack trace.
- Už odeslaný formulář: potvrzení s datem a časem odeslání, nelze odeslat podruhé ani data měnit.
- Neexistující stránka (404) a chyba serveru (500) mají vlastní českou stránku ve stylu aplikace, ne výchozí Next.js obrazovku.
- Vypršelá session v adminu přesměruje na přihlášení se zprávou, ne na chybovou stránku.

### Selhání sítě a dvojí odeslání
- Když selže průběžné ukládání formuláře strany, indikátor to řekne („Uložení se nezdařilo — zkontrolujte připojení“) a ukládání se samo zopakuje; data v prohlížeči se neztratí.
- Odeslání formuláře i založení případu: tlačítko se po kliknutí deaktivuje se stavem („Odesílám…“, „Zakládám…“) a dvojklik nevytvoří duplicitu.
- Když odeslání selže na serveru, uživatel zůstane na souhrnu s vyplněnými daty a srozumitelnou hláškou, ne na prázdné stránce.

### Prázdné a načítací stavy
- Prázdný seznam případů (i po filtru) říká, co se stane dál, a nabízí založení případu / odkaz na „Jak to funguje“.
- Seznam, detail i formulář mají načítací stav (skeleton nebo spinner), žádná bílá obrazovka ani poskakování layoutu.
- Tlačítko „Vygenerovat odkaz“ u strany, která už odeslala, je deaktivované, nebo u něj stojí, co se stane s odeslanými daty.

## Když zbude čas (z UX revize 31. 12. 2026)
- Indikátor postupu ve formuláři strany ukazuje i názvy kroků, ne jen „Krok X z Y“.
- Souhrn před odesláním u sekce nemovitosti a podmínek ukazuje samotné údaje, ne jen „Souhlasí“; IBAN se zobrazuje po čtveřicích.
- Tlačítka Ano/Ne u právních vad mají výšku aspoň 44 px; jméno a příjmení se na mobilu skládají pod sebe.
- Kontakt na advokáta je vidět po celou dobu vyplňování, ne jen v prvním kroku.
- Částky formátované s mezerami všude, včetně zadávání při zakládání případu.

## Mimo rozsah
- Nová pole formuláře (např. banka a výše úvěru u hypotéky) — rozhodnutí patří do `docs/04-decisions.md`, ne do finálního doladění.
- Export, e-mailové pozvánky, zapomenuté heslo, správa uživatelů.
- Redesign — jen sjednocení podle design tokenů.

## Hotovo, když
- [x] Všechny chybové stránky (neplatný/zrušený/expirovaný/odeslaný odkaz, 404, 500) jsou česky, ve stylu aplikace a s dalším krokem.
- [x] Simulované selhání ukládání i odeslání neztratí data a uživatel ví, co se stalo.
- [x] Dvojklik na odeslání/založení nevytvoří duplicitu.
- [x] Prázdné a načítací stavy existují v seznamu, detailu i formuláři.
- [x] Celá aplikace projde E2E scénáře 1–32 na nasazené Vercel URL a výsledky jsou zapsané v `docs/05-testing.md`.
- [ ] README má nahoře demo URL a demo účty; v zadání nejsou žádné hranaté závorky. — README hotové; v zadání zbývá jen „Poznámka k vibecodingu“, kterou doplní autor vlastními slovy.
