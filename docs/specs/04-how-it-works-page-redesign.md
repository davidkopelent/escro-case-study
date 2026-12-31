# Spec — Stránka „Jak to funguje“: přepracování

Současná verze (pět stejných karet s řádky Vy/Aplikace) je dlouhá a textově duplicitní. Přepracuj ji podle níže; obsah flow se nemění, mění se forma a texty.

## Layout
- Jedna karta s **vertikální časovou osou**: číslo kroku v kroužku na spojovací lince, vedle něj nadpis a jedna věta. Žádné samostatné karty pro kroky.
- Celé flow se vejde na jednu obrazovku bez scrollování (desktop).
- Pod osou sekce „Časté otázky“ (akordeon nebo prostý seznam otázka–odpověď).
- Na konci primární tlačítko **„Založit případ“** vedoucí na průvodce založením.
- Barvy a komponenty podle specu design tokenů; kroužky kroků v `--secondary`, číslo v `--primary`, spojovací linka `--border`.

## Texty kroků (použij přesně)
1. **Založíte případ** — Vyplníte údaje o nemovitosti a dohodnuté podmínky převodu.
2. **Pošlete odkazy stranám** — Pro prodávajícího a kupujícího vytvoříte vlastní odkaz a pošlete jim ho sami. Odkaz platí 14 dní a zobrazí se jen jednou, proto si ho hned zkopírujte.
3. **Strany vyplní údaje** — Přes odkaz, bez registrace, přibližně za 10 minut. Průběh sledujete v seznamu případů.
4. **Zkontrolujete údaje** — V detailu případu vidíte údaje obou stran vedle sebe, včetně nesrovnalostí, které strany nahlásily.
5. **Označte jako zkontrolováno** — A pokračujete přípravou smlouvy z ověřených údajů.

Žádné řádky „Vy / Aplikace“. Když je věta dobře napsaná, je jasné, kdo co dělá.

## Časté otázky (použij přesně)
- **Jak dlouho odkaz platí?** 14 dní. Když vyprší, v detailu případu vygenerujete nový.
- **Co když strana odkaz ztratí?** V detailu případu odkaz zrušíte a vytvoříte nový. Starý přestane fungovat okamžitě.
- **Vidí strany údaje té druhé?** Ne. Každá strana vidí jen svůj formulář a předvyplněné údaje o nemovitosti.
- **Co když údaje o nemovitosti nesouhlasí?** Strana to nahlásí přímo ve formuláři a vy to uvidíte v detailu případu.
- **Posílá aplikace stranám e-maily?** Ne, odkazy posíláte vy — e-mailem nebo zprávou, jak jste zvyklí.

## Hotovo, když
- [x] Flow je časová osa v jedné kartě, ne pět karet; texty podle tohoto specu.
- [x] Časté otázky a tlačítko „Založit případ“ na stránce jsou.
- [x] Stránka se na desktopu vejde bez scrollování, na mobilu je čitelná.
- [x] Ověřeno na nasazené Vercel URL.
