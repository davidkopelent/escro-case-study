# Spec — Editace založeného případu

Přidej editaci založeného případu advokátem:

- V detailu případu tlačítko „Upravit případ“, dostupné jen majiteli případu (advokátovi), a jen když platí aspoň jedno:
  a) žádná strana ještě neodeslala formulář, nebo
  b) některá strana nahlásila nesrovnalost v údajích od advokáta.
  Jinak tlačítko není vidět. Escro admin editovat nemůže nikdy.
- Editovat lze nemovitost a dohodnuté podmínky (stejná pole a validace jako v průvodci založení, včetně RÚIAN adresy a měny). Typ nemovitosti a e-maily stran se nemění.
- Pokud už některá strana odeslala formulář (případ b), zobraz varování, že strana potvrdila původní údaje, a uložení vyžaduje potvrzení.
- Každá úprava se zapíše do historie změn (kdo, kdy, co se změnilo).

## Ověření
- [x] Na nasazené verzi: úprava ceny před odesláním stran jde; po odeslání obou stran bez nesrovnalosti tlačítko není; po nahlášené nesrovnalosti jde s varováním; admin editaci nevidí.
