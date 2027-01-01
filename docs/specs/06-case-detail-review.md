# Spec — Detail případu a kontrola údajů

## Cíl
Advokát v detailu případu vidí vyplněné údaje obou stran, nesrovnalosti a chybějící věci, a může případ označit jako zkontrolovaný. Bez toho formulář stran nemá pro advokáta výstup — tohle je největší mezera současné verze (UX revize 31. 12. 2026).

## Rozsah

### Zobrazení údajů stran
- Detail případu má sekce **Prodávající** a **Kupující** vedle sebe (na mobilu pod sebou), každá se stavem strany (nevyplněno / rozpracováno / odesláno + čas).
- U odeslané strany všechny vyplněné údaje: typ osoby, jméno/název, datum narození / IČO, adresa (s příznakem ověřeno z RÚIAN / neověřeno), e-mail, telefon, manžel/ka ze SJM, číslo účtu, odpovědi na právní vady a PENB (prodávající), financování a datum složení (kupující).
- Nahlášená nesrovnalost („Něco nesouhlasí“) zvýrazněná nahoře v sekci strany.
- Údaje jen pro čtení; editace advokátem je mimo rozsah (opravy řeší strana přes nový odkaz, nebo advokát mimo aplikaci).

### Kontroly a zvýraznění
Aplikace v detailu upozorní na:
- vlastnictví **SJM** u nemovitosti, ale prodávající neuvedl manžela/manželku,
- datum složení peněz kupujícího **po lhůtě** z podmínek,
- právní vadu označenou „ano“ (zástava, exekuce, věcné břemeno, nájem),
- chybějící PENB,
- neověřenou adresu (ruční zadání bez RÚIAN),
- nahlášenou nesrovnalost od strany.
Upozornění jsou informativní, neblokují označení jako zkontrolováno — rozhoduje advokát.

### Označení jako zkontrolováno
- Akce „Označit jako zkontrolováno“ dostupná, když obě strany odeslaly; s potvrzením a záznamem do audit logu (kdo, kdy).
- Po označení stav „Zkontrolováno“, akce se skryje; historii změn to ukáže.

### Opravy z UX revize formuláře (součást tohoto specu)
- **Datum složení po lhůtě:** ve formuláři kupujícího varování při výběru data po lhůtě z podmínek (ne tvrdá chyba).
- **Validace čísla účtu konzistentně:** krátká i jinak neplatná čísla odmítat stejnou hláškou; český formát i IBAN, kontrolní součet vždy.
- **Předvyplnění e-mailu strany** z e-mailu zadaného advokátem při založení případu (strana ho může změnit).
- **Manžel/ka:** volba „stejné bydliště jako já“; e-mail a telefon manžela/manželky nepovinné.
- **Potvrzení po odeslání:** čas odeslání; text bez rodového oslovení advokáta („Údaje jsme odeslali vašemu advokátovi.“).

## Mimo rozsah
- Editace údajů stran advokátem, poznámky, dokumenty.
- Export údajů (PDF/JSON) — kandidát na další krok, zmínit v zadání.
- Generování smlouvy.

## Hotovo, když
- [x] V detailu jsou vidět všechny údaje obou stran včetně SJM, účtů a právních vad.
- [x] Kontroly výše se zobrazují u příslušných případů a neblokují kontrolu.
- [x] Případ jde označit jako zkontrolovaný, záznam je v historii změn.
- [x] Opravy validace (datum po lhůtě, číslo účtu, předvyplnění e-mailu, SJM bydliště) fungují ve formuláři.
- [x] Escro admin vidí detail stejně, ale bez akce označení jako zkontrolováno u cizího případu (nebo s jasným upozorněním, že zasahuje do cizího případu).
- [x] Ověřeno na nasazené Vercel URL na případu vyplněném oběma stranami.
