# Teljes négyzet

Online gyakorlóoldal a teljes négyzetté kiegészítéshez, véletlenszerűen generált feladatokkal.

- hiányzó tag: x² + 6x + … = (x + …)², x² + …x + 16 = (x + …)², 4x² + 12x + … = (2x + …)²
- teljes négyzetes alak: x² + 6x + 5 = (x + 3)² − 4
- nehéz szinten az x² együtthatója nem 1: 2x² + 12x + 7 = 2(x + 3)² − 11 (kiemeléssel kezdünk)
- két mód: lépésenként (kiemelés → p = az x együtthatójának fele → p² → összevonás) vagy csak eredmény
- a jellegzetes hibákra (rossz előjel, nincs felezve, p² hozzáadva levonás helyett) célzott visszajelzés

A webfelgen.hu-n a `gamify.js` révén pontot és szintet ad (témakör-kód: `teljesnegyzet`).

## Ellenőrzés

    node tests/verify.js
