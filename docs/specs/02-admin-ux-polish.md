# Spec — Admin login a případy: úprava po UX revizi

Revize nasazené verze 31. 12. 2026. Tato úprava mění a doplňuje spec 02; původní rozsah (login, role, založení případu, linky, audit log) platí, níže jsou změny.

## Formulář založení případu: vícekrokový průvodce

Jednostránkový formulář nahraď průvodcem. Důvod: volba typu nemovitosti mění pole a dlouhý formulář působí nepřehledně.

Kroky:
1. **Typ nemovitosti** — byt / rodinný dům, výběr velkými kartami.
2. **Nemovitost** — označení podle typu (byt: číslo jednotky + podíl na společných částech; dům: číslo popisné + související pozemky), adresa, parcelní číslo, číslo LV, katastrální území, obec. Nové pole: **Vlastnictví** — výlučné / společné jmění manželů / podílové spoluvlastnictví (údaj z listu vlastnictví).
3. **Podmínky** — kupní cena + měna (CZK/EUR), záloha + měna, lhůta pro úhradu.
4. **Strany** — e-mail prodávajícího, e-mail kupujícího. U Escro admina navíc výběr advokáta (stávající chování).
5. **Souhrn** — rekapitulace všech údajů, možnost skočit zpět na krok a upravit, primární akce „Založit případ a vygenerovat linky“.

Pravidla průvodce:
- Indikátor postupu nahoře („Krok 2 z 5 — Nemovitost“).
- Tlačítka Zpět / Pokračovat; validace kroku před pokračováním; návrat zpět neztrácí data.
- Povinná pole označena předem (hvězdička nebo poznámka u kroku).
- Částky se formátují při psaní (8 250 000), měna u pole.
- Lhůta pro úhradu jako datum (date input), ne volný text.
- Stejný e-mail pro obě strany: varování v kroku Strany, ne tvrdá chyba (může jít o záměr).
- Po založení rekapitulace případu + linky s tlačítky Kopírovat a jasnou větou, že linky advokát posílá stranám sám (e-mailové pozvánky jsou mimo rozsah), včetně platnosti linků.

## Detail případu

- **Kopírování linku i v detailu**, ne jen po založení. Pokud link z bezpečnostních důvodů nelze znovu zobrazit (uložený jen hash), musí to UI říct explicitně a nabídnout „Vygenerovat nový link“ jako primární akci.
- **„Zrušit odkaz“** vyžaduje potvrzovací dialog s důsledkem („Strana se přes tento odkaz už nedostane k formuláři“) a po akci viditelnou zpětnou vazbu (stav se změní, toast/zpráva). Destruktivní akce vizuálně odlišená.
- Když je vlastnictví **SJM** a prodávající strana ve formuláři neuvede manžela/manželku, detail to zvýrazní jako nesrovnalost (kontrola se projeví až po specu 03, pole vlastnictví ale zakládej už teď).

## Seznam případů

- Stavy barevně odlišené badge (každý stav vlastní varianta, ne všechny šedé).
- Počty případů u filtrů.
- Klikací celý řádek, ne jen adresa.
- Stav stran čitelnější než malý šedý text v závorce.

## Vzhled a drobnosti

- Jedna akcentní barva značky + logo/název v hlavičce; zbytek neutrální podle UI/UX pravidel v AGENTS.md.
- Hlavička admina: opravit duplicitní „Escro admin · Escro admin“ (jméno · role, u admina jen role nebo jméno).
- Přihlašovací stránka: krátká věta, pro koho administrace je; po odhlášení zpráva „Byli jste odhlášeni“.
- Popisky linků lidsky: „Odkaz pro prodávajícího“ / „Odkaz pro kupujícího“, ne „Odkaz pro: prodávající“.

## Mimo rozsah této úpravy
- Vyhledávání, řazení a stránkování seznamu (až při reálném počtu případů; zmínit v dalším kroku).
- E-mailové pozvánky, zapomenuté heslo, správa uživatelů.

## Hotovo, když
- [x] Případ jde založit průvodcem o 5 krocích včetně souhrnu; návrat zpět neztrácí data.
- [x] Vlastnictví se ukládá a zobrazuje v detailu.
- [x] Link jde získat i z detailu případu (kopie, nebo explicitní regenerace s vysvětlením).
- [x] Zrušení linku má potvrzení a viditelnou zpětnou vazbu.
- [x] Stavy v seznamu jsou barevně odlišené, filtry mají počty, řádek je klikací.
- [x] Ověřeno na nasazené Vercel URL jako advokát i Escro admin.
