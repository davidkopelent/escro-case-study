# 02 — Technická specifikace

## Základní uživatelská flow
- Advokát vytvoří případ: typ nemovitosti (byt / dům), její označení (adresa ověřená přes RÚIAN, parcelní číslo, katastrální území, číslo listu vlastnictví, vlastnictví podle LV — výlučné / SJM / podílové spoluvlastnictví, u bytu číslo jednotky a spoluvlastnický podíl), dohodnuté podmínky (kupní cena a měna CZK/EUR, záloha, lhůta pro úhradu, způsob úhrady a úschova) a e-maily obou stran.
- Systém vygeneruje unikátní link pro každou stranu.
- Advokát linky pošle smluvním stranám. V MVP linky kopíruje z administrace, odesílání e-mailem z aplikace je další krok.
- Každá strana přes link vyplní formulář: údaje o sobě (identifikace, kontakt, bankovní účet), případně údaje manžela/manželky při společném jmění, potvrzení předvyplněných údajů o nemovitosti a podmínkách a doplňující otázky podle role (prodávající: prohlášení o právních vadách, termín předání; kupující: způsob financování, termín složení peněz do úschovy). Formulář se průběžně ukládá a odesílá jedním tlačítkem.
- Advokát v administraci vidí údaje obou stran vedle sebe, nesrovnalosti a neověřené adresy zvýrazněné. Údaje může upravit a případ označit jako zkontrolovaný.
- Escro admin vidí všechny případy a jejich stavy, obsah nemění.

## Stavy případu
`založeno → čeká na strany → vyplněno oběma stranami → zkontrolováno` (+ `zrušeno`).
Stav se odvozuje z vyplnění stran; na `zkontrolováno` ho ručně přepíná advokát. U každé strany se zvlášť eviduje: link vygenerován, formulář rozepsán, odesláno.

## Obrazovky
- Admin: přihlášení, seznam případů (stav, strany, advokát, datum, filtr podle stavu), založení případu, detail případu, nápověda „Jak to funguje“ (`/admin/jak-to-funguje`: pět kroků flow a časté otázky, odkaz z hlavičky a z prázdného seznamu).
- Strana: formulář (po krocích), potvrzení odeslání, samostatné stránky pro neplatný, zrušený a expirovaný link.

## Formulář strany
Podrobně `docs/specs/05-party-form.md`. Kroky: 1) úvod a potvrzení nemovitosti a podmínek (případně „Něco nesouhlasí“ s popisem), 2) kdo jste (FO / PO), 3) manžel/ka — SJM (u PO se přeskočí), 4) údaje podle role, 5) souhrn, souhlas se zpracováním a odeslání. Průběžné ukládání na server se stavem „Uloženo“, návrat přes stejný link pokračuje prvním nedokončeným krokem. Validace po opuštění pole, chybové hlášky česky a konkrétně u pole. U polí, kde nemusí být jasné proč, krátká nápověda „Proč to potřebujeme“. Povinná jsou všechna pole kromě označených „nepovinné“.

### Obě strany
- Typ osoby (fyzická / právnická) — přepínač mění další pole.
- FO: jméno a příjmení, datum narození, adresa trvalého pobytu (RÚIAN autocomplete).
- PO: název, IČO, sídlo (RÚIAN autocomplete), osoba oprávněná jednat (jméno, funkce).
- E-mail, telefon.
- Bankovní účet (prodávající pro výplatu z úschovy, kupující pro vrácení při neuskutečnění převodu), validace formátu.
- Potvrzení předvyplněných údajů o nemovitosti a podmínkách, případně poznámka k nesrovnalosti.

### Společné jmění manželů
Formulář obou stran obsahuje otázku na společné jmění manželů — u kupujícího „Kupujete nemovitost do společného jmění manželů?“, u prodávajícího „Je nemovitost ve společném jmění manželů?“. Při odpovědi ano se zobrazí identifikační pole pro manžela/manželku (jméno a příjmení, datum narození, adresa trvalého pobytu přes RÚIAN s volbou „stejné bydliště jako já“, nepovinně e-mail a telefon). Ostatní údaje (bankovní účet, doplňující otázky) se nezdvojují. V administraci se manžel/manželka zobrazí jako druhá osoba u téže strany. Datově jde o vnořený objekt `spouse` v datech strany.

### Prodávající navíc
- Prohlášení o právních vadách — ano/ne u zástavního práva (hypotéky), věcných břemen, exekuce a nájmu, s nepovinnou poznámkou.
- PENB: potvrzení, že průkaz energetické náročnosti existuje.
- Navrhovaný termín předání nemovitosti.

### Kupující navíc
- Způsob financování (vlastní zdroje / hypotéka / kombinace).
- Termín složení peněz do úschovy (datum po lhůtě z podmínek je povolené, formulář na to upozorní).

