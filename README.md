# Escro case study

Jednoduchá webová aplikace pro sběr údajů smluvních stran (kupujícího a prodávajícího) do kupní smlouvy v realitní transakci, s administračním prostředím pro advokáta a Escro admina a ověřením adres přes RÚIAN.

Dokumentace je česky, protože produkt i zadání jsou české; kód a názvy souborů anglicky.

## Demo
- URL: [doplnit po nasazení]
- Advokát: [e-mail] / [heslo]
- Escro admin: [e-mail] / [heslo]

V demu je předvyplněný jeden případ; nový případ založíte v administraci a linky pro strany zkopírujete z detailu případu.

## Dokumentace
- [01 — Assignment](docs/01-assignment.md) — zadání, předpoklady, rozsah
- [02 — Technical Specification](docs/02-technical-specification.md) — tok, obrazovky, pole, validace
- [03 — Architecture](docs/03-architecture.md) — stack, datový model, integrace
- [04 — Decisions](docs/04-decisions.md) — rozhodnutí a jejich důvody
- [05 — Testing](docs/05-testing.md) — otestované scénáře

## Lokální spuštění
```bash
npm install
cp .env.example .env   # doplnit DATABASE_URL
npm run db:push
npm run db:seed
npm run dev
```

## Stack
Next.js (App Router), TypeScript, Tailwind CSS, Postgres přes Drizzle ORM, Zod, deploy na Vercel.
