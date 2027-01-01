# Escro case study

## Demo
- URL: https://escro-case-study.vercel.app
- Advokát: `advokat@example.com` / `escro-demo`
- Druhý advokát: `advokat2@example.com` / `escro-demo` (na ukázku, že advokát nevidí cizí případy)
- Escro admin: `admin@example.com` / `escro-demo`

Administrace je na `/admin`. Každý advokát má v demu jeden případ, Escro admin vidí oba. Nový případ založíte v administraci; odkazy pro strany se zobrazí hned po založení ke zkopírování. Z bezpečnostních důvodů se ukazují jen jednou — když se ztratí, v detailu případu ho zrušíte a vygenerujete nový.

Jednoduchá webová aplikace pro sběr údajů smluvních stran (kupujícího a prodávajícího) do kupní smlouvy v realitní transakci, s administračním prostředím pro advokáta a Escro admina a ověřením adres přes RÚIAN.

Dokumentace je česky, protože produkt i zadání jsou české; kód a názvy souborů anglicky.

## Dokumentace
- [01 — Assignment](docs/01-assignment.md) — zadání, předpoklady, rozsah
- [02 — Technical Specification](docs/02-technical-specification.md) — tok, obrazovky, pole, validace
- [03 — Architecture](docs/03-architecture.md) — stack, datový model, integrace
- [04 — Decisions](docs/04-decisions.md) — rozhodnutí a jejich důvody
- [05 — Testing](docs/05-testing.md) — otestované scénáře

## Lokální spuštění
Potřeba Node.js 20+ a Docker (nebo vlastní Postgres, pak stačí upravit `DATABASE_URL`).

```bash
npm install
cp .env.example .env   # výchozí DATABASE_URL míří na lokální Docker Postgres
npm run db:up          # spustí Postgres v Dockeru
npm run db:push        # aplikuje schéma
npm run db:seed        # demo uživatelé a případ (lze spouštět opakovaně)
npm run dev            # http://localhost:3000
```

Další příkazy: `npm run build`, `npm run lint`, `npm run db:studio` (prohlížení dat v Drizzle Studio).

### Nasazení
Vercel projekt `escro-case-study`, databáze Neon (region `fra1`) připojená přes Vercel Marketplace; `DATABASE_URL` je nastavená pro prostředí Production a Preview. Lokální vývoj používá Docker Postgres z `.env`.

```bash
npx vercel deploy --prod
```

Schéma a seed proti produkci se spustí s connection stringem ze shellu, který má přednost před `.env` (pro DDL je vhodnější `DATABASE_URL_UNPOOLED` z Vercel projektu):

```bash
DATABASE_URL="postgresql://…" npm run db:push
DATABASE_URL="postgresql://…" npm run db:seed
```

## Stack
Next.js (App Router), TypeScript, Tailwind CSS, Postgres přes Drizzle ORM, Zod, deploy na Vercel.
