# Algebrai kifejezések

Online gyakorlóoldal az algebrai kifejezésekhez, véletlenszerűen generált feladatokkal.

- jellemzés: t – tagok száma, i – ismeretlenek száma, f – fokszám (a legnagyobb fokú tag fokszáma)
- egytagú kifejezés rendezése: csak egy szám legyen benne (elöl), egy betű csak egyszer szerepeljen,
  a betűk ábécérendben kövessék egymást; pl. 3 · b · 2 · a · b² = 6ab³
- három nehézségi szint (nehéz szinten negatív számok és több azonos betű)
- rendezésnél két mód: lépésenként (számok szorzata → kitevők összeadása → rendezett alak) vagy csak eredmény

A webfelgen.hu-n a `gamify.js` révén pontot és szintet ad (témakör-kód: `kifejezes`).

## Ellenőrzés

    node tests/verify.js
