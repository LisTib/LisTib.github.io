// A feladatgenerátor és az ellenőrzés tesztje:
// - jellemzés: a t, i, f értékek helyesek, nincsenek egynemű tagok, a helyes választ elfogadja;
// - rendezés: a helyes rendezett alakot elfogadja, a rendezetlen / össze nem vont / rossz előjelű alakot nem.
const fs = require('fs');
const html = fs.readFileSync(require('path').join(__dirname, '..', 'index.html'), 'utf8');
const eng = html.split('// ENGINE START')[1].split('// ENGINE END')[0];
const api = new Function(eng + '; return {TOPICS, makeTask, stagesOf, derive, quickOf, answerHtml, orderCheck, monoForm, mkey, mdeg, mvars, mT, readExpr};')();
const { TOPICS, makeTask, stagesOf, derive, quickOf, orderCheck, mkey, mdeg, mvars, mT, readExpr } = api;

let bad = 0, count = 0;
const fail = (msg, t) => { if (bad++ < 20) console.log('HIBA:', msg, strip(t.q)); };
const strip = h => h.replace(/<sup>(\d+)<\/sup>/g, '^$1').replace(/<[^>]+>/g, '').replace(/−/g, '-');
const ex = s => Object.assign(readExpr(s), { raw: s });

for (const L of [1, 2, 3]) for (let i = 0; i < 4000; i++) {
  const t = makeTask('char', L, ''); count++;
  const keys = t.terms.map(mkey);
  if (new Set(keys).size !== keys.length) fail('egynemű tagok', t);
  const vars = new Set(t.terms.flatMap(mvars));
  if (t.T !== t.terms.length || t.V !== vars.size || t.F !== Math.max(...t.terms.map(mdeg))) fail('rossz t/i/f', t);
  if (t.F === 0) fail('nulladfokú kifejezés', t);
  if (!quickOf(t).check({ fT: t.T, fI: t.V, fF: t.F }).ok) fail('a helyes választ nem fogadta el', t);
  if (quickOf(t).check({ fT: t.T, fI: t.V, fF: t.F + 1 }).ok) fail('rossz fokszámot elfogadott', t);
}
for (const L of [1, 2, 3]) for (let i = 0; i < 4000; i++) {
  const t = makeTask('order', L, ''); count++;
  const right = mT(t.ans);
  if (!orderCheck(t, right).ok) fail('a helyes alakot nem fogadta el: ' + right, t);
  if (orderCheck(t, strip(t.q).replace(/ · /g, '')).ok) fail('a rendezetlen alakot elfogadta', t);
  if (orderCheck(t, mT(Object.assign({}, t.ans, { c: -t.ans.c }))).ok) fail('a rossz előjelet elfogadta', t);
  if (L === 1 && t.factors.filter(f => f.n !== undefined).length !== 2) fail('könnyű szinten nem két szám', t);
  if (L < 3 && t.ans.c < 0) fail('negatív együttható könnyű/közepes szinten', t);
  const want = { fC: t.ans.c, fR: ex(right) }; mvars(t.ans).forEach(k => { want['fE' + k] = t.ans.v[k]; });
  for (const s of stagesOf(t)) {
    const ids = [...s.body.matchAll(/id="(f\w+)"/g)].map(m => m[1]);
    const v = {}; ids.forEach(id => { v[id] = want[id]; });
    const res = s.check(v); if (!res.ok) fail('a helyes lépést nem fogadta el: ' + res.msg, t);
  }
  if (!derive(t).slice(-1)[0].fin) fail('a levezetés nem ért véget', t);
}
// alak-ellenőrzés kézzel
const T0 = { ans: { c: 6, v: { a: 1, b: 3 } }, nums: [3, 2] };
for (const [inp, ok] of [['6ab^3', true], ['6ab³', true], ['6·a·b³', true], ['6b^3a', false], ['ab^3 6', false], ['6abb^2', false], ['3·2ab^3', false], ['6ab^2', false], ['-6ab^3', false], ['6a^1b^3', true]])
  if (!!orderCheck(T0, inp).ok !== ok) { bad++; console.log('ALAK:', inp, orderCheck(T0, inp)); }

console.log(count + ' feladat ellenőrizve, ' + bad + ' hiba.');
console.log('Példák:');
const lv = { 1: 'könnyű', 2: 'közepes', 3: 'nehéz' };
for (const id of ['char', 'order']) for (const L of [1, 2, 3]) for (let j = 0; j < 2; j++) {
  const t = makeTask(id, L, '');
  console.log(' ', id, lv[L] + ':', strip(t.q), '  →  ', strip(api.answerHtml(t)));
}
process.exit(bad ? 1 : 0);
