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

## Session admin loginu v databázi
**Rozhodnutí:** Po přihlášení se do cookie `escro_session` (httpOnly, SameSite=Lax, Secure v produkci) uloží náhodný token, v tabulce `sessions` jen jeho SHA-256 hash s expirací 12 h. Odhlášení session smaže v databázi.
**Proč:** Stejný princip jako tokeny stran; odhlášení skutečně zneplatní session a nepotřebujeme další secret na podepisování cookie. Proxy dělá jen rychlé přesměrování bez cookie, skutečnou kontrolu dělá server v každé stránce a akci.
**Alternativa:** Podepsaná cookie bez tabulky — o tabulku méně, ale odhlášení nejde vynutit na serveru a přibude `SESSION_SECRET`.

## Odkazy stran se zobrazí jen jednou
**Rozhodnutí:** Odkaz strany se ukáže advokátovi jen ve chvíli vygenerování (po založení případu nebo po „Vygenerovat nový odkaz“). V databázi je jen hash, takže ho později zobrazit nejde; při ztrátě se vygeneruje nový a starý přestane platit.
**Proč:** Hash v databázi je požadavek bezpečnosti; ukládat token i v čitelné podobě by ho popřelo.
**Alternativa:** Šifrovaný token v databázi, aby šel zobrazit znovu — víc kódu a klíč navíc, pro MVP zbytečné.

## Stav „čeká na strany“ hned po založení
**Rozhodnutí:** Případ založený v administraci má rovnou stav `waiting_parties`, protože se s ním hned vygenerují oba odkazy. Stav `created` mají jen případy bez odkazů (demo seed); prvním vygenerovaným odkazem přejdou na `waiting_parties`.
**Proč:** Stav odpovídá tomu, na co se čeká; samostatný krok „vygenerovat odkazy“ by advokátovi jen přidal klik.
**Alternativa:** Generování odkazů jako samostatná akce po založení — zbytečný krok navíc.

## Escro admin zakládá případy a spravuje odkazy, obsah nemění
**Rozhodnutí:** Podle tabulky rolí v `docs/02-technical-specification.md` smí Escro admin založit případ (přiřadí advokáta) a generovat nebo rušit odkazy. Úpravy údajů a stavu případu (další spec) zůstanou jen advokátovi.
**Proč:** Odpovídá specifikaci; správa odkazů nemění obsah případu.
**Alternativa:** Escro admin jen čte — kdyby to Escro chtělo, je to jedna podmínka v `loadEditableCase`.

## Druhý demo advokát
**Rozhodnutí:** Seed kromě advokáta a Escro admina zakládá i druhého advokáta (`advokat2@example.com`) s vlastním demo případem (rodinný dům, cena v EUR).
**Proč:** Bez cizího případu nejde v demu ukázat, že advokát nevidí cizí případy a přímá URL vrací 404. Případ zároveň ukazuje dům a EUR.
**Alternativa:** Jen dva účty podle specu 01 — oprávnění by nešla předvést.

## Cache Components vypnuté
**Rozhodnutí:** `cacheComponents` (zapnuté v šabloně create-next-app) je vypnuté.
**Proč:** S Cache Components se odpověď začne streamovat dřív, než proběhne kontrola oprávnění, takže `notFound()` u cizího případu vrátí stránku 404, ale HTTP status 200. Aplikace je skoro celá per-request za přihlášením, statická kostra stránek jí nic nedává a přidává `instant`/`io()` výjimky.
**Alternativa:** Nechat zapnuté a vracet 404 jen v UI, nebo kontrolovat oprávnění v proxy — první neodpovídá specu, druhé by dávalo databázové dotazy do proxy.

## Známé mezery přihlášení
Login nemá omezení počtu pokusů ani CSRF token navíc (Server Actions kontrolují Origin, cookie je SameSite=Lax). V produkci by přihlášení nahradilo SSO s dvoufaktorovým ověřením, viz výše.

