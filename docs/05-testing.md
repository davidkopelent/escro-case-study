# E2E testovací scénáře — Escro case study

Scénáře pro ověření celé aplikace na nasazené verzi před odesláním. Každý scénář: kroky a očekávaný výsledek. Testuj jako advokát (advokat@example.com), druhý advokát (advokat2@example.com) a Escro admin (admin@example.com), demo heslo escro-demo.

## A. Přihlášení a oprávnění
1. **Přihlášení advokáta** — správné údaje → seznam případů, v hlavičce jméno a role. Špatné heslo → srozumitelná chyba, žádné přihlášení.
2. **Odhlášení** — po odhlášení zpráva „Byli jste odhlášeni“; přímý přístup na /admin/pripady bez přihlášení přesměruje na login.
3. **Izolace advokátů** — advokát 2 nevidí případy advokáta 1; přímá URL na cizí případ vrátí 404.
4. **Escro admin** — vidí případy obou advokátů se sloupcem Advokát; hlavička bez duplicity jméno/role.

## B. Založení případu (průvodce)
5. **Byt, CZK** — projít 5 kroků, souhrn, založení → případ ve stavu Čeká na strany, dva odkazy s platností 14 dní, kopírování funguje.
6. **Rodinný dům, EUR** — pole podle typu domu, cena v EUR se v detailu zobrazí s měnou a formátováním.
7. **Vlastnictví SJM** — volba se uloží a zobrazí v detailu.
8. **Validace průvodce** — prázdný krok nepustí dál, hlášky u polí; návrat zpět neztrácí data; stejný e-mail obou stran vyvolá varování.
9. **Částky** — formátování při psaní (8 250 000), záloha vyšší než cena vyvolá varování/chybu.

## C. Formulář prodávajícího
10. **FO + SJM ano** — celý formulář včetně manžela/manželky, odeslání, potvrzení s časem.
11. **FO + SJM ne** — krok bez údajů manžela/manželky.
12. **PO** — krok SJM se přeskočí, počet kroků 4, IČO validace (formát i kontrolní součet).
13. **Nesrovnalost** — volba „Něco nesouhlasí“ s textem, formulář jde odeslat, nesrovnalost je vidět v adminu.
14. **Právní vady** — všechny ano/ne kombinace, poznámka, PENB ne.
15. **Validace** — špatný e-mail, telefon, datum narození (neplnoletý), číslo účtu (krátké, špatný součet, platný IBAN).
16. **Draft** — vyplnit část, zavřít, otevřít odkaz znovu → pokračování na stejném kroku s daty, stav „Uloženo“.

## D. Formulář kupujícího
17. **Financování** — vlastní prostředky / hypotéka / kombinace; datum složení po lhůtě vyvolá varování.
18. **Předvyplnění e-mailu** — e-mail zadaný advokátem je předvyplněný, jde změnit.

## E. Odkazy a chybové stavy
19. **Neplatný odkaz** — změněný znak v tokenu → klidná chybová stránka s pokynem.
20. **Už odeslaný odkaz** — znovuotevření ukáže potvrzení s datem, nelze odeslat podruhé.
21. **Revokace** — zrušení odkazu v detailu s potvrzením; odkaz přestane fungovat; vygenerování nového funguje.
22. **Expirace** — odkaz po 14 dnech (simulace v DB) ukáže expirovanou obrazovku.
23. **Soukromí stran** — prodávající přes svůj odkaz nevidí údaje kupujícího a naopak.

## F. RÚIAN
24. **Výběr adresy** — našeptávání od 3 znaků, výběr uloží kód + snapshot, v adminu štítek ověřeno.
25. **Ruční zadání** — nenalezená adresa jde zadat ručně, v adminu „neověřeno“.
26. **Výpadek služby** — při nedostupném ČÚZK formulář funguje s ručním zadáním.

## G. Detail a kontrola (spec 05)
27. **Údaje stran v detailu** — po odeslání oběma stranami jsou vidět všechny údaje včetně SJM, účtů, právních vad, financování.
28. **Kontroly** — SJM bez manžela/manželky, datum po lhůtě, právní vada ano, chybějící PENB, neověřená adresa, nesrovnalost — každé upozornění se zobrazí u příslušného případu.
29. **Označení jako zkontrolováno** — akce dostupná až po odeslání oběma stranami, záznam v historii změn, stav se změní.

## H. Vzhled a použitelnost
30. **Mobil** — formulář strany na šířce telefonu: jeden sloupec, velká pole a tlačítka, žádný horizontální scroll.
31. **Konzistence** — zelenošedá paleta všude, barevné stavy, české texty bez chyb a anglických zbytků.
32. **Stránka Jak to funguje** — časová osa, časté otázky, tlačítko Založit případ.

