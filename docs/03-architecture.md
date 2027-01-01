# 03 — Architektura

## Přehled
Jedna Next.js aplikace (frontend i API), Postgres databáze, deploy na Vercel. Žádné další služby kromě veřejné RÚIAN služby ČÚZK.

```
Strany (link) ──┐
                ├── Next.js aplikace ── Postgres
Admin (login) ──┘        │
                         └── proxy ── ČÚZK RÚIAN (GeocodeSOE suggest)
```

## Stack
- Next.js (App Router), TypeScript, Tailwind CSS
- Postgres (Neon / Vercel Postgres), Drizzle ORM
- Zod pro validaci (sdílená schémata klient/server)
- Session cookie pro admin login, hesla hashovaná (bcrypt)

## Datový model
- `users`: `id`, `email`, `password_hash`, `name`, `role` (`lawyer` | `escro_admin`)
- `cases`: `id`, `lawyer_id`, `status` (`created` | `waiting_parties` | `filled` | `reviewed` | `cancelled`), `property_type` (`flat` | `house`), `property` JSONB (označení nemovitosti, adresa vč. kódu RÚIAN a příznaku ověření, vlastnictví `sole` | `community_property` | `co_ownership`), `terms` JSONB (kupní cena a měna, záloha, lhůta pro úhradu jako datum, způsob úhrady, typ úschovy), `created_at`, `updated_at`
- `parties`: `id`, `case_id`, `side` (`seller` | `buyer`), `email`, `token_hash`, `token_expires_at`, `token_revoked_at` (čas zrušení linku advokátem; hash zůstává, aby strana viděla „zrušený“ místo „neplatný“), `submitted_at`, `data` JSONB (odeslané údaje vč. vnořeného `spouse`, tvar `PartyData` v `src/lib/validation/party.ts`), `draft` JSONB (rozpracované hodnoty formuláře, po odeslání `null`; při otevření formuláře k opravě se do něj vrátí odeslané hodnoty)
- `audit_log`: `id`, `case_id`, `user_id`, `action`, `detail` JSONB, `created_at`
- `sessions`: `id`, `user_id`, `token_hash`, `expires_at`, `created_at` — přihlášení do adminu (v cookie náhodný token, v DB jen SHA-256 hash)

Poznámky:
- Typ a označení nemovitosti patří na `cases`, ne na strany — určuje je advokát při založení.
- Údaje stran v JSONB, protože se liší podle typu osoby a role; klíčové sloupce (stav, strana, odeslání) jsou strukturované pro dotazy v administraci.
- Stav případu se odvozuje z `submitted_at` obou stran: po odeslání druhé strany se případ v téže transakci přepne na `filled` (řádek případu je zamčený, aby souběžná odeslání nepřehlédla změnu). `reviewed` a `cancelled` nastavuje advokát ručně.

## Přístup stran (linky)
- Token: náhodných 32 bajtů, v URL jako `/formular/[token]`; v databázi jen SHA-256 hash.
- Expirace 14 dní, advokát může link revokovat a vygenerovat nový.
- Po odeslání formuláře je link jen pro zobrazení potvrzení, ne pro úpravy. Odeslání je podmíněný update (`submitted_at is null`), druhé odeslání se odmítne a strana vidí potvrzení.
- Neplatný, expirovaný nebo zrušený link (a link zrušeného případu) vrací vlastní obrazovku bez dat případu.
- Každá serverová akce formuláře (uložení draftu, odeslání) ověřuje token znovu; strana čte jen svůj řádek `parties` a údaje případu, nikdy druhou stranu.

## Admin a oprávnění
- Přihlášení e-mailem a heslem, session cookie (httpOnly) se session v tabulce `sessions`, platnost 12 h; seed demo účtů (dva advokáti, Escro admin).
- Role `lawyer`: jen vlastní případy, plná editace. Role `escro_admin`: všechny případy, bez editace obsahu.
- Oprávnění se ověřují na serveru u každého požadavku; cizí případ vrací 404.
- V produkci by přihlášení nahradilo SSO a dvoufaktorové ověření; pro case study stačí jednoduchý login, aby byl kód čitelný.

## RÚIAN integrace
- Endpoint proxy `GET /api/ruian/suggest?text=...` (`src/app/api/ruian/suggest/route.ts`, veřejný kvůli formuláři strany) volá ČÚZK GeocodeSOE suggest nad adresními místy a vrací `{ suggestions: [{ label, code }] }` (max. 8, jen typ `AdresniMisto`). Dotaz 3–120 znaků, jinak 400; výpadek ČÚZK → 502.
- Timeout 3 s; cache 24 h v paměti instance (`src/lib/ruian.ts`) a `Cache-Control: s-maxage=86400` pro CDN Vercelu. Chybové odpovědi se necachují.
- Komponenta `AddressAutocomplete` (ARIA combobox) se používá pro adresu nemovitosti v průvodci založením a pro trvalé bydliště, sídlo a adresu manžela/manželky ve formuláři strany. Návrhy od 3 znaků, debounce 300 ms, šipky + Enter, Esc.
- Ukládá se kód adresního místa, snapshot textu adresy, čas výběru (`verifiedAt`) a příznak `verified`. Kód z prohlížeče je jen tvrzení: server ho před uložením ověří dotazem na RÚIAN s textem adresy (kód se musí vrátit pro přesně tento text); jinak, nebo při výpadku služby, se adresa uloží jako neověřená.

## Audit
Každá změna údajů, stavu případu a vygenerování/revokace linku se zapisuje do `audit_log` s uživatelem a časem. Akce strany přes link (`party.form_started`, `party.submitted`) a automatická změna stavu (`case.status_changed`) mají `user_id` null; detail obsahuje stranu, nikdy osobní údaje. Advokátovy akce: `case.reviewed` (s počtem upozornění v době kontroly) a `party.reopened` (otevření formuláře k opravě). V detailu případu je audit log viditelný advokátovi i Escro adminovi.

## Nasazení
- Vercel, proměnná `DATABASE_URL`, migrace přes Drizzle.
- Seed: dva demo uživatelé (advokát, Escro admin) a jeden vyplněný demo případ.
- Lokálně: `npm run dev`, databáze přes Docker nebo Neon branch.
