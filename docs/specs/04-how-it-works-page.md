# Spec — Stránka „Jak to funguje“ pro advokáta

## Cíl
Advokát během minuty pochopí flow aplikace a ví, co má v každém kroku udělat. Stránka zároveň slouží jako nápověda, na kterou lze odkazovat z prázdných stavů.

## Rozsah
- Stránka `/admin/jak-to-funguje`, odkaz v hlavičce adminu vedle „Případy“. Vidí ji advokát i Escro admin.
- Obsah: pět kroků flow, každý s nadpisem, 1–2 větami a informací, co advokát v kroku dělá a co dělá aplikace:
  1. **Založíte případ** — vyplníte údaje o nemovitosti a dohodnuté podmínky.
  2. **Pošlete odkazy stranám** — aplikace vygeneruje odkaz pro prodávajícího a kupujícího, odkazy jim pošlete sami (e-mail, zpráva). Odkaz platí 14 dní.
  3. **Strany vyplní údaje** — přes odkaz, bez registrace, cca 10 minut. Průběh vidíte v seznamu případů.
  4. **Zkontrolujete údaje** — v detailu případu, včetně nesrovnalostí, které strany nahlásily.
  5. **Označte jako zkontrolováno** — a pokračujete přípravou smlouvy mimo aplikaci.
- Sekce častých otázek (krátké odpovědi):
  - Jak dlouho odkaz platí a co když vyprší? (14 dní, v detailu vygenerujete nový)
  - Co když strana odkaz ztratí nebo ho pošle někomu jinému? (odkaz lze v detailu zrušit a vygenerovat nový)
  - Vidí strany údaje té druhé? (ne, každá vidí jen svůj formulář)
  - Co když údaje o nemovitosti nesouhlasí? (strana to nahlásí přímo ve formuláři, uvidíte to v detailu)
  - Posílá aplikace e-maily stranám? (ne, odkazy posíláte vy)
- Prázdný stav seznamu případů odkazuje na tuto stránku („Zatím žádné případy — založte první. Jak to funguje?“).
- Texty česky, vykání, bez technických termínů (žádný „token“, „revokace“ — místo toho „odkaz“, „zrušit odkaz“).

## Mimo rozsah
- Nápověda pro strany (jejich formulář je samovysvětlující, úvodní krok specu 03).
- Video, screenshoty, interaktivní prohlídka.

## Hotovo, když
- [x] Stránka je dostupná z hlavičky adminu pro obě role.
- [x] Flow je popsané v 5 krocích, časté otázky zodpovězené.
- [x] Prázdný stav seznamu případů na stránku odkazuje.
- [x] Ověřeno na nasazené Vercel URL.
