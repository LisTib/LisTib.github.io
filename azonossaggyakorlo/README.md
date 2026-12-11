# Azonosság-gyakorló

Online gyakorlóoldal a nevezetes azonosságokhoz, véletlenszerűen generált feladatokkal.

- összeg négyzete: (a + b)² = a² + 2ab + b²
- különbség négyzete: (a − b)² = a² − 2ab + b²
- összeg és különbség szorzata: (a + b)(a − b) = a² − b²
- szorzattá alakítás az azonosságokkal (teljes négyzet, két négyzet különbsége)
- vegyes mód, három nehézségi szint:
  - könnyű: x és egy szám, pl. (x + 5)²
  - közepes: együttható és szám vagy két betű, pl. (2x + 3)², (a − b)²
  - nehéz: két betű együtthatóval vagy x², pl. (3x − 2y)², (x² + 4)²
- a két tag soha nem egyforma és soha nem egynemű
- két mód: lépésenként (a és b → a², 2ab, b² → eredmény) vagy csak eredmény
- a beírt kifejezést „Így olvasom:” sorban azonnal visszamutatja; x^2 és x² is jó
- a jellegzetes hibákra (kimaradt 2ab, rossz előjel, a szám nincs négyzetre emelve, zárójel bent maradt) célzott visszajelzés

A webfelgen.hu-n a `gamify.js` révén pontot és szintet ad (témakör-kód: `azonossag`).

## Ellenőrzés

    node tests/verify.js
