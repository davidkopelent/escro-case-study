# Spec — Detail případu: přestrukturování

Současná verze je řada stejně velkých karet, takže všechno vypadá stejně důležité. Advokát sem chodí hlavně zjistit stav případu a co má udělat dál.

## Struktura stránky shora dolů
1. Nadpis (adresa) + badge stavu. Podnadpis: typ nemovitosti a datum založení. Jméno advokáta v podnadpisu zobrazuj jen Escro adminovi, advokátovi ne.
2. Akční pruh: jedna věta s dalším krokem podle stavu případu + primární tlačítko. Např. založeno bez odkazů: „Další krok: vygenerujte odkazy a pošlete je stranám.“ + tlačítko „Vygenerovat odkazy pro obě strany“ (vygeneruje oba najednou). Čeká na strany: informace, na koho se čeká. Vyplněno oběma stranami: tlačítko „Označit jako zkontrolováno“.
3. Upozornění z kontrol (SJM bez manžela/manželky, datum složení po lhůtě, právní vada, chybějící PENB, neověřená adresa, nahlášená nesrovnalost) hned pod akčním pruhem, aby byla vidět bez scrollování. Když žádná nejsou, sekci nezobrazuj.
4. Sekce Strany: karty Prodávající a Kupující vedle sebe. Každá kompaktně: nadpis + badge stavu, e-mail a jedna akce podle stavu (vygenerovat odkaz / zkopírovat odkaz / zrušit odkaz). Odstraň duplicitní věty typu „Strana zatím formulář nevyplnila“ + „Strana zatím nemá platný odkaz“ — stačí stav v badge a akce. Po odeslání formuláře karta obsahuje všechny vyplněné údaje strany.
5. Kompaktní souhrn nemovitosti a podmínek: adresa, cena, záloha a lhůta v jedné malé kartě; plné údaje (jednotka, podíl, parcela, LV, k. ú., obec, vlastnictví, způsob úhrady, typ úschovy) v rozbalovací sekci „Detail nemovitosti a podmínek“.
6. Historie změn na konci.

Barvy a komponenty podle design tokenů, české texty.

## Ověření
- [x] Na nasazené verzi ve stavech založeno, čeká na strany, vyplněno oběma stranami, zkontrolováno.
- [x] Jako advokát i Escro admin, desktop i mobil.
