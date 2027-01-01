# Spec — Scaffold, databáze, deploy

## Cíl
Prázdná, ale nasazená aplikace s databází a demo daty. Deploy je tím ověřený od prvního kroku.

## Rozsah
- Next.js (App Router, TypeScript, Tailwind CSS) + shadcn/ui základ.
- Postgres přes Drizzle ORM; schéma podle `docs/03-architecture.md` (`users`, `cases`, `parties`, `audit_log`).
- Seed: dva demo uživatelé (advokát, Escro admin) a jeden demo případ.
- Úvodní stránka s názvem aplikace a odkazem na admin login (zatím bez funkčního loginu).
- Deploy na Vercel, proměnná `DATABASE_URL`, migrace aplikované na produkční databázi.
- `.env.example` bez secretů, README příkazy fungují.

## Mimo rozsah
- Admin login a oprávnění (spec 02).
- Formulář strany, RÚIAN, jakákoli obchodní logika.
- Vizuální design nad rámec základního layoutu.

## Hotovo, když
- [x] `npm run dev` běží lokálně a úvodní stránka se zobrazí.
- [x] `npm run db:push` a `npm run db:seed` projdou lokálně i proti produkční databázi.
- [x] Aplikace je nasazená na veřejné Vercel URL a stránka se načte.
- [x] Demo uživatelé a případ jsou v produkční databázi (ověřeno dotazem nebo Drizzle Studio).
- [x] `npm run build` projde bez chyb a varování o typech.
