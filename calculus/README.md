# Calculus

Felsőfokú gyakorlóanyag a lineáris algebra mellett, ugyanazzal a kerettel (`../linalg/kozos/la.js`, `la.css`).
A webfelgen.hu-n csak azok az osztályok látják, amelyeknek a tanár a **Témakörös gyakorlás** oldalon bekapcsolta.

`kozos/calc.js`: függvényt, primitív függvényt és határértéket váró válaszmezők (leírás a fájl elején).

| Mappa | Altéma | Témakör-kód | Forrás |
|---|---|---|---|
| `fuggvenyek/` | Értelmezési tartomány, összetett és inverz függvény | `ca_fuggvenyek` | K1F_2026_01, 1–6. oldal |
| `hatarertek/` | Határérték véges helyen, féloldali határértékek | `ca_hatarertek` | K1F_2026_01, 6–15. oldal |

A feladatok saját szövegezésűek, véletlen adatokkal.

## Új altéma

1. Új sor a webfelgen `gamify.py` `CALCULUS` listájában (`ca_...` kód), a feladattípusok nevei a `TASK_LABELS`-be.
2. Új mappa itt a listában megadott néven, benne `index.html`: `LA.page({ area: 'Calculus', ... })`.
3. A szerveren `bash deploy_gyakorlok.sh`.

## Ellenőrzés

    node kozos/tests/verify.js
    node fuggvenyek/tests/verify.js
    node hatarertek/tests/verify.js