### Validace
Povinná pole podle typu osoby a role; IČO 8 číslic s kontrolním součtem; bankovní účet ve formátu českého účtu (předčíslí-číslo/kód banky) s validací modulo 11, případně IBAN (mod 97); e-mail a telefon formát; datum narození platné a strana plnoletá; termín předání a složení do úschovy ne v minulosti. Server validuje stejně jako klient (sdílené Zod schéma).

## Administrace
- Seznam případů: nemovitost (adresa a typ), stav, stav prodávajícího a kupujícího (Čeká / Rozpracováno / Odesláno, bez e-mailů), kupní cena s měnou, advokát (jen pro Escro admina), datum založení; filtr podle stavu s počty, celá řádka vede na detail.
- Založení případu: typ a označení nemovitosti (adresa přes RÚIAN), podmínky, e-maily stran; po založení zobrazení linků ke zkopírování, možnost link revokovat a vygenerovat nový.
- Detail případu (`docs/specs/06-case-detail-review.md`, struktura podle `docs/specs/08-case-detail-restructure.md`): nadpis se stavem (Escro admin navíc vidí štítek „Admin pohled — případ advokáta …“, `docs/specs/10-e2e-fixes.md`), akční pruh s dalším krokem podle stavu a jednou primární akcí (vygenerovat odkazy pro strany bez odkazu najednou / označit jako zkontrolováno), pod ním upozornění; údaje obou stran vedle sebe (včetně manžela/manželky) se stavem strany (čeká / rozpracováno / odesláno + čas) a jednou akcí s odkazem; kompaktní souhrn nemovitosti a podmínek s rozbalovacím detailem; seznam „Ke kontrole“ (nesrovnalost od strany, SJM bez manžela/manželky, složení po lhůtě, právní vady, chybějící PENB, neověřené adresy), označení případu jako zkontrolovaného advokátem případu, otevření formuláře strany k opravě přes nový odkaz, audit log změn (kdo, kdy, co). Údaje stran jsou v adminu jen pro čtení.

## Role a oprávnění
| Akce | Advokát | Escro admin |
|---|---|---|
| Vidět případy | jen svoje | všechny |
| Založit případ, generovat linky | ano | ano (přiřadí advokáta) |
| Upravit údaje stran a nemovitosti | ano | ne |
| Označit případ jako zkontrolovaný | ano | ne |
| Audit log | svoje případy | všechny |

Oprávnění se vynucují na serveru. Rodné číslo se ve formuláři nesbírá (viz zadání); pokud se v budoucnu sbírat bude, v administraci se maskuje.

## RÚIAN integrace
Adresy se ověřují přes veřejnou službu ČÚZK GeocodeSOE suggest nad adresními místy, volanou přes backend proxy s cache a timeoutem. Autocomplete od 3 znaků, debounce 300 ms. Ukládá se kód adresního místa (`magicKey`), snapshot textu adresy a čas ověření. Když RÚIAN adresu nenajde nebo služba neodpovídá, formulář povolí ruční zadání a adresa se v administraci označí jako neověřená. Veřejná data RÚIAN mají informativní charakter, adresu nakonec kontroluje advokát.

## Chybové stavy
- Neplatný, zrušený a expirovaný link (`docs/specs/09-error-states-and-final-polish.md`): tři rozlišitelné stránky s dalším krokem; u zrušeného a expirovaného i jméno a e-mail advokáta. Žádná data případu se nezobrazí. Zrušený případ se straně ukáže jako zrušený odkaz.
- Duplicitní odeslání formuláře: druhé odeslání se odmítne, strana vidí potvrzení prvního.
- Odeslaný formulář nelze přes link znovu upravit; úpravy dělá advokát v administraci (audit log).
- RÚIAN bez výsledku nebo výpadek: ruční zadání adresy s příznakem neověřeno.
- Přístup advokáta k cizímu případu: 404, jako by případ neexistoval.
- Zrušený případ: linky přestanou fungovat.
- Neexistující stránka (404) a chyba serveru (500): vlastní české stránky ve stylu aplikace s dalším krokem; v adminu s hlavičkou administrace. Bez technických detailů.
- Vypršelé přihlášení: přesměrování na přihlášení se zprávou „Vaše přihlášení vypršelo“ (i při akci na stránce).
- Selhání průběžného ukládání: indikátor „Uložení se nezdařilo — zkontrolujte připojení“, automatické opakování (3 s, pak delší intervaly do 30 s, hned po obnovení připojení); hodnoty zůstávají ve stránce.
- Selhání odeslání nebo založení případu: uživatel zůstane na souhrnu s vyplněnými daty a hláškou; dvojklik neodešle dvakrát.
- Načítání seznamu, detailu a formuláře: skeleton ve tvaru obrazovky.