## Záznam výsledků
| Datum | Scénář | Výsledek | Poznámka |
| --- | --- | --- | --- |
| 1. 1. 2027 | 1 | Prošlo | Správné i špatné heslo; po špatném heslu bez přihlášení. |
| 1. 1. 2027 | 2 | Prošlo | Zpráva „Byli jste odhlášeni“, /admin/pripady po odhlášení přesměruje na přihlášení; starý cookie po odhlášení neplatí. |
| 1. 1. 2027 | 3 | Prošlo | Cizí případ i neexistující ID vrací 404 (stavový kód i stránka s hlavičkou adminu). |
| 1. 1. 2027 | 4 | Prošlo | Admin vidí případy obou advokátů, sloupec Advokát jen u admina, hlavička bez duplicity. |
| 1. 1. 2027 | 5 | Prošlo | 5 kroků, odkazy platné 14 dní, kopírování do schránky. |
| 1. 1. 2027 | 6 | Prošlo | Dům v EUR: 520 000 €, záloha 20 000 €, číslo popisné a související pozemky v detailu. |
| 1. 1. 2027 | 7 | Prošlo | SJM v souhrnu průvodce i v detailu. |
| 1. 1. 2027 | 8 | Prošlo | Prázdný krok blokuje s českými hláškami, návrat zpět drží data, stejný e-mail stran varuje. |
| 1. 1. 2027 | 9 | Prošlo | Formátování při psaní (3 900 000); záloha vyšší než cena: „Záloha musí být nižší než kupní cena.“ |
| 1. 1. 2027 | 10 | Prošlo | Včetně manžela/manželky bez nepovinného e-mailu a telefonu; potvrzení s časem. |
| 1. 1. 2027 | 11 | Prošlo | Krok SJM s odpovědí Ne, bez údajů manžela/manželky. |
| 1. 1. 2027 | 12 | Prošlo | 4 kroky, SJM přeskočeno, IČO formát i kontrolní součet. |
| 1. 1. 2027 | 13 | Prošlo | Nesrovnalost jde odeslat a je první v upozorněních detailu. |
| 1. 1. 2027 | 14 | Prošlo | Všechny vady ne, všechny ano s poznámkou a bez PENB, i smíšená kombinace; v detailu upozornění. |
| 1. 1. 2027 | 15 | Prošlo | E-mail, telefon, nezletilý, účet krátký / špatný součet / platný IBAN. |
| 1. 1. 2027 | 16 | Prošlo | Po znovuotevření pokračuje na prvním nedokončeném kroku, stav „Uloženo“. |
| 1. 1. 2027 | 17 | Prošlo částečně | Hypotéka projde formulářem, vlastní prostředky ověřeny v detailu z uložených dat; kombinace E2E neověřena. Varování po lhůtě prošlo. |
| 1. 1. 2027 | 18 | Prošlo | E-mail od advokáta předvyplněný a jde změnit. |
| 1. 1. 2027 | 19 | Prošlo | Neznámý i poškozený token: „Odkaz není platný“ s pokynem. |
| 1. 1. 2027 | 20 | Prošlo | Potvrzení s datem a časem, bez formuláře; druhé odeslání i dvojklik vrátí potvrzení prvního. |
| 1. 1. 2027 | 21 | Prošlo | Zrušení s potvrzením, odkaz ukáže „Odkaz byl zrušen“ s kontaktem na advokáta; nový odkaz funguje. |
| 1. 1. 2027 | 22 | Prošlo | Expirace simulovaná v DB: „Platnost odkazu vypršela“ s kontaktem na advokáta. |
| 1. 1. 2027 | 23 | Prošlo | Stránka kupujícího neobsahuje údaje prodávajícího. |
| 1. 1. 2027 | 24 | Prošlo | Našeptávání od 3 znaků, výběr uloží kód, snapshot a čas; v adminu „ověřeno v RÚIAN“. |
| 1. 1. 2027 | 25 | Prošlo | Ruční zadání uloženo jako neověřené, v adminu „neověřeno“ a upozornění. |
| 1. 1. 2027 | 26 | Prošlo | Výpadek ČÚZK simulovaný v prohlížeči: hláška a ruční zadání, formulář jde odeslat. |
| 1. 1. 2027 | 27 | Prošlo | Všechny údaje obou stran vč. SJM, účtů (IBAN po čtveřicích), vad a financování. |
| 1. 1. 2027 | 28 | Prošlo | Všechny druhy upozornění vč. neověřené adresy nemovitosti; vidět bez scrollování. |
| 1. 1. 2027 | 29 | Prošlo | Akce jen ve stavu Vyplněno a jen pro advokáta; záznam v historii, stav Zkontrolováno. |
| 1. 1. 2027 | 30 | Prošlo | 375–390 px: jeden sloupec, prvky ≥ 44 px, jméno a příjmení pod sebou, bez horizontálního scrollu. |
| 1. 1. 2027 | 31 | Prošlo | Bez anglických zbytků na navštívených obrazovkách; v kódu obrazovek žádné paletové třídy ani hex barvy. |
| 1. 1. 2027 | 32 | Prošlo | Časová osa pěti kroků, časté otázky, tlačítko Založit případ. |

Ověřeno automatizovanými E2E skripty (Playwright) na https://escro-case-study.vercel.app, jako advokát, druhý advokát i Escro admin, na desktopu i mobilu; testovací případy se po běhu mažou. Navíc ke scénářům: chybová stránka 500 (ověřeno lokálně s nedostupnou databází — na produkci ji nelze bezpečně vyvolat), vypršelá session (i během akce), výpadek sítě při průběžném ukládání, odeslání a založení případu, dvojklik, skeletony při načítání. Jediný neúspěšný automatický test na produkci: očekávané počty ve filtrech stavů, protože na produkci jsou kromě demo případů i ručně založené případy — filtry samy počítají správně.
