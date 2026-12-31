# Calculus

Felsőfokú gyakorlóanyag a lineáris algebra mellett, ugyanazzal a kerettel (`../linalg/kozos/la.js`, `la.css`).
A webfelgen.hu-n csak azok az osztályok látják, amelyeknek a tanár a **Témakörös gyakorlás** oldalon bekapcsolta.

`kozos/calc.js`: függvényt, primitív függvényt és határértéket váró válaszmezők (leírás a fájl elején).

| Mappa | Altéma | Témakör-kód | Forrás |
|---|---|---|---|
| `fuggvenyek/` | Értelmezési tartomány, összetett és inverz függvény | `ca_fuggvenyek` | K1F_2026_01, 1–6. oldal |
| `hatarertek/` | Határérték véges helyen, féloldali határértékek | `ca_hatarertek` | K1F_2026_01, 6–15. oldal |
| `aszimptota/` | Végtelen határérték véges helyen, függőleges aszimptota, Rendőr-elv | `ca_aszimptota` | K1F_2026_02, 1–6. oldal |
| `vegtelenben/` | Határérték a végtelenben, vízszintes aszimptota | `ca_vegtelenben` | K1F_2026_02, 6–13. oldal |
| `folytonossag/` | Folytonosság, szakadások, Bolzano–Darboux- és Weierstrass-tétel | `ca_folytonossag` | K1F_2026_03 |
| `derivalas/` | A derivált definíciója, deriválási szabályok, magasabb rendű deriváltak | `ca_derivalas` | K1F_2026_04 |
| `erinto/` | Érintő, lineáris közelítés, L’Hospital-szabály | `ca_erinto` | K1F_2026_04 |
| `fuggvenyvizsgalat/` | Monotonitás, szélsőértékek, konvexitás, inflexió | `ca_fuggvenyvizsgalat` | K1F_2026_05 |
| `teljes/` | Paritás, ferde aszimptota, csúcspont, értékkészlet, teljes függvényvizsgálat | `ca_teljes` | K1F_2026_06 Függvényvizsgálat |
| `alkalmazas/` | Szöveges szélsőérték-feladatok, fizikai alkalmazások | `ca_alkalmazas` | K1F_2026_06 Gyakorlati alkalmazások |
| `integral/` | Primitív függvény, alapintegrálok, lineáris belső függvény, kezdeti feltétel | `ca_integral` | K1F_2026_07, 1–5. oldal |
| `parcialis/` | Szereposztás, táblázatos módszer, logaritmus, ciklikus típus | `ca_parcialis` | K1F_2026_07, 5–11. oldal |
| `helyettesites/` | u = g(x) és x = g(u) helyettesítés, módszerválasztás | `ca_helyettesites` | K1F_2026_08 |
| `hatarozott/` | Integrálközép, integrálfüggvény, Newton–Leibniz-formula, parciális integrálás és helyettesítés határok között | `ca_hatarozott` | K1F_2026_09, 1–11. oldal |
| `racionalis/` | Elemi törtekre bontás, teljes négyzet, maradékos osztás | `ca_racionalis` | K1F_2026_09, 11–18. oldal |
| `terulet/` | Görbe alatti és két grafikon közötti terület | `ca_terulet` | K1F_2026_09, 11. és 18–23. oldal |

A feladatok saját szövegezésűek, véletlen adatokkal.

## Új altéma

1. Új sor a webfelgen `gamify.py` `CALCULUS` listájában (`ca_...` kód), a feladattípusok nevei a `TASK_LABELS`-be.
2. Új mappa itt a listában megadott néven, benne `index.html`: `LA.page({ area: 'Calculus', ... })`.
3. A szerveren `bash deploy_gyakorlok.sh`.

## Ellenőrzés

    node kozos/tests/verify.js
    node fuggvenyek/tests/verify.js
    node hatarertek/tests/verify.js
    node aszimptota/tests/verify.js
    node vegtelenben/tests/verify.js
    node folytonossag/tests/verify.js
    node derivalas/tests/verify.js
    node erinto/tests/verify.js
    node fuggvenyvizsgalat/tests/verify.js
    node teljes/tests/verify.js
    node alkalmazas/tests/verify.js
    node integral/tests/verify.js
    node parcialis/tests/verify.js
    node helyettesites/tests/verify.js
    node hatarozott/tests/verify.js
    node racionalis/tests/verify.js
    node terulet/tests/verify.js
