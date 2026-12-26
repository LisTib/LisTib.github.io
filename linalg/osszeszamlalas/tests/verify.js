// Az 1. altéma feladatainak ellenőrzése, független számolással:
// - ahol lehet, a lehetőségeket ténylegesen végigszámoljuk (brute force),
// - minden mező helyes válaszát elfogadja-e az ellenőrző, a hibásat elutasítja-e,
// - nincs-e „undefined”, „NaN” vagy kitöltetlen hely a szövegekben.
const fs = require('fs'), path = require('path');
const LA = require('../../kozos/la.js');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const eng = html.split('// ENGINE START')[1].split('// ENGINE END')[0];
const A = new Function('LA', eng + ';return {TOPICS, makeTask, cyclesOf, invOf, parseCycles, inverse, cycHtml, genPerm, genPermi, genVar, genVari, genKomb, genKombi};')(LA);
let bad = 0; const fail = (m, q) => { if (bad++ < 25) console.log('HIBA:', m, q && (q.ask || '').replace(/<[^>]+>/g, ' ').slice(0, 260), q && q.ans && String(q.ans).replace(/<[^>]+>/g, ' ').slice(0, 80)); };
const strip = s => String(s).replace(/<sup>(.*?)<\/sup>/g, '^$1').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

/* --- kifejezés-olvasó --- */
for (const [s, v] of [['10!/(4!*3!*2!)', 12600n], ['26^3·10^4', 175760000n], ['(12 alatt 5)', 792n], ['12 alatt 5', 792n], ['10 000', 10000n], ['2^3^2', 512n], ['−3', -3n], ['-2^2', -4n], ['8:2', 4n], ['(5+4−1 alatt 4)', 70n], ['3!!', 720n], ['2·(4!)', 48n]]) {
  const p = LA.parse(s); if (p.err || p.v.d !== 1n || p.v.n !== v) fail('kifejezés: ' + s + ' -> ' + JSON.stringify(p, (_, x) => typeof x === 'bigint' ? String(x) : x)); }
for (const s of ['2+', '(3', '4)', 'abc', '5/0', '999999!', '9^9^9^9', '3.5', '(-3)!']) if (!LA.parse(s).err) fail('hibásat elfogad: ' + s);