## Založení případu průvodcem o pěti krocích
**Rozhodnutí:** Formulář založení případu je průvodce: typ nemovitosti → nemovitost → podmínky → strany → souhrn (`docs/specs/02-admin-ux-polish.md`). Všechny kroky zůstávají v DOM (jen skryté), takže návrat zpět nic neztratí; každý krok validuje stejné sdílené Zod schéma, jen zobrazí chyby svých polí.
**Proč:** Typ nemovitosti mění pole a dlouhý formulář byl nepřehledný. Jedno schéma pro všechny kroky drží validaci klienta a serveru stejnou.
**Alternativa:** Samostatné schéma na krok — duplicitní pravidla a riziko, že se klient a server rozejdou.

## Vlastnictví nemovitosti podle listu vlastnictví
**Rozhodnutí:** K označení nemovitosti přibylo povinné pole vlastnictví: výlučné, společné jmění manželů (SJM), podílové spoluvlastnictví. Ukládá se v `cases.property.ownership`.
**Proč:** U SJM musí nemovitost prodat oba manželé; detail případu zvýrazní nesrovnalost, když prodávající ve formuláři neuvede manžela/manželku (formulář strany ukládá manžela/manželku jako `data.spouse`, `docs/specs/05-party-form.md`). Údaj advokát zná z LV.
**Alternativa:** Zjišťovat jen z formuláře strany — strana by mohla SJM opomenout a advokát by neměl s čím porovnat.

## Lhůta pro úhradu jako datum
**Rozhodnutí:** Lhůta pro úhradu je datum (`YYYY-MM-DD`), nesmí být v minulosti. Dřívější volný text („do 10 dnů od podpisu“) se zobrazí tak, jak je.
**Proč:** Konkrétní datum je jednoznačné a dá se kontrolovat; podle UX revize.
**Alternativa:** Lhůta relativně k podpisu smlouvy — datum podpisu aplikace nezná.

## Záloha ve stejné měně jako kupní cena
**Rozhodnutí:** UX revize uvádí „záloha + měna“; měna zálohy se nevybírá zvlášť, u pole se zobrazuje měna kupní ceny.
**Proč:** Platí dřívější rozhodnutí „Kupní cena má měnu (CZK / EUR)“ — záloha je ve stejné měně, dvě měny v jednom převodu by komplikovaly úschovu i smlouvu.
**Alternativa:** Samostatná měna zálohy — otevřená otázka pro Escro, pokud by to praxe vyžadovala.

## Způsob úhrady a typ úschovy zůstávají v kroku Podmínky
**Rozhodnutí:** UX revize v kroku Podmínky vyjmenovává jen cenu, zálohu a lhůtu. Pole způsob úhrady a typ úschovy jsem ponechal (předvyplněná výchozí hodnotou), protože je vyžaduje technická specifikace a revize říká, že původní rozsah platí.
**Proč:** Odebrání pole je změna rozsahu, která by potřebovala samostatné rozhodnutí.
**Alternativa:** Pole odebrat a typ úschovy brát vždy jako advokátní úschovu — snadná změna, pokud ji Escro potvrdí.

## Nový odkaz ruší starý, proto s potvrzením
**Rozhodnutí:** „Vygenerovat nový odkaz“ u strany s platným odkazem vyžaduje potvrzení stejně jako „Zrušit odkaz“, protože dosavadní odkaz přestane platit. Bez platného odkazu se generuje na jedno kliknutí.
**Proč:** Odkaz z bezpečnostních důvodů nejde znovu zobrazit (v DB je jen hash), takže regenerace je jediná cesta k odkazu z detailu — a zároveň tiše zneplatní odkaz, který strana možná už má.
**Alternativa:** Regenerace bez potvrzení — rychlejší, ale snadno se omylem zneplatní odeslaný odkaz.

