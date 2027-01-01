# 01 — Zadání

Autor: David Kopelent
Datum: 30.12.2026
Demo: https://escro-case-study.vercel.app (administrace na `/admin`)
Demo přístupy: advokát `advokat@example.com` / `escro-demo`, Escro admin `admin@example.com` / `escro-demo` (druhý advokát `advokat2@example.com` / `escro-demo`)

## 1. Kontext

Escro je aplikace pro advokáty ke správě advokátní úschovy v realitních transakcích. Tahle case study řeší jednu část procesu: sběr údajů do kupní smlouvy. Uživatelé jsou advokáti, kupující a prodávající.

## 2. Problém

Údaje do smlouvy se dnes typicky sbírají e-mailem/telefonicky a přepisují se do smlouvy. Chyby v údajích pak zdržují celý proces. Cílem je, aby strany údaje vyplnily samy, jednou a ve správné podobě, a advokát je jen zkontroloval.

## 3. Zadání

- Jednoduchá webová aplikace o dvou částech: stránka pro smluvní strany a administrační prostředí.
- Advokát pošle stranám link, strany na stránce vyplní údaje používané do smlouvy. Které údaje to jsou, je na mně.
- Jediná požadovaná integrace je RÚIAN, kvůli adresám.
- Cíl je správná míra mezi úplností smlouvy a jednoduchostí, z pohledu stran i administrátorů.
- Výstup má jít nasadit a ukázat; po Novém roce si ho projdeme.

## 4. Předpoklady

| Předpoklad | Proč | Kdyby neplatil |
| --- | --- | --- |
| Dva admin přístupy: advokát a Escro admin, jako role v jednom adminu | Tak jsem to pochopil z úvodního callu | Stačí jedna role, je to konfigurace |
| Předmět smlouvy je nemovitost | Escro řeší realitní transakce | Pole nemovitosti by se nahradila jiným předmětem |
| Strany nemají účty, přístup přes link s tokenem a expirací | Menší tření, jednorázový úkol | Účty + ověření identity |
| RÚIAN slouží k ověření adres, ne vlastnictví | Vlastnictví je v katastru; veřejná data RÚIAN jsou informativní | Napojení na katastr / ISKN |
| AML identifikaci z dokladů dělá advokát | Zákonná povinnost advokáta | Nahrávání dokladů do aplikace |

## 5. Uživatelé a jejich úkoly

| Uživatel | Úkol | Co potřebuje |
| --- | --- | --- |
| Kupující / prodávající | Vyplnit údaje do smlouvy | Jednoduchý formulář bez účtu, srozumitelné pokyny |
| Advokát | Zkontrolovat a spravovat údaje | Přehled obou stran, upozornění na nesrovnalosti, stav případu |
| Escro admin | Přehled všech případů | Seznam, přiřazení advokáta, stavy |

## 6. Rozsah MVP

1. Advokát založí případ, určí typ a označení nemovitosti a vygeneruje linky pro prodávajícího a kupujícího.
2. Strany přes link vyplní údaje o sobě a potvrdí předvyplněné údaje o nemovitosti a podmínkách.
3. Adresy se ověřují přes RÚIAN autocomplete; ukládá se kód adresního místa a snapshot adresy.
4. Advokát vyplněné údaje v administraci zkontroluje a případ označí jako zkontrolovaný.
5. Escro admin vidí všechny případy a jejich stavy.

## 7. Data a integrace

Údaje jsou rozdělené podle toho, kdo je zadává. Princip: advokát zadává to, co zná z katastru a z dohody stran; strany vyplňují údaje o sobě a předvyplněné údaje potvrzují.

### Zadává advokát při založení případu

- Typ nemovitosti (byt / rodinný dům) — určuje další pole.
- Označení nemovitosti: adresa (ověřená přes RÚIAN), parcelní číslo, katastrální území a obec, číslo listu vlastnictví; u bytu číslo jednotky a spoluvlastnický podíl na společných částech; u domu číslo popisné a související parcely. Zdroj: § 8 katastrálního zákona (označení nemovitosti v listině pro vklad).
- Dohodnuté podmínky: kupní cena a měna, záloha / rezervační poplatek (pokud je), způsob a lhůta úhrady a typ úschovy. Zdroj: podstatné náležitosti kupní smlouvy a smlouvy o úschově.
- E-maily prodávajícího a kupujícího pro vygenerování linků.

### Vyplňují obě smluvní strany

- Identifikace: typ osoby (fyzická / právnická); u FO jméno a příjmení, datum narození, adresa trvalého pobytu (RÚIAN); u PO název, IČO, sídlo (RÚIAN), osoba oprávněná jednat. U obou stran se zjišťuje, zda nemovitost spadá do společného jmění manželů; pokud ano, vyplňují se identifikační údaje obou manželů. Zdroj: náležitosti smlouvy a listiny pro vklad, hlášení do Elektronické knihy úschov.
- Kontakt: e-mail, telefon. Zdroj: komunikace v průběhu transakce.
- Bankovní účet: prodávající pro výplatu z úschovy, kupující pro vrácení při neuskutečnění převodu. Zdroj: smlouva o úschově.
- Potvrzení předvyplněných údajů o nemovitosti a podmínkách, případně poznámka k nesrovnalosti.