/* --- végigszámolás kis esetekre --- */
const tuples = (n, k) => k === 0 ? [[]] : tuples(n, k - 1).flatMap(t => Array.from({ length: n }, (_, i) => [...t, i]));
const distinct = t => new Set(t).size === t.length;
const sorted = t => t.every((v, i) => !i || t[i - 1] <= v);
const nums = s => (s.match(/\d+/g) || []).map(Number);
const perms = a => a.length < 2 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map(p => [x, ...p]));
const JEGY = { kétjegyű: 2, háromjegyű: 3, négyjegyű: 4, ötjegyű: 5, hatjegyű: 6 };
let brute = 0;
function bruteCount(q) {
  const t = strip(q.ask), n = nums(t); let m;
  if (/futóversenyen|könyvet|zenekar|úszódöntőben|címre/.test(t)) return n[0] <= 8 ? perms(LA.range(1, n[0])).length : null;
  if (/papírszalagot/.test(t)) return n[0] <= 9 ? perms(LA.range(1, n[0] - 1)).length : null;
  if (/kerek asztal/.test(t)) { if (n[0] > 7) return null; const S = new Set(); for (const p of perms(LA.range(0, n[0] - 1))) { const i = p.indexOf(0); S.add([...p.slice(i), ...p.slice(0, i)].join()); } return S.size; }
  if (/jegyű szám írható fel/.test(t)) { const d = t.match(/a ([\d, ]+) számjegyekkel/)[1].split(', ').map(Number); if (d.length !== n[0]) return -1; return perms(d).filter(p => p[0]).length; }
  if (/egymás mellett szeretne/.test(t)) return n[0] <= 8 ? perms(LA.range(1, n[0])).filter(p => Math.abs(p.indexOf(1) - p.indexOf(2)) === 1).length : null;
  if ((m = t.match(/az? ([A-Z]+) szó összes betűjének átrendezésével(, amely ([A-Z]) )?/))) { if (m[1].length > 8) return null; return new Set(perms(m[1].split('')).map(p => p.join('')).filter(w => !m[3] || w[0] === m[3])).size; }
  if (/golyót|síterepen/.test(t)) { const g = (/síterepen/.test(t) ? t.split('jelzésű')[0] : t).match(/\d+/g).map(Number); if (LA.r(0, 9) || g.reduce((a, b) => a + b) > 8) return null; return new Set(perms(g.flatMap((k, i) => Array(k).fill(i))).map(p => p.join(''))).size; }
  if (/induló van|klub|székre ül|kerékpárversenyen/.test(t)) { const N = n[0], k = /klub/.test(t) ? 2 : /székre/.test(t) ? n[1] : 3; return N ** k > 60000 ? null : tuples(N, k).filter(distinct).length; }
  if (/páratlan szám/.test(t)) { const k = JEGY[t.match(/olyan (\S+) páratlan/)[1]]; let c = 0; for (let x = 10 ** (k - 1); x < 10 ** k; x++) if (x % 2 && distinct(String(x).split(''))) c++; return c; }
  if ((m = t.match(/Hány (\S+) szám készíthető az? ([\d, ]+) számjegyekből/))) return tuples(m[2].split(', ').length, JEGY[m[1]]).filter(distinct).length;
  if ((m = t.match(/Hány olyan (\S+) szám van, amelynek minden számjegye a ([\d, ]+) számjegyek/))) { const k = JEGY[m[1]], d = m[2].split(', '); return d.length ** k > 60000 ? null : tuples(d.length, k).filter(x => d[x[0]] !== '0').length; }
  if (/dobókockával/.test(t)) return tuples(6, { kétszer: 2, háromszor: 3, négyszer: 4 }[t.match(/dobókockával (\S+)/)[1]]).length;
  if (/számzár/.test(t)) return 10 ** n[0];
  if (/totó/.test(t)) return n[0] <= 9 ? tuples(3, n[0]).length : null;
  if (/azonosító/.test(t)) return 26 ** n[0] * 10 ** n[1];
  if (/kezet fog|egyenest határoznak/.test(t)) return tuples(n[0], 2).filter(x => x[0] < x[1]).length;
  if (/részhalmaza/.test(t)) return tuples(n[1], n[0]).filter(x => x.every((v, i) => !i || x[i - 1] < v)).length;
  if (/legfeljebb egyet kaphat/.test(t)) return n[0] ** n[1] > 60000 ? null : tuples(n[0], n[1]).filter(x => x.every((v, i) => !i || x[i - 1] < v)).length;
  if (/lottó/.test(t)) return Number(LA.binom(n[0], n[1]));
  if (/átlója/.test(t)) return tuples(n[0], 2).filter(([a, b]) => a < b && b - a > 1 && b - a < n[0] - 1).length;
  if (/bizottság/.test(t)) { const [f, l, , a, b] = n; let c1 = 0, c2 = 0; for (const x of tuples(f, a)) if (x.every((v, i) => !i || x[i - 1] < v)) c1++; for (const x of tuples(l, b)) if (x.every((v, i) => !i || x[i - 1] < v)) c2++; if (n[2] !== a + b) return -1; return c1 * c2; }
  if (/fagyizóban|pékségben/.test(t)) return tuples(n[0], n[1]).filter(sorted).length;
  if (/egyforma ajándék/.test(t)) return n[1] ** n[0] > 60000 ? null : tuples(n[1], n[0]).filter(sorted).length;
  if (/egyforma dobókockát/.test(t)) return tuples(6, n[0]).filter(sorted).length;
  if (/egyenletnek/.test(t)) { const N = (t.match(/x/g) || []).length, K = Number(t.match(/= (\d+)/)[1]); const f = (a, s) => a === 1 ? 1 : LA.range(0, s).reduce((c, v) => c + f(a - 1, s - v), 0); return f(N, K); }
  return undefined;
}
/* rács: utak száma a kirajzolt táblázatból */
function gridCount(q, w) {
  const cells = {}; for (const m of q.fig.matchAll(/<rect class="cell( no)?[^"]*" x="(\d+)" y="(\d+)"[^>]*\/><text[^>]*>(.)<\/text>/g)) cells[[(m[3] - 2) / 34, (m[2] - 2) / 34]] = m[4];
  const go = (i, j, k) => cells[[i, j]] !== w[k] ? 0 : k === w.length - 1 ? 1 : go(i + 1, j, k + 1) + go(i, j + 1, k + 1);
  return go(0, 0, 0);
}
const seen = {}, examples = {}; let count = 0;
for (const T of A.TOPICS) for (const L of [1, 2, 3]) for (let i = 0; i < 700; i++) {
  const q = A.makeTask(T.id, L, ''); count++; const t = strip(q.ask);
  (seen[q.code] = seen[q.code] || new Set()).add(L); if (i < 3) (examples[T.id + L] = examples[T.id + L] || []).push(t + '  =>  ' + strip(q.ans));
  const all = JSON.stringify(q, (_, x) => typeof x === 'bigint' ? String(x) : typeof x === 'function' ? undefined : x);
  if (/undefined|NaN|\[object|Infinity|[: ]null[,} ]/.test(all.replace(/"fig":""/g, ''))) fail('hibás szöveg', q);
  if (/a\(z\)|\b[Aa] (5|1 |1\d{3}\b)/.test(all.replace(/<[^>]+>/g, ''))) fail('névelő', q);
  if (q.steps.filter(s => s.quick).length !== 1 || q.steps.some(s => s.quick && s.choice)) fail('nincs pontosan egy végeredmény-lépés', q);
  for (const s of q.steps) {
    if (!s.hint) fail('nincs segítség', q);
    if (s.choice) { if (!s.choice.opts.some(o => o.id === s.choice.a)) fail('nincs jó válasz', q); s.choice.opts.forEach(o => { if (o.id !== s.choice.a && !s.choice.why(o.id)) fail('nincs magyarázat: ' + o.id, q); }); continue; }
    const used = [...s.line.matchAll(/\{(\d+)\}/g)].map(m => +m[1]).sort((a, b) => a - b).join(); if (used !== s.slots.map((_, i) => i).join()) fail('mezők és helyek eltérnek: ' + used, q);
    for (const z of s.slots) { const a = z.show || String(z.a); if (!LA.check(z, a).ok) fail('a jó választ elutasítja: ' + a, q); if (!z.chk && LA.check(z, String(BigInt(z.a) + 1n)).ok) fail('rossz választ elfogad', q); }
    if (s.say) s.say(s.slots.map(z => z.a === undefined ? null : BigInt(z.a) + 1n), s.slots.map(() => ({ ok: false })));
  }
  const last = q.steps.find(s => s.quick).slots;
  if (['perm', 'permi', 'var', 'vari', 'komb', 'kombi'].includes(q.code)) {
    if (i < 160 || L === 1) { const b = bruteCount(q); if (b === undefined) { if (!/betűket, ha/.test(t)) fail('nem ellenőrzött szöveg', q); } else if (b !== null) { brute++; if (BigInt(b) !== BigInt(last[0].a)) fail('végigszámolva ' + b, q); } }
  } else if (q.code === 'racs') { const w = t.match(/táblázatból az? (\S+) szó/)[1], g = gridCount(q, w); brute++; if (BigInt(g) !== BigInt(last[0].a)) fail('rács: ' + g, q); }
  else if (q.code === 'binom') {
    const m = /<span class="disp">\((\d*)<i>(\w)<\/i> ([+−]) (\d+)\)<sup>(\d+)/.exec(q.ask), rev = /hatványalakban/.test(t);
    const mul = (a, b) => { const z = Array(a.length + b.length - 1).fill(0n); a.forEach((x, i) => b.forEach((y, j) => { z[i + j] += x * y; })); return z; };
    const pw = (p, c, n) => { let z = [1n]; for (let i = 0; i < n; i++) z = mul(z, [BigInt(p), BigInt(c)]); return z; };
    if (m && !rev) { const p = +(m[1] || 1), c = (m[3] === '+' ? 1 : -1) * m[4], n = +m[5], co = pw(p, c, n), e = /együtthatója/.test(t) ? +/<i>\w<\/i>(?:<sup>(\d+)<\/sup>)?<\/span> együtt/.exec(q.ask)[1] : null; brute++;
      if (e !== null) { if (co[n - e] !== BigInt(last[0].a)) fail('együttható', q); } else if (co.some((x, i) => x !== BigInt(last[i].a)) || co.some(x => x > 5000n)) fail('kifejtés', q); }
    else if (rev) { brute++; const P = strip(q.ask.split('disp">')[1]).replace(/[\s\u202f]/g, '').replace(/(\d)([a-z])/g, '$1·$2');   // behelyettesítés
      for (const x of [7, 11]) { const a = LA.parse(P.replace(/[a-z]/g, '(' + x + ')')), w = BigInt(x + last[0].a) ** BigInt(last[1].a); if (a.err || a.v.n !== w) fail('hatványalak ' + P, q); } }
    else fail('ismeretlen', q);
  } else if (q.code === 'inver') { const n = last[0].a, m = /class="mat"[^>]*>(.*?)<\/span><\/span>/.exec(q.ask); let s;
    if (m) { const x = strip(m[1] + '</span>').split(' '); s = x.slice(x.length / 2).map(Number); } else if (/szóban/.test(t)) s = t.match(/az? ([A-Z]+) szóban/)[1].split(''); else s = t.split('?')[1].trim().split(' ').map(Number);
    let c = 0; s.forEach((a, i) => s.slice(i + 1).forEach(b => { if (a > b) c++; })); brute++; if (c !== n || new Set(s).size !== s.length) fail('inverzió ' + c, q); if ((q.solFig.match(/class="penf"/g) || []).length !== n) fail('metszéspontok száma', q); }
  else if (q.code === 'fakt') {                        // betűs azonosságok próbája n helyére számot írva
    const f = LA.fact; const S = q.steps[0]; const dm = /<span class="disp">(.*)<\/span>/.exec(q.ask);
    if (S.quick && /<i>n<\/i>/.test(q.ask)) { brute++; for (const nn of [6, 9]) { const ev = h => { const e = h.replace(/<span class="fr"><span class="nu">(.*?)<\/span><span class="de">(.*?)<\/span><\/span>/g, '(($1)/($2))').replace(/<i>n<\/i>/g, String(nn)).replace(/<[^>]+>/g, ''); const p = LA.parse(e); if (p.err) fail('kiértékelés ' + e + p.err, q); return p.v; };
      const a = ev(dm[1]), b = ev(S.line.replace(/\{(\d)\}/g, (_, i) => '(' + S.slots[i].a + ')')), c = ev(q.ans); if (a.n !== b.n || a.d !== b.d || a.n !== c.n || a.d !== c.d) fail('nem azonosság', q); } }
    else if (/nullára/.test(t)) { brute++; const z = /0*$/.exec(String(f(+t.match(/(\d+)!/)[1])))[0].length; if (z !== last[0].a) fail('nullák: ' + z, q); }
  }
}
/* ciklusos alak */
for (let i = 0; i < 3000; i++) { const n = LA.r(3, 7), p = LA.shuffle(LA.range(1, n)), C = A.cyclesOf(p), h = A.cycHtml(C); const a = A.parseCycles(h, n); if (!a.p || String(a.p) !== String(p)) fail('ciklus ' + h);
  const rot = C.filter(c => c.length > 1).reverse().map(c => '(' + [...c.slice(1), c[0]].join(LA.pick([' ', ', ', ''])) + ')').join(''); if (rot) { const b = A.parseCycles(rot, n); if (!b.p || String(b.p) !== String(p)) fail('elforgatott ciklus ' + rot + ' ' + JSON.stringify(b)); } }
for (const s of ['1 2 3', '(1 2', '(1 9)', '()', '(1 2)(2 3)']) if (A.parseCycles(s, 5).p) fail('hibás ciklus elfogadva: ' + s);
console.log(count + ' feladat ellenőrizve, ebből ' + brute + ' független számolással; ' + bad + ' hiba.');
console.log('Feladattípusok: ' + Object.entries(seen).map(([k, v]) => k + ' (' + [...v].join('') + ')').join(', '));
if (process.argv[2] === 'pelda') for (const k in examples) console.log('\n' + k + '\n  ' + examples[k].join('\n  '));
process.exit(bad ? 1 : 0);