## Vizuální styl podle webu Escra
**Rozhodnutí:** Tokeny v `globals.css` podle `docs/specs/03-design-tokens.md`: teplé lomené bílé pozadí, zelenošedá primární barva `#475C55`, bílé ploché karty s tenkým ohraničením (12 px), tlačítka a vstupy 44 px se zaoblením ~10 px, vlastní jednoduchá značka, ne logo Escra: původně ikona štítu + „Escro“, později zjednodušeno na samotný název „Escro“ bez ikony. Stavy případu: založeno zelenošedá, čeká na strany žlutá, vyplněno zelená, zkontrolováno plná primární, zrušeno šedý obrys (přeškrtnuté jen v detailu).
**Odchylky od hodnot ve specu kvůli WCAG AA:**
- `--muted-foreground` `#5E6B7D` místo `#64748B` — původní má na pozadí stránky 4,34:1 a na tlumené ploše 4,07:1, nový 4,94:1 a 4,64:1.
- `--input` `#858F8A` (spec ho neuvádí) — ohraničení vstupů potřebuje 3:1 proti okolí (WCAG 1.4.11); `--border` `#E1E6E0` má jen 1,27:1, proto zůstal jen pro karty a linky.
- `--destructive` `#B91C1C` — chybové texty 5,9:1 na pozadí stránky.
- „Zrušeno“ a „Bez odkazu“ jsou šedý obrys, ne plná tlumená plocha: `--muted` je ve specu stejný odstín jako `--secondary`, takže by „Zrušeno“ nešlo odlišit od „Založeno“. Stav strany „Čeká na vyplnění“ je žlutý jako „Čeká na strany“.
**Proč:** Aplikace má vypadat jako součást Escra; všechny barvy přes sémantické tokeny podle `AGENTS.md`. Kontrast všech badge ověřen na vykreslené stránce (nejnižší 4,94:1).
**Alternativa:** Ponechat výchozí černobílý shadcn vzhled — generický, neodpovídá značce.


## Jak to funguje: časté otázky na desktopu vedle osy
**Rozhodnutí:** Na šířce od 1024 px jsou časté otázky vpravo vedle časové osy, tlačítko „Založit případ“ pod osou. Na užších obrazovkách je pořadí osa → otázky → tlačítko, jak říká spec. Otázky jsou rozbalovací (`<details>`), bez nové závislosti.
**Proč:** Spec chce osu i otázky pod sebou a zároveň celou stránku na desktopu bez scrollování. Pod sebou má stránka 933 px, takže se nevejde ani do 1440 × 900; vedle sebe se vejde i do 1280 × 800.
**Alternativa:** Zmenšit mezery a písmo pod pravidla design tokenů, nebo otázky přesunout na samostatnou stránku.

## Formulář strany: rozpracované údaje ve sloupci `draft`
**Rozhodnutí:** Rozpracované hodnoty formuláře se ukládají do nového nullable sloupce `parties.draft` (ploché hodnoty polí); `parties.data` obsahuje až odeslaná, strukturovaná data (`PartyData`). Po odeslání se `draft` vymaže. Návrat přes link pokračuje prvním krokem, který ještě není kompletní; krok se zvlášť neukládá.
**Proč:** Admin a kontrola SJM čtou jen odeslaná data, takže v `data` nesmí být polovyplněný koncept jiného tvaru. Odvozený krok je vždy konzistentní s uloženými údaji a nepotřebuje další sloupec. Přidání nullable sloupce je nedestruktivní (`db:push`).
**Alternativa:** Draft v `data` s příznakem, nebo uložený číslo kroku — míchá dva tvary dat, resp. může ukazovat na krok, který po změně odpovědí neexistuje (PO bez kroku SJM).

## Formulář strany: průběžné ukládání a audit log
**Rozhodnutí:** Draft se ukládá 0,8 s po poslední změně, po opuštění pole a při přechodu mezi kroky; požadavky jdou za sebou, takže starší nikdy nepřepíše novější. Do audit logu se zapisuje jen první uložení („Zahájeno vyplňování formuláře“) a odeslání („Odeslány údaje“), ne každé uložení draftu. Detail audit záznamu obsahuje stranu a příznaky (nesrovnalost, manžel/ka), žádné osobní údaje.
**Proč:** Draft není údaj případu, dokud ho strana neodešle; zápis každého stisku klávesy by audit log zahltil a ukládal osobní údaje mimo `parties`.

