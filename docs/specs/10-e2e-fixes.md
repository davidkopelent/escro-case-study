# Spec — Drobné opravy z E2E testu

Oprav čtyři drobnosti z E2E testu (1. 1. 2027):

1. Validační hlášky v průvodci založení případu: po opravě pole musí hláška zmizet hned, ne až při dalším kroku. Platí pro všechna pole včetně výběru formy vlastnictví.
2. Placeholder a příklad u čísla účtu ve formuláři strany: nahraď 123456789/0800 příkladem, který projde kontrolním součtem (např. 19-2000145399/0800), aby příklad sám nebyl neplatný.
3. Detail případu, odkazy stran: pokud odkaz nelze znovu zobrazit (hash v DB), nech současné chování, ale text u karty strany musí jasně říkat, že odkaz se zobrazuje jen jednou a pro nový je potřeba vygenerovat nový (starý přestane platit). Zkontroluj, že to tam je u obou stran a ve všech stavech.
4. Escro admin v detailu cizího případu: přidej viditelný štítek „Admin pohled — případ advokáta {jméno}“ nahoře v detailu, aby bylo na první pohled jasné, že zasahuje do cizího případu.

## Ověření
- [x] Na nasazené verzi: průvodce s opravou pole, formulář strany s novým příkladem účtu, detail jako advokát i Escro admin.
