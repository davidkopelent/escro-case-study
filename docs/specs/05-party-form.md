# Spec — Formulář pro smluvní strany

## Cíl
Prodávající a kupující přes link od advokáta vyplní a odešlou údaje pro smlouvu. Strany jsou laici, vyplňují to jednou v životě, často na mobilu. Jednoduchost a srozumitelnost mají přednost před úplností — co strana neví, doplní advokát.

## Přístup přes link
- Veřejná stránka `/formular/[token]`; token se ověřuje proti hashi v databázi, expirace 14 dní.
- Stavy linku mají vlastní obrazovky česky a s pokynem, co dál:
  - neplatný / revokovaný link,
  - expirovaný link („Požádejte advokáta o nový odkaz“),
  - už odeslaný formulář (zobrazí potvrzení, ne prázdný formulář).
- Strana vidí jen svůj formulář a předvyplněné údaje případu; nikdy údaje druhé strany.

## Kroky formuláře
Indikátor postupu, tlačítka Zpět / Pokračovat, validace kroku, návrat zpět neztrácí data. Průběžné ukládání draftu na server (viditelný stav „Uloženo“), návrat přes stejný link pokračuje tam, kde strana skončila.

1. **Úvod a potvrzení údajů** — co formulář je, kdo ho posílá (advokát), jak dlouho vyplnění zabere (cca 10 minut). Předvyplněná nemovitost a dohodnuté podmínky k potvrzení; když něco nesedí, pole „Něco nesouhlasí“ s volným textem pro advokáta (formulář jde odeslat i s nesrovnalostí).
2. **Kdo jste** — typ osoby: fyzická / právnická.
   - FO: jméno, příjmení, datum narození, adresa trvalého bydliště, e-mail, telefon.
   - PO: název, IČO, sídlo, oprávněná osoba (jméno, funkce), e-mail, telefon.
   - Adresa v tomto kroku jako ruční pole; RÚIAN autocomplete je spec 04.
3. **Manžel/ka (SJM)** — otázka podle role („Kupujete nemovitost do společného jmění manželů?“ / „Je nemovitost ve společném jmění manželů?“). Při ano: jméno, příjmení, datum narození, adresa, e-mail, telefon manžela/manželky. U právnické osoby se krok přeskočí.
4. **Údaje podle role**
   - Prodávající: číslo účtu pro výplatu z úschovy; prohlášení o právních vadách jako strukturované odpovědi ano/ne (zástavní právo / hypotéka, věcná břemena, exekuce, nájemní vztahy) s volitelnou poznámkou; potvrzení existence PENB; navrhované datum předání.
   - Kupující: způsob financování (vlastní prostředky / hypotéka / kombinace); číslo účtu pro případné vrácení; datum složení peněz do úschovy.
5. **Souhrn a odeslání** — rekapitulace všech údajů, možnost skočit zpět a upravit, souhlas se zpracováním údajů pro účely smlouvy (checkbox), primární akce „Odeslat údaje advokátovi“.

Po odeslání: potvrzení s informací, co se stane dál („Advokát údaje zkontroluje a ozve se vám“), stav případu se přepočítá; po odeslání oběma stranami „Vyplněno oběma stranami“.

## Validace
- Sdílené Zod schéma klient + server; server validuje vždy znovu.
- IČO: 8 číslic + kontrolní součet. Datum narození: platné datum, plnoletost. E-mail a telefon: formát. Číslo účtu: český formát včetně kontrolního součtu (mod 11), IBAN přijmout také.
- Chybové hlášky konkrétní a česky („IČO musí mít 8 číslic“), u pole, ne jen nahoře.
- Povinná pole označená předem; volitelná označena „nepovinné“.

## Záměrně nesbíráme
- Rodné číslo (doplní advokát při AML identifikaci z dokladu).
- Kopie dokladů totožnosti.

## Mimo rozsah
- RÚIAN autocomplete adres (spec 04) — adresní pole ale navrhni tak, aby šlo autocomplete doplnit bez přestavby kroku.
- E-mailové pozvánky a připomínky.
- Zobrazení vyplněných údajů v adminu nad rámec stavu strany (detail a kontrola je spec 05); data se ukládají do `parties.data` včetně vnořeného `spouse`.

## Hotovo, když
- [x] Obě role (prodávající i kupující) projdou formulářem na mobilu i desktopu a odešlou ho.
- [x] FO i PO varianta, SJM ano i ne; u PO se krok SJM přeskočí.
- [x] Draft se ukládá a návrat přes link pokračuje v rozpracovaném formuláři.
- [x] Neplatný, expirovaný, revokovaný a už odeslaný link mají vlastní srozumitelné obrazovky.
- [x] Duplicitní odeslání se odmítne; strana nevidí údaje druhé strany.
- [x] Validace chytá špatné IČO, účet i datum narození, hlášky jsou konkrétní a česky.
- [x] Stav případu se po odeslání oběma stranami přepne na „Vyplněno oběma stranami“.
- [x] Ověřeno na nasazené Vercel URL.