## Formulář strany: detaily validace a obsahu
**Rozhodnutí:**
- Plnoletost se kontroluje u strany, u manžela/manželky jen platné datum v minulosti (uzavřením manželství se nabývá svéprávnosti i před 18. rokem).
- PENB jako otázka ano/ne („Máte průkaz…?“) místo zaškrtnutí potvrzení, aby strana mohla pravdivě odpovědět i „ne“; advokát pak poradí.
- Termín předání (prodávající) a složení do úschovy (kupující) nesmí být v minulosti; s lhůtou pro úhradu se termín složení jen zobrazí jako nápověda, nevynucuje se.
- Adresy se vybírají z RÚIAN (spec 07), s ručním zadáním jako záložní možností; pole je samostatná komponenta `AddressField`.
- Telefon se ukládá bez mezer (+420777123456), IBAN velkými písmeny bez mezer.
- Odkaz zrušeného případu ukazuje stejnou obrazovku jako neplatný odkaz („neplatný, nebo ho advokát zrušil“); expirovaný odkaz má vlastní obrazovku a rozpracované údaje zůstanou pro nový odkaz.
- Souhlas se zpracováním údajů se ukládá jako čas (`consentAt`) v odeslaných datech.
**Proč:** Odpovídá právní praxi a zadání (laik vyplňuje jednou, co neví, doplní advokát) bez přidání polí nad rámec specu.

## Detail případu: kontrolu označuje jen advokát případu
**Rozhodnutí:** Akci „Označit jako zkontrolováno“ vidí a smí provést jen advokát, kterému případ patří, a jen ve stavu „Vyplněno oběma stranami“. Escro admin vidí detail stejně, místo akce poznámku, že případ označí advokát. Server to vynucuje (role, vlastnictví případu, podmíněný update `status = 'filled'`); audit log `case.reviewed` ukládá i počet upozornění v době kontroly.
**Proč:** `AGENTS.md`: `escro_admin` obsah nemění; tabulka rolí v `docs/02-technical-specification.md` dává kontrolu jen advokátovi. Upozornění kontrolu neblokují, rozhoduje advokát.

## Opravy odeslaných údajů: nový odkaz otevře formulář k opravě
**Rozhodnutí:** U strany, která už odeslala, má tlačítko odkazu text „Otevřít formulář k opravě“ a potvrzovací dialog. Nový odkaz vrátí odeslané údaje do draftu (bez souhlasu, ten strana udělí znovu), stav strany se změní na rozpracováno a případ ve stavu „Vyplněno“ nebo „Zkontrolováno“ se vrátí na „Čeká na strany“. Po novém odeslání se případ znovu přepne na „Vyplněno oběma stranami“. Vše je v audit logu (`party.reopened`, `case.status_changed`).
**Proč:** Spec 06 počítá s tím, že opravy řeší strana přes nový odkaz, editace advokátem je mimo rozsah. Dosud nový odkaz pro odeslanou stranu zobrazil jen potvrzení, takže oprava nešla.
**Alternativa:** Editace údajů advokátem v adminu — mimo rozsah specu.

## Číslo účtu: jedna hláška a minimum 6 číslic
**Rozhodnutí:** Každé neplatné číslo účtu (formát, kontrolní součet, krátké číslo, neplatný IBAN) dostane stejnou hlášku s příkladem formátu. Základní část českého čísla musí mít 6–10 číslic a aspoň dvě nenulové; u IBAN se kontroluje mod 97, u CZ/SK IBAN navíc délka a mod 11 vnořeného českého čísla.
**Proč:** UX revize: různé hlášky pro různé chyby mátly a krátká čísla typu 123/0800 procházela, protože náhodou splní mod 11. Vyhláška připouští i dvoumístné číslo, v praxi se ale nepoužívají; riziko odmítnutí skutečného účtu je menší než riziko překlepu, který projde.

## Formulář strany: úpravy z UX revize
**Rozhodnutí:**
- E-mail strany se předvyplní e-mailem, který zadal advokát při založení; strana ho může změnit.
- U manžela/manželky volba „Stejné trvalé bydliště jako já“ (adresa se uloží jako kopie adresy strany s příznakem `sameAddressAsParty`); e-mail a telefon manžela/manželky jsou nepovinné.
- Datum složení do úschovy po lhůtě z podmínek je jen varování ve formuláři (a upozornění v detailu), ne chyba.
- Potvrzení po odeslání ukazuje čas odeslání a text bez rodového oslovení („Údaje jsme odeslali vašemu advokátovi.“, dále jen jméno advokáta).

