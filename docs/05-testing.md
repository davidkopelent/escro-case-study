# 05 — Testování

## Jak testuju
Každý krok implementace ověřuju ručně v prohlížeči na nasazené verzi, ne jen lokálně. Scénáře níže procházím před odevzdáním celé.

## Šťastná cesta
- [ ] Advokát se přihlásí, založí případ (byt), předvyplní nemovitost a podmínky, vygeneruje linky.
- [ ] Prodávající přes link vyplní formulář včetně SJM a odešle; vidí potvrzení.
- [ ] Kupující přes link vyplní formulář (financování hypotékou) a odešle.
- [ ] Stav případu se po obou odesláních změní na „vyplněno oběma stranami“.
- [ ] Advokát v detailu vidí obě strany vedle sebe, upraví jeden údaj a označí případ jako zkontrolovaný; změna je v audit logu.
- [ ] Escro admin vidí případ v seznamu, ale nemůže upravit obsah.
- [ ] Totéž pro rodinný dům a cenu v EUR.

## Formulář a validace
- [ ] Povinná pole nejdou odeslat prázdná; chybové hlášky jsou česky a u konkrétního pole.
- [ ] Přepnutí FO/PO mění pole a validaci (IČO kontrolní součet).
- [ ] Neplatný bankovní účet (modulo 11) a e-mail se odmítnou.
- [ ] Otázka na SJM zobrazí/skryje pole pro manžela/manželku u obou stran.
- [ ] Rozepsaný formulář se po obnovení stránky obnoví.
- [ ] Potvrzení předvyplněných údajů s poznámkou k nesrovnalosti se advokátovi zobrazí zvýrazněné.

## RÚIAN
- [ ] Autocomplete najde reálnou adresu a uloží kód adresního místa.
- [ ] Adresa, kterou RÚIAN nenajde, jde zadat ručně a v adminu je označená jako neověřená.
- [ ] Při nedostupnosti RÚIAN služby formulář nespadne a nabídne ruční zadání.

## Linky a oprávnění
- [ ] Neplatný, expirovaný a revokovaný link zobrazí chybovou stránku bez dat případu.
- [ ] Duplicitní odeslání formuláře se odmítne.
- [ ] Odeslaný formulář nejde přes link znovu upravit.
- [ ] Advokát nevidí cizí případy (seznam ani přímá URL detailu).
- [ ] Nepřihlášený přístup do adminu přesměruje na login.
- [ ] Zrušený případ: linky přestanou fungovat.

## Výsledek
Datum posledního průchodu: [datum]
Známé nedostatky: [seznam, nebo „žádné“]
