// A feladatgenerátor és a lépések ellenőrzése: minden típusra és szintre sok feladatot generál, és megnézi, hogy
// - a két tag (a, b) soha nem egyforma és nem egynemű,
// - a helyes válaszokat minden lépés elfogadja, és a levezetés vége a helyes eredmény,
// - a feladat bemásolása / a rossz alak nem számít jónak,
// - a beolvasó helyesen érti a tipikus beírásokat.
const fs = require('fs');
const html = fs.readFileSync(require('path').join(__dirname, '..', 'index.html'), 'utf8');
const eng = html.split('// ENGINE START')[1].split('// ENGINE END')[0];
const api = new Function(eng + '; return {TOPICS, makeTask, stagesOf, derive, quickOf, readExpr, pT, mT, peq, P, M, mmul, mkey, sq: m => mmul(m, m), factPoly, answerHtml};')();
const { TOPICS, makeTask, stagesOf, derive, quickOf, readExpr, pT, mT, peq, P, M, mkey } = api;

let bad = 0, count = 0;
const fail = (msg, t) => { if (bad++ < 20) console.log('HIBA:', msg, t && t.q); };
const ex = s => Object.assign(readExpr(s), { raw: s });
const factTxt = t => t.type === 'diff' ? '(' + mT(t.a) + '+' + mT(t.b) + ')(' + mT(t.a) + '-' + mT(t.b) + ')'
  : '(' + mT(t.a) + (t.type === 'sqp' ? '+' : '-') + mT(t.b) + ')^2';
const strip = h => h.replace(/<sup>(\d+)<\/sup>/g, '^$1').replace(/<[^>]+>/g, '').replace(/−/g, '-').replace(/&nbsp;/g, '');

for (const T of TOPICS) for (const L of [1, 2, 3]) for (let i = 0; i < 1500; i++) {
  const t = makeTask(T.id, L, ''); count++;
  if (mkey(t.a) === mkey(t.b)) fail('egynemű vagy egyforma tagok', t);
  if (Math.max(...t.res.map(m => Math.abs(m.c))) > 100) fail('túl nagy együttható', t);
  // lépésenként, helyes válaszokkal
  const S = stagesOf(t);
  for (const s of S) {
    let v;
    if (s.body.includes('id="fT"')) v = { fT: ['sqp', 'sqm', 'diff'].indexOf(t.type) };
    else if (s.body.includes('id="fR"')) v = { fR: ex(factTxt(t)) };
    else if (s.body.includes('id="fA2"')) { v = { fA2: ex(mT(api.sq(t.a))), fB2: ex(mT(api.sq(t.b))) }; if (s.body.includes('fAB')) v.fAB = ex(mT(mmul2(t))); }
    else v = { fA: ex(mT(t.a)), fB: ex(mT(t.b)) };
    const res = s.check(v);
    if (!res.ok) fail('a helyes lépést nem fogadta el: ' + strip(s.lbl) + ' / ' + res.msg, t);
  }
  const rs = derive(t);
  if (!rs[rs.length - 1].fin) fail('a levezetés nem ért véget', t);
  // csak eredmény
  const Q = quickOf(t);
  const right = t.expand ? pT(t.res) : factTxt(t);
  if (!Q.check({ fR: ex(right) }).ok) fail('a helyes választ nem fogadta el: ' + right, t);
  const copy = strip(t.q);
  if (Q.check({ fR: ex(copy) }).ok) fail('a feladat bemásolása jó lett: ' + copy, t);
}
function mmul2(t) { return api.mmul(M(2), api.mmul(t.a, t.b)); }

// beolvasó
const cases = [['4x^2+12x+9', '4x^2+12x+9'], ['4x²+12x+9', '4x^2+12x+9'], ['(2x+3)^2', '4x^2+12x+9'], ['(x+5)(x−5)', 'x^2-25'],
  ['3·a·2·b', '6ab'], ['(-2)x', '-2x'], ['-x^2', '-x^2'], ['2ab+b^2', '2ab+b^2'], ['x^2 - 2xy + y^2', 'x^2-2xy+y^2'], ['(x^2+4)(x^2-4)', 'x^4-16']];
for (const [inp, want] of cases) { const x = readExpr(inp); if (x.err || pT(x.p) !== want) { bad++; console.log('BEOLVASÁS:', inp, '->', x.err || pT(x.p), 'várt:', want); } }
for (const inp of ['(x+3', 'x+3)', '2x+', 'x^', '3,5x', '']) if (!readExpr(inp).err) { bad++; console.log('BEOLVASÁS: hibát vártunk:', inp); }

console.log(count + ' feladat ellenőrizve, ' + bad + ' hiba.');
const lv = { 1: 'könnyű', 2: 'közepes', 3: 'nehéz' };
console.log('Példák:');
for (const T of TOPICS.filter(x => x.gen)) for (const L of [1, 2, 3]) {
  const t = makeTask(T.id, L, '');
  console.log(' ', T.id, lv[L] + ':', strip(t.q), '=', strip(api.answerHtml(t)));
}
process.exit(bad ? 1 : 0);