## RÚIAN: proxy, cache a ověření kódu na serveru
**Rozhodnutí:**
- Prohlížeč volá jen vlastní proxy `/api/ruian/suggest`, nikdy ČÚZK. Proxy má timeout 3 s, cache 24 h v paměti instance a `Cache-Control: s-maxage=86400` pro CDN; vrací jednotný tvar `{ label, code }`. Proxy je veřejná (formulář strany je bez přihlášení), přijímá jen dotazy o 3–120 znacích.
- Kód adresního místa, který pošle prohlížeč, server před uložením ověří: zavolá RÚIAN s textem adresy a kód se musí vrátit pro přesně tento text. Upravený text, podvržený kód nebo výpadek ČÚZK při uložení znamenají `verified: false` (při výpadku se kód ponechá pro advokáta). Uložení se nikdy nezablokuje.
- Jakákoli úprava vybrané adresy v poli zruší výběr, takže se ukládá jen přesný snapshot z RÚIAN, nebo ruční (neověřený) text.
- Čas ověření (`verifiedAt`) je čas výběru v prohlížeči, pokud server kód potvrdí.
**Proč:** Ověřená adresa jde do smlouvy a návrhu na vklad; příznak „ověřeno“ proto nesmí jít nastavit z prohlížeče. Spec požaduje, aby nedostupnost ČÚZK formulář nikdy nezablokovala. Cache šetří veřejnou službu a zrychlí opakované dotazy.
**Alternativa:** Volat ČÚZK přímo z prohlížeče — bez timeoutu a cache, závislost klienta na cizí službě a CORS; nebo věřit kódu z prohlížeče — šlo by podvrhnout ověřenou adresu.
**Známé omezení:** Demo případy ze seedu mají adresy zadané ručně, proto se zobrazují jako neověřené.

## Detail případu: akční pruh a jedna akce s odkazem na stranu
**Rozhodnutí:**
- Akční pruh odvozuje další krok ze stavu případu a stavu odkazů: strany bez platného odkazu → „Vygenerovat odkazy pro obě strany“ (nebo pro jednu stranu); všechny odkazy platné → „Čeká se na …“ bez tlačítka; vyplněno → „Označit jako zkontrolováno“ (jen advokát případu, Escro admin vidí, kdo kontrolu provede); zkontrolováno a zrušeno bez akce.
- Hromadné generování vytvoří odkaz jen stranám bez platného odkazu, které ještě neodeslaly. Platný odkaz nepřepisuje, aby nepřestal fungovat odkaz, který strana možná už má.
- Karta strany má jednu akci podle stavu: bez odkazu nebo po expiraci „Vygenerovat odkaz“; odkaz vytvořený na této stránce „Kopírovat“; platný, ale už nezobrazitelný odkaz (ukládáme jen hash) „Zrušit odkaz“; odesláno „Otevřít formulář k opravě“. Samostatné „Vygenerovat nový odkaz“ pro platný odkaz odpadlo — stejného výsledku se dosáhne zrušením a novým vygenerováním.
- Nahlášená nesrovnalost je jen v upozorněních nahoře, ne podruhé v kartě strany. Mezi upozornění přibyla neověřená adresa nemovitosti.
- Přechod Založeno → Čeká na strany při prvním odkazu se nově zapisuje do audit logu (dřív se stav měnil bez záznamu).
**Proč:** Advokát na detail chodí zjistit stav a další krok; stejně velké karty dávaly všemu stejnou váhu. Jedna akce na kartu a jedna primární akce na stránku odpovídají pravidlům v AGENTS.md.
**Alternativa:** Ponechat u platného odkazu dvě tlačítka (nový odkaz + zrušit) — víc možností, ale karta přestává být kompaktní a akce se překrývají.

