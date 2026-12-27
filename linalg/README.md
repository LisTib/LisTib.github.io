# Lineáris algebra

Felsőfokú gyakorlóanyag, a középiskolai témaköröktől elkülönítve. A webfelgen.hu-n csak azok az osztályok látják,
amelyeknek a tanár a **Témakörös gyakorlás** oldalon bekapcsolta. A LisTib.github.io menüjében szándékosan nem szerepel.

Elméleti háttér: Görbe Tamás Ferenc – Gyémánt Iván: *Lineáris algebra fizikusoknak*. A feladatok saját szövegezésűek, véletlen adatokkal.

| Mappa | Altéma | Témakör-kód |
|---|---|---|
| `jelolesek/` | Szumma, produktum és indexes jelölések (bevezető, 13. fejezet) | `la_jelolesek` |
| `osszeszamlalas/` | Összeszámlálás és permutációk (1. fejezet) | `la_szamlalas` |
| `komplex/` | Komplex számok (2. fejezet) | `la_komplex` |
| `vektor3d/` | Vektorok 3D-ben (3. fejezet) | `la_vektor3d` |
| `determinans/` | Determinánsok (4. fejezet) | `la_determinans` |
| `matrix/` | Mátrixok (5. fejezet) | `la_matrix` |
| `vektorter/` | Vektorterek (6. fejezet) | `la_vektorter` |
| `egyenletrendszer/` | Lineáris egyenletrendszerek (7. fejezet) | `la_egyenletr` |
| `lekepezes/` | Lineáris leképezések (8. fejezet) | `la_lekepezes` |
| `sajatertek/` | Sajátérték, sajátvektor (9. fejezet) | `la_sajatertek` |
| `dualis/` | Lineáris funkcionálok, duális tér (10. fejezet) | `la_dualis` |
| `bilinearis/` | Bilineáris függvények, ortogonalizálás (11. fejezet) | `la_bilinearis` |
| `euklideszi/` | Euklideszi terek (12. fejezet) | `la_euklideszi` |

## Új altéma

1. Új mappa a `gamify.py` `LINALG` listájába felvett új sorban megadott néven, benne `index.html`.
2. Az oldal csak a feladatait és a szabályait adja meg, a felületet a `kozos/la.js` építi fel (`LA.page({...})`, leírás a fájl elején).
3. A feladattípusok nevei a webfelgen `gamify.py` fájljának `TASK_LABELS` részébe kerülnek.
4. A szerveren `bash deploy_gyakorlok.sh`: az altéma „Hamarosan” jelzése magától „Gyakorlás” gombra vált.

## Ellenőrzés

    node jelolesek/tests/verify.js
    node euklideszi/tests/verify.js
    node bilinearis/tests/verify.js
    node dualis/tests/verify.js
    node sajatertek/tests/verify.js
    node lekepezes/tests/verify.js
    node egyenletrendszer/tests/verify.js
    node vektorter/tests/verify.js
    node matrix/tests/verify.js
    node determinans/tests/verify.js
    node vektor3d/tests/verify.js
    node komplex/tests/verify.js
    node osszeszamlalas/tests/verify.js          # a „pelda” szóval kiírja a mintafeladatokat is
