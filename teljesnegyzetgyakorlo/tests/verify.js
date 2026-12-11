// A feladatgenerátor és a lépések ellenőrzése: minden típusra és szintre sok feladatot generál, és megnézi, hogy
// - a megoldás algebrailag helyes (a kiinduló kifejezés = a teljes négyzetes alak),
// - a helyes válaszokat minden lépés és a „csak eredmény” mód is elfogadja, a tipikus hibákat nem,
// - a számok kezelhető méretűek.
const fs = require('fs');
const html = fs.readFileSync(require('path').join(__dirname, '..', 'index.html'), 'utf8');
const eng = html.split('// ENGINE START')[1].split('// ENGINE END')[0];
const api = new Function(eng + '; return {TOPICS, makeTask, stagesOf, derive, quickOf, answerHtml, P, M, peq, ppow, padd};')();
const { TOPICS, makeTask, stagesOf, derive, quickOf, P, M, peq, ppow, padd } = api;

let bad = 0, count = 0;
const fail = (msg, t) => { if (bad++ < 20) console.log('HIBA:', msg, JSON.stringify(t)); };
const strip = h => h.replace(/<sup>(\d+)<\/sup>/g, '^$1').replace(/<[^>]+>/g, '').replace(/−/g, '-');

for (const T of TOPICS) for (const L of [1, 2, 3]) for (let i = 0; i < 3000; i++) {
  const t = makeTask(T.id, L, ''); count++;
  let want;
  if (t.topic === 'fill') {
    const lhs = P(M(t.k * t.k, { x: 2 }), M(2 * t.k * t.p * t.s, { x: 1 }), M(t.p * t.p));
    if (!peq(lhs, ppow(P(M(t.k, { x: 1 }), M(t.s * t.p)), 2))) fail('a kiegészítés nem teljes négyzet', t);
    if (t.p * t.p > 100) fail('túl nagy szám', t);
    want = t.v === 'm' ? { fB: t.p, fM: 2 * t.k * t.p } : { fB: t.p, fC: t.p * t.p };
  } else {
    const lhs = P(M(t.a, { x: 2 }), M(t.b, { x: 1 }), M(t.c));
    const rhs = padd(ppow(P(M(1, { x: 1 }), M(t.p)), 2).map(m => M(m.c * t.a, m.v)), [M(t.d)]);
    if (!peq(lhs, rhs)) fail('a teljes négyzetes alak nem egyenlő a kifejezéssel', t);
    if (t.d === 0 || Math.abs(t.d) > 40) fail('q mérete', t);
    if (L < 3 && t.a !== 1) fail('könnyű/közepes szinten a ≠ 1', t);
    want = { fK: t.b / t.a, fP: t.p, fS: t.p * t.p, fQ: t.d };
  }
  for (const s of stagesOf(t)) {
    const ids = [...s.body.matchAll(/id="(f\w+)"/g)].map(m => m[1]);
    const v = {}; ids.forEach(id => { v[id] = want[id]; });
    const res = s.check(v);
    if (!res.ok) fail('a helyes lépést nem fogadta el: ' + res.msg, t);
    // tipikus hiba: ellenkező előjel -> ne fogadja el
    const w = {}; ids.forEach(id => { w[id] = -want[id]; });
    if (ids.every(id => want[id] !== 0) && s.check(w).ok) fail('az ellenkező előjelet elfogadta', t);
  }
  const rs = derive(t);
  if (!rs[rs.length - 1].fin) fail('a levezetés nem ért véget', t);
  const Q = quickOf(t);
  const ids = [...Q.body.matchAll(/id="(f\w+)"/g)].map(m => m[1]);
  const v = {}; ids.forEach(id => { v[id] = want[id]; });
  if (!Q.check(v).ok) fail('a helyes választ nem fogadta el (csak eredmény)', t);
  if (t.topic === 'conv' && Q.check({ fP: t.p, fQ: t.c + t.a * t.p * t.p }).ok) fail('a p² hozzáadását elfogadta', t);
}
console.log(count + ' feladat ellenőrizve, ' + bad + ' hiba.');
const lv = { 1: 'könnyű', 2: 'közepes', 3: 'nehéz' };
console.log('Példák:');
for (const T of TOPICS.filter(x => x.gen)) for (const L of [1, 2, 3]) for (let j = 0; j < 2; j++) {
  const t = makeTask(T.id, L, '');
  console.log(' ', T.id, lv[L] + ':', strip(t.q), '  →  ', strip(api.answerHtml(t)), '  (' + derive(t).length + ' sor)');
}
process.exit(bad ? 1 : 0);