## Chybové stavy: zrušený odkaz, opakované ukládání, skeletony
**Rozhodnutí:**
- Zrušení linku nově nemaže hash, ale nastaví `token_revoked_at` a smaže expiraci. Strana tak uvidí „Odkaz byl zrušen“ s kontaktem na advokáta místo obecného „Odkaz není platný“. Bez expirace link nic nepřečte ani nezapíše. Nový link hash přepíše a příznak smaže; starší nahrazený link je dál „neplatný“ (jeho hash už neznáme). Zrušený případ se straně ukáže stejně jako zrušený link.
- U zrušeného a expirovaného linku ukazujeme jméno a e-mail advokáta (z případu, ke kterému link patřil). U neplatného linku případ neznáme, proto jen obecný pokyn.
- Selhané průběžné ukládání se opakuje samo (3 s, pak dvojnásobek až do 30 s, a hned při události `online`); ruční „Zkusit znovu“ zůstává. Hodnoty drží stránka v paměti a při pokusu o zavření upozorní. Do `localStorage` je záměrně neukládáme: jde o osobní údaje a formulář se může vyplňovat na sdíleném počítači.
- Dvojklik na odeslání formuláře i založení případu blokuje synchronní příznak (ref) ještě před překreslením deaktivovaného tlačítka. Odeslání formuláře je navíc idempotentní na serveru (druhé odeslání vrátí potvrzení prvního).
- Selhání serveru při založení případu nebo přihlášení se zachytí a formulář zůstane vyplněný s hláškou; nespadne do chybové stránky.
- Načítání řeší `loading.tsx` se skeletonem ve tvaru obrazovky (seznam, detail, průvodce, formulář strany). Komponenta `components/ui/skeleton.tsx` je standardní shadcn/ui, bez nové závislosti.
- Vlastní `not-found.tsx` a `error.tsx` v kořeni i v adminu (v adminu zůstává hlavička) a `global-error.tsx` pro chybu kořenového layoutu. Technické detaily zůstávají v logu serveru.
**Proč:** Spec 09 požaduje rozlišitelné stavy linku s dalším krokem a žádnou ztrátu dat při výpadku sítě. Straně, která dostala zrušený link, nepomůže rada „zkontrolujte, že jste ho zkopírovali celý“.
**Alternativa:** Samostatná tabulka zrušených hashů — stejný výsledek, víc kódu; nebo ukládat rozpracovaný formulář do `localStorage` — přežije zavření prohlížeče, ale nechává osobní údaje v zařízení.

## Drobné opravy z E2E testu 1. 1. 2027
**Rozhodnutí:**
- Průvodce založením: po každé změně se znovu ověří jen pole, která už chybu ukazují, takže hláška zmizí hned po opravě (i u výběrů a dvojic jako záloha a cena). Pole bez chyby se během psaní neoznačují, ověří se až při přechodu na další krok.
- Příklad čísla účtu v nápovědě i v chybové hlášce je `19-2000145399/0800` (projde kontrolním součtem); dřívější `123456789/0800` by sám validací neprošel.
- Karta strany v detailu říká v každém stavu odkazu, že se odkaz zobrazuje jen jednou a co udělá nový (starý přestane platit). Chování zůstává: platný odkaz se zruší a vygeneruje nový.
- Escro admin vidí v detailu nahoře štítek „Admin pohled — případ advokáta {jméno}“; jméno advokáta v podnadpisu tím odpadlo, aby se neopakovalo.
**Proč:** Nálezy z E2E testu: hlášky zůstávaly viset po opravě, příklad účtu byl neplatný a admin nemusel poznat, že je v cizím případu.

## Průvodce založením: potvrzení před zahozením
**Rozhodnutí:** Když je v průvodci něco vyplněné, „Zrušit“ otevře dialog „Zahodit rozpracovaný případ?“ a zavření nebo obnovení karty upozorní prohlížečem. Nevyplněný průvodce odejde bez dotazu. Odkazy v hlavičce administrace dialog nespouští.
**Proč:** Vyplnění průvodce zabere několik minut a rozpracovaný případ se neukládá; jedno kliknutí ho nesmí zahodit (AGENTS.md: destruktivní akce s potvrzením).

