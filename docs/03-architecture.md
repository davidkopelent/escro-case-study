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
- `parties`: `id`, `case_id`, `side` (`seller` | `buyer`), `email`, `token_hash`, `token_expires_at`, `submitted_at`, `data` JSONB (vyplněné údaje vč. vnořeného `spouse`)
- `audit_log`: `id`, `case_id`, `user_id`, `action`, `detail` JSONB, `created_at`
- `sessions`: `id`, `user_id`, `token_hash`, `expires_at`, `created_at` — přihlášení do adminu (v cookie náhodný token, v DB jen SHA-256 hash)

Poznámky:
- Typ a označení nemovitosti patří na `cases`, ne na strany — určuje je advokát při založení.
- Údaje stran v JSONB, protože se liší podle typu osoby a role; klíčové sloupce (stav, strana, odeslání) jsou strukturované pro dotazy v administraci.
- Stav případu se odvozuje z `submitted_at` obou stran; `reviewed` a `cancelled` nastavuje advokát ručně.

## Přístup stran (linky)
- Token: náhodných 32 bajtů, v URL jako `/formular/[token]`; v databázi jen SHA-256 hash.
- Expirace 14 dní, advokát může link revokovat a vygenerovat nový.
- Po odeslání formuláře je link jen pro zobrazení potvrzení, ne pro úpravy.
- Neplatný, expirovaný nebo zrušený link vrací chybovou stránku bez dat případu.

## Admin a oprávnění
- Přihlášení e-mailem a heslem, session cookie (httpOnly) se session v tabulce `sessions`, platnost 12 h; seed demo účtů (dva advokáti, Escro admin).
- Role `lawyer`: jen vlastní případy, plná editace. Role `escro_admin`: všechny případy, bez editace obsahu.
- Oprávnění se ověřují na serveru u každého požadavku; cizí případ vrací 404.
- V produkci by přihlášení nahradilo SSO a dvoufaktorové ověření; pro case study stačí jednoduchý login, aby byl kód čitelný.

## RÚIAN integrace
- Endpoint proxy `GET /api/ruian/suggest?text=...` volá ČÚZK GeocodeSOE suggest nad adresními místy a vrací návrhy adres s kódem adresního místa.
- Cache odpovědí 24 h, timeout 3 s; při chybě nebo prázdném výsledku UI nabídne ruční zadání adresy.
- Ukládá se kód adresního místa, snapshot textu adresy, čas ověření a příznak `verified`.

## Audit
Každá změna údajů, stavu případu a vygenerování/revokace linku se zapisuje do `audit_log` s uživatelem a časem. V detailu případu je audit log viditelný advokátovi i Escro adminovi.

## Nasazení
- Vercel, proměnná `DATABASE_URL`, migrace přes Drizzle.
- Seed: dva demo uživatelé (advokát, Escro admin) a jeden vyplněný demo případ.
- Lokálně: `npm run dev`, databáze přes Docker nebo Neon branch.
