# Spec — Admin login a případy

## Cíl
Přihlášený advokát založí případ a získá linky pro obě strany; Escro admin vidí všechny případy. Oprávnění platí na serveru, ne jen v UI.

## Rozsah
- Přihlášení e-mailem a heslem podle `docs/03-architecture.md`: hesla hashovaná (bcrypt), session cookie (httpOnly), odhlášení. Žádné NextAuth (viz `docs/04-decisions.md`).
- Nepřihlášený přístup do adminu přesměruje na login; chybné heslo zobrazí obecnou českou chybu bez prozrazení, zda e-mail existuje.
- Seznam případů: stav, typ a adresa nemovitosti, strany, advokát, datum založení; filtr podle stavu. Prázdný stav s pokynem založit první případ.
- Založení případu advokátem: typ nemovitosti (byt / dům), její označení, dohodnuté podmínky včetně kupní ceny a měny (CZK / EUR) a e-maily obou stran. Adresa se zatím zadává ručně jako text — RÚIAN autocomplete je spec 04.
- Escro admin při založení navíc přiřadí advokáta; obsah případu ale neupravuje.
- Po založení se vygeneruje unikátní link pro každou stranu (`/formular/[token]`, token 32 náhodných bajtů, v databázi jen SHA-256 hash, expirace 14 dní). Linky jdou zkopírovat, revokovat a vygenerovat znovu; starý token po regeneraci neplatí.
- Role na serveru: `lawyer` vidí a zakládá jen svoje případy, přístup k cizímu případu vrací 404; `escro_admin` vidí všechny.
- Založení případu a vygenerování/revokace linku se zapíšou do `audit_log` (kdo, kdy, co).
- Validace sdíleným Zod schématem na klientovi i serveru, chybové hlášky česky a konkrétně.

## Mimo rozsah
- Formulář strany za linkem (spec 03) — link zatím vede na stránku, která jen ověří token.
- RÚIAN autocomplete a ověření adresy (spec 04).
- Detail případu s údaji stran, editace a označení jako zkontrolováno (spec 05).
- Odesílání pozvánek e-mailem — linky kopíruje advokát.

## Hotovo, když
- [x] Oba demo účty se přihlásí i odhlásí; nepřihlášený přístup do adminu přesměruje na login.
- [x] Advokát založí případ, vidí ho v seznamu a zkopíruje linky obou stran.
- [x] V databázi je jen hash tokenu, ne token samotný; po revokaci/regeneraci starý link nefunguje.
- [x] Escro admin vidí všechny případy, advokát jen svoje; cizí případ vrací 404 i při přímém zadání URL.
- [x] Filtr podle stavu funguje a prázdný seznam ukazuje pokyn, co dál.
- [x] Založení případu a práce s linky jsou v `audit_log`.
- [x] `npm run build` projde a vše výše je ověřeno na nasazené Vercel URL, ne jen lokálně.