## Seznam případů: rychlé hledání
**Rozhodnutí:** Nad tabulkou případů je pole „Hledat případy“. Hledá v adrese nemovitosti, katastrálním území, obci, čísle parcely a jednotky a v e-mailech smluvních stran; Escro admin navíc ve jménu advokáta. Nerozlišuje velikost písmen ani diakritiku („vinohradska“ najde „Vinohradská“) a víc slov musí sedět všechna. Filtruje se v prohlížeči nad už načteným seznamem (ten respektuje role na serveru), dotaz se drží v URL (`?q=`), takže přežije návrat z detailu i přepnutí filtru stavu. Počty u filtrů stavu hledání nemění.
**Proč:** Advokát i admin hledají případ nejčastěji podle adresy nebo podle strany, která se ozvala e-mailem. Seznam se načítá celý, takže filtrování na klientu je okamžité a nepotřebuje další dotaz do databáze. Při stovkách případů by se hledání přesunulo na server (SQL `ILIKE` + stránkování).

## Editace založeného případu
**Rozhodnutí:**
- Advokát, kterému případ patří, může upravit nemovitost a podmínky na samostatné stránce `/admin/pripady/{id}/upravit`: dokud žádná strana neodeslala údaje, nebo když některá nahlásila nesrovnalost. Zrušený případ upravit nejde. Escro admin editaci nevidí a server ji odmítne (stejná kontrola v akci `updateCase`, stránka i tlačítko jen zrcadlí).
- Pole i validace jsou společné s průvodcem (sdílené komponenty `case-fields.tsx` a schéma `caseEditSchema`). Typ nemovitosti a e-maily stran se nemění. Nezměněná adresa si ponechá ověření z RÚIAN, nová se ověří znovu.
- Když už některá strana údaje odeslala, stránka to řekne (včetně textu nahlášené nesrovnalosti) a uložení potvrzuje dialog. Pokud strana odeslala až mezi načtením stránky a uložením, server si potvrzení vyžádá dodatečně.
- Historie změn ukládá u každé úpravy seznam změněných polí s původní a novou hodnotou („Kupní cena: 7 500 000 Kč → 7 800 000 Kč“) a které strany už měly údaje odeslané. Uložení bez změny se nezapisuje.
- Úprava zkontrolovaného případu (jde jen při nahlášené nesrovnalosti) ho vrátí do stavu „Vyplněno oběma stranami“, protože kontrola se týkala původních údajů; změna stavu se zapíše do historie.
- Odeslané údaje stran se úpravou neotevírají; pokud má strana nové údaje potvrdit, advokát jí vygeneruje nový odkaz (stávající chování).
**Proč:** Překlep v ceně nebo parcele by jinak znamenal zrušit případ a založit nový. Po odeslání stran se údaje mění jen jako oprava nahlášené nesrovnalosti, aby se potvrzené údaje neměnily potichu.

## Administrace na mobilu: kompaktní hlavička a filtry
**Rozhodnutí:** Na mobilu je hlavička na jeden řádek (značka, sekce, odhlášení jako ikona; jméno uživatele je v popisku tlačítka), filtry stavu jsou jeden vodorovně posuvný pruh místo tří zalomených řádků a aktivní filtr se do pruhu sám posune. Desktop beze změny.
**Proč:** Na šířce telefonu zabíraly hlavička a filtry skoro třetinu obrazovky nad seznamem případů.

## Detail případu: historie změn v záložce
**Rozhodnutí:** Pod akčním pruhem jsou dvě záložky: „Přehled“ (upozornění, smluvní strany, nemovitost a podmínky) a „Historie změn“ s počtem záznamů. Otevřená záložka se drží v URL (`?zalozka=historie`). Komponenta `components/ui/tabs.tsx` stojí na Base UI, které už projekt má přes shadcn/ui, takže žádná nová závislost. Typ nemovitosti a datum založení jsou hned pod názvem, na mobilu v tomtéž řádku i stav; „Upravit případ“ až pod nimi.
**Proč:** Historie s každou úpravou roste a odsouvala podstatné údaje; advokát ji potřebuje jen občas.
