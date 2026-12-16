# Hatvány, gyök, logaritmus

Online gyakorlóoldal a tankönyv „Hatvány, gyök, logaritmus” fejezetéhez (26–41. lecke), véletlenszerűen generált feladatokkal.

Feladattípusok:

- negatív és nulla kitevő: 2⁻³ = 1/8, (2/3)⁻² = 9/4, 0,25⁻² = 16
- n-edik gyök: ∜81 = 3, ∛−216 = −6, ⁵√0,03125 = 0,5, és mikor nincs értelmezve (√−16)
- törtkitevő: 8^(2/3) = 4, 81^(−1/2) = 1/9, (8/27)^(−2/3) = 9/4
- egyetlen hatványként (közös alap): 4³ · 8⁻⁵ = 2⁻⁹, ∜(8²) : 32² = 2^(−17/2)
- logaritmus értéke: log₂ 32 = 5, log₄₉ 7 = 1/2, log₄ 8 = 3/2, log₁/₂ 8 = −3
- logaritmus ↔ hatvány: log₈ k = 4/3 → k = 16, log_k 9 = −2 → k = 1/3, 7^(log₇ 8) = 8
- exponenciális egyenlet közös alappal: 3^(x+1) = 81, 4^(3x−1) = 0,5
- exponenciális egyenlet tízes alapú logaritmussal: 1,15ˣ = 3, 500 · 1,056ˣ = 3000
- exponenciális egyenlőtlenség: (1/2)ˣ > 8 → x < −3 (csökkenő függvénynél megfordul a reláció)
- szöveges feladatok: kamatos kamat, értékcsökkenés, felezési idő, duplázódás, éves százalék, baktériumok

Három nehézségi szint, két mód: lépésenként (a tankönyv gondolatmenete szerint) vagy csak eredmény.
A jellegzetes hibákra (reciprok helyett ellentett, gyökvonás helyett osztás, fordított lg-hányados, a reláció megfordításának elmaradása, egyszerű kamat kamatos helyett) célzott visszajelzést ad.

A webfelgen.hu-n a `gamify.js` révén pontot és szintet ad (témakör-kód: `logaritmus`).

## Ellenőrzés

    node tests/verify.js