### Doplňuje prodávající

- Prohlášení o právních vadách (zástavy, věcná břemena, exekuce, nájemní vztahy) — strukturované odpovědi, ne volný text.
- Stávající hypotéka / zástava na nemovitosti (ovlivňuje výplatu z úschovy).
- PENB: potvrzení, že průkaz existuje (nahrání dokumentu je další krok).
- Navrhovaný termín předání nemovitosti.

### Doplňuje kupující

- Způsob financování (vlastní zdroje / hypotéka / kombinace).
- Termín složení peněz do úschovy.

### Záměrně nesbíráme

- Rodné číslo ve formuláři: do Elektronické knihy úschov je potřeba, ale sběr necháváme na AML identifikaci advokátem z dokladu. Ve formuláři stačí datum narození.
- Kopie dokladů totožnosti: identifikaci klienta dělá advokát, ne formulář.
- Údaje o vlastnictví a zatížení z katastru: advokát si je ověří sám z listu vlastnictví, strany je nevyplňují.

### RÚIAN

Adresy (trvalého pobytu, sídla i nemovitosti) se ověřují přes veřejnou službu ČÚZK GeocodeSOE suggest, volanou přes backend proxy s cache. Ukládá se kód adresního místa, snapshot adresy a čas ověření — smlouva se nesmí změnit tím, že se registr později změní. Veřejná data RÚIAN mají informativní charakter, proto adresu nakonec kontroluje advokát. Když adresa v RÚIAN není, formulář povolí ruční zadání a v administraci ji označí jako neověřenou.

### Zdroje

- Občanský zákoník č. 89/2012 Sb., katastrální zákon č. 256/2013 Sb. (§ 8), zákon o advokacii č. 85/1996 Sb. (§ 52g–52k), AML zákon č. 253/2008 Sb.
- Česká advokátní komora: Jak na bezpečné úschovy; Steplist postupu advokáta při provádění úschov; usnesení o provádění úschov (údaje hlášené do Elektronické knihy úschov).
- ČÚZK: RÚIAN, návrh na vklad do katastru nemovitostí.

## 8. Jak jsem ověřil, že to funguje

- Nasazené demo: https://escro-case-study.vercel.app, demo účty výše.
- Otestováno 1. 1. 2027 na nasazené verzi podle scénářů v [05 — Testing](05-testing.md): založení případu průvodcem, formuláře obou stran (fyzická osoba se SJM i právnická osoba), RÚIAN našeptávání i ruční zadání adresy, validace (IČO, číslo účtu, datum po lhůtě), draft po obnovení stránky, neplatný, zrušený a už odeslaný odkaz, revokace odkazu, oprávnění (advokát nevidí cizí případy ani přímou URL, Escro admin vidí všechny případy), označení případu jako zkontrolovaného včetně záznamu v historii změn.
- Známé nedostatky jsou jen drobnosti: validační hláška v průvodci zmizí až při dalším kroku a odkaz strany nelze v detailu znovu zobrazit, jen vygenerovat nový.
- Netestováno: mobilní layout, expirace odkazu po 14 dnech a výpadek služby ČÚZK.

## 9. Otevřené otázky

1. Má advokát údaje stran jen kontrolovat, nebo je i předvyplňovat?
2. Sbírat rodné číslo už ve formuláři, nebo až při AML identifikaci?
3. Má strana vidět údaje druhé strany, a pokud ano, které?

## 10. Záměrně mimo rozsah

| Co chybí | Proč ne teď | Jak v produkci |
| --- | --- | --- |
| Odesílání pozvánek e-mailem | Tok aplikace na něm nestojí, linky kopíruje advokát | Transakční e-maily se šablonami a sledováním doručení |
| Generování textu kupní a úschovní smlouvy | Šablony musí schválit advokáti, jinak hrozí právní chyby | Šablony spravované advokátem, generování PDF z vyplněných údajů |
| Elektronický podpis a ověření identity | Regulovaná oblast | BankID / kvalifikovaný elektronický podpis |
| AML identifikace z dokladů | Zákonná povinnost advokáta, dělá ji osobně | Nahrání dokladu nebo ověření přes BankID, záznam pro kontrolu |
| Napojení na Elektronickou knihu úschov | Vyžaduje přístup přes Portál ČAK | Odeslání hlášení z aplikace místo ručního přepisu |
| Podání návrhu na vklad | Navazující krok procesu, řeší zbytek Escra | Předvyplnění formuláře návrhu z údajů případu |
| Samotná úschova peněz | Peníze drží advokát na zvláštním účtu, aplikace je jen eviduje | Evidence stavu úschovy a podmínek výplaty |


## Poznámka k vibecodingu

Co podle mě odlišuje špatný vibecoding od dobrého, je kvalitní zadání, jasná představa o tom, co má aplikace umět a co má být její výstup, pravidla pro psaní kódu a pro strukturu celé aplikace a průběžné dodržování toho, aby to tak bylo. Proto jsem si nejdřív sepsal zadání a specifikaci, stavěl po krocích a každou obrazovku ověřoval na nasazené verzi, ne jen lokálně. AI pak píše kód, ale odpovědnost za to, co vzniká a jestli to funguje, zůstává na mně.