# Törtgyakorló

Online gyakorlóoldal a törtekkel végzett műveletekhez, véletlenszerűen generált feladatokkal.

- összeadás és kivonás (azonos nevező, közös nevezőre hozás bővítéssel)
- szorzás (keresztbe egyszerűsítés is elfogadott)
- osztás (szorzás az osztó reciprokával)
- vegyes mód, három nehézségi szint (nehéz szinten egész szám és tört, áltört, negatív számok)
- két mód: lépésenként (közös nevező → bővítés → számlálók → egyszerűsítés) vagy csak eredmény
- a jellegzetes hibákra (nevezők összeadása, rossz tört megfordítása, nem egyszerűsített eredmény) célzott visszajelzés

A webfelgen.hu-n a `gamify.js` révén pontot és szintet ad (témakör-kód: `tort`).

## Ellenőrzés

    node tests/verify.js
