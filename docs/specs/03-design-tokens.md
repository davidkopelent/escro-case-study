# Spec — Design tokeny a vizuální styl

Vizuální styl vychází z veřejného webu Escra (escro-preprod.ntvr.co): klidná zelenošedá paleta, ploché karty, důvěryhodnost místo efektů. Inspirace paletou a stylem, ne kopie loga ani textů.

## Cíl
Aplikace vypadá jako součást Escra, ne jako generická šablona. Všechny barvy jdou přes sémantické tokeny v `globals.css`, komponenty nepoužívají hex hodnoty ani paletové třídy.

## Tokeny (shadcn CSS proměnné)
Přibližné hodnoty podle webu Escra; dolaď odstíny tak, aby kontrast textu splnil WCAG AA.

| Token | Hodnota | Použití |
| --- | --- | --- |
| `--background` | `#F4F5EF` | pozadí stránky (teplá lomená bílá) |
| `--foreground` | `#2F3E3A` | hlavní text a nadpisy (téměř černozelená) |
| `--card` | `#FFFFFF` | karty, tabulky, formuláře |
| `--primary` | `#475C55` | primární tlačítka, aktivní prvky |
| `--primary-foreground` | `#FFFFFF` | text na primárním tlačítku |
| `--secondary` | `#E8EFEA` | zvýrazněné plochy, sekundární tlačítka |
| `--muted` | `#E8EFEA` | tlumené pozadí |
| `--muted-foreground` | `#64748B` | sekundární text, popisky |
| `--accent` | `#5B6F67` | zvýraznění, odkazy, ikony |
| `--border` | `#E1E6E0` | ohraničení karet a dělicí linky |
| `--ring` | `#5B6F67` | focus stavy |
| `--radius` | `0.75rem` (12 px) | zaoblení karet; tlačítka a vstupy ~10 px |

## Stavové badge
Každý stav případu vlastní varianta v duchu palety (světlé pozadí, tmavý text), ne všechny šedé:
- **Založeno** — neutrální šedozelená (`#E8EFEA` / `#475C55`)
- **Čeká na strany** — světle žlutá (`#F5EEDC` / `#7A6420`)
- **Vyplněno oběma stranami** — světle zelená (`#DCE8DD` / `#2F5D3A`), jako štítek „Přijato“ na webu Escra
- **Zkontrolováno** — plná primární (`#475C55` / bílá)
- **Zrušeno** — tlumená šedá, text přeškrtnutý jen v detailu, ne v seznamu

## Komponentová pravidla
- Karty ploché: tenké ohraničení `--border`, zaoblení 12–16 px, prakticky bez stínu.
- Primární tlačítko plné `--primary`, bílý polotučný text, výška ~44–48 px v adminu, ~52 px ve formuláři strany. Sekundární bílé s ohraničením.
- Jedno bezpatkové písmo (Inter nebo Geist), hierarchie velikostí a tučností, ne barvami.
- Ikony jednoduché linkové (lucide), v barvě `--accent`, volitelně v světlém kroužku `--secondary`.
- Hlavička: název „Escro“ + navigace, bez podkladového pruhu; vlastní jednoduchá značka, ne logo Escra.
- Žádné gradienty, fotografie ani dekorativní tvary.

## Rozsah změny
- Přepsat tokeny v `globals.css`, odstranit černo-bílý vzhled a šedé badge.
- Zkontrolovat všechny obrazovky: login, seznam případů, průvodce založením, detail, formulář strany (až vznikne).
- Kontrast ověřit na textu, tlačítkách i badge.

## Hotovo, když
- [x] V komponentách nejsou hex hodnoty ani paletové třídy typu `bg-blue-500`; vše přes tokeny.
- [x] Stavy případů jsou barevně odlišené podle tabulky výše.
- [x] Aplikace vizuálně ladí s webem Escra (paleta, ploché karty, typografie).
- [x] Kontrast splňuje WCAG AA.
- [x] Ověřeno na nasazené Vercel URL.
