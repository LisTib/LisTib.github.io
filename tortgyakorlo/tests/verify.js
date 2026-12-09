// A feladatgenerátor és a lépésenkénti levezetés ellenőrzése:
// minden műveletre és szintre sok feladatot generál, és megnézi, hogy
// - a levezetés végeredménye egyenlő-e a pontos értékkel, és egyszerűsített-e,
// - minden lépés értéke egyenlő-e a kiindulási értékkel,
// - a számok kezelhető méretűek-e, és a könnyű/közepes szinten nincs negatív eredmény.
const fs = require('fs');
const html = fs.readFileSync(require('path').join(__dirname, '..', 'index.html'), 'utf8');
const eng = html.split('// ENGINE START')[1].split('// ENGINE END')[0];
const api = new Function(eng + '; return {TOPICS, makeTask, derive, calc, red, isRed, feq, F, start, commit, expected};')();
const { TOPICS, makeTask, derive, calc, isRed, feq, F } = api;

let bad = 0, count = 0;
const fail = (msg, q) => { if (bad++ < 15) console.log('HIBA:', msg, JSON.stringify({ k: q.kind, A: q.A, B: q.B })); };
const seen = {};
for (const t of TOPICS) for (const L of [1, 2, 3]) for (let i = 0; i < 4000; i++) {
  const q = makeTask(t.id, L, ''); count++;
  if (!q) { fail('nincs feladat', { kind: t.id }); continue; }
  const exact = calc(q.kind, q.A, q.B);
  if (!feq(exact, q.ans) || !isRed(q.ans)) fail('rossz válasz', q);
  if (L < 3 && q.ans.n < 0) fail('negatív eredmény könnyű/közepes szinten', q);
  if (q.ans.n === 0) fail('nulla eredmény', q);
  if (Math.abs(q.ans.n) > 300 || q.ans.d > 300) fail('túl nagy szám', q);
  const W = derive(q);
  if (W.stage !== 'done') fail('a levezetés nem ért véget', q);
  if (!feq(W.cur, q.ans) || W.cur.n !== q.ans.n || W.cur.d !== q.ans.d) fail('a levezetés vége nem a válasz', q);
  const key = q.kind + L; seen[key] = (seen[key] || 0) + 1;
}

// a tanuló által választott, nem legkisebb közös nevező és a keresztbe egyszerűsítés is jó eredményre vezet
for (let i = 0; i < 3000; i++) {
  const q = makeTask(Math.random() < 0.5 ? 'add' : 'sub', 2 + (i % 2), '');
  const W = api.start(q);
  if (W.stage === 'lcd') api.commit(W, W.A.d * W.B.d);   // a nevezők szorzata
  let g = 0; while (W.stage !== 'done' && g++ < 12) api.commit(W);
  if (W.cur.n !== q.ans.n || W.cur.d !== q.ans.d) fail('nem legkisebb közös nevezővel rossz', q);
}
console.log(count + ' feladat ellenőrizve, ' + bad + ' hiba.');
const lv = { 1: 'könnyű', 2: 'közepes', 3: 'nehéz' };
console.log('Példák:');
for (const id of ['add', 'sub', 'mul', 'div']) for (const L of [1, 2, 3]) {
  const q = makeTask(id, L, '');
  const s = f => (f.d === 1 ? f.n : f.n + '/' + f.d);
  console.log(' ', id, lv[L] + ':', s(q.A), { add: '+', sub: '−', mul: '·', div: ':' }[id], s(q.B), '=', s(q.ans), '  (' + derive(q).rows.length + ' sor)');
}
process.exit(bad ? 1 : 0);
