# Spec — RÚIAN autocomplete adres

## Cíl
Adresy ve formuláři strany (a při zakládání případu) se vybírají z registru RÚIAN místo ručního psaní. Méně překlepů, jednotný formát, ověřená adresa pro smlouvu. Jediná požadovaná integrace ze zadání.

## Zdroj dat
Veřejná služba ČÚZK GeocodeSOE (suggest nad adresními místy), bez registrace a klíče:
`GET https://ags.cuzk.gov.cz/arcgis/rest/services/RUIAN/MapServer/exts/GeocodeSOE/tables/1/suggest?text={dotaz}&f=json`
Vrací návrhy s textem adresy a `magicKey` = kód adresního místa (ověřeno 30. 12. 2026, např. „Rumunská 22 Praha“ → „Rumunská 22/28, Vinohrady, 12000 Praha 2“, magicKey 1201878).

## Rozsah
- **Backend proxy** (route handler): klient nikdy nevolá ČÚZK přímo. Proxy přidá timeout (cca 3 s), krátkou cache odpovědí a jednotný formát návrhů `{ label, code }`.
- **Autocomplete komponenta** použitá všude, kde se zadává adresa: formulář strany (trvalé bydliště, sídlo PO, adresa manžela/manželky) a založení případu (adresa nemovitosti).
- Chování: návrhy od 3 znaků, debounce cca 300 ms, loading stav, výběr myší i klávesnicí (šipky + Enter), Esc zavírá.
- Po výběru se uloží: text adresy (snapshot), kód adresního místa, čas ověření a příznak `verified: true`.
- **Fallback ruční zadání:** když adresu nelze najít (nová stavba, zahraniční adresa) nebo služba neodpovídá, strana může adresu napsat ručně; uloží se s příznakem `verified: false` a v adminu se zobrazí jako „neověřeno“. Formulář nikdy nesmí zablokovat nedostupnost ČÚZK.
- V detailu případu je u adres vidět, zda jsou ověřené z RÚIAN.

## Mimo rozsah
- Ověřování vlastnictví nebo údajů z katastru (RÚIAN adresu jen identifikuje, vlastnictví prokazuje katastr).
- Našeptávání obcí, parcel nebo katastrálních území.
- Mapové zobrazení.

## Hotovo, když
- [x] Adresa jde vybrat z návrhů ve formuláři strany i při založení případu; uloží se kód + snapshot + příznak ověření.
- [x] Ruční zadání funguje při nenalezené adrese i při výpadku služby (ověřeno simulací chyby proxy).
- [x] Autocomplete je ovladatelný klávesnicí, má loading a prázdný stav („Adresu jsme nenašli — můžete ji zadat ručně“).
- [x] V adminu je vidět ověřená vs. neověřená adresa.
- [x] Ověřeno na nasazené Vercel URL.
