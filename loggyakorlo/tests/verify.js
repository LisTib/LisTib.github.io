// A feladatgenerátor és a lépések ellenőrzése: minden típusra és szintre sok feladatot generál, és megnézi, hogy
// - a feladat matematikailag helyes (a megoldást lebegőpontos számolással, a generátortól függetlenül is ellenőrzi),
// - minden lépés és a „csak eredmény” mód elfogadja a helyes választ, egy elrontottat viszont nem,
// - a levezetés végigér, és a számok kezelhető méretűek.
const fs = require('fs');
const html = fs.readFileSync(require('path').join(__dirname, '..', 'index.html'), 'utf8');
const eng = html.split('// ENGINE START')[1].split('// ENGINE END')[0];
const api = new Function(eng + '; return {TOPICS, makeTask, stagesOf, derive, quickOf, answerHtml, readExpr, rparse, qv, Q};')();
const { TOPICS, makeTask, stagesOf, derive, quickOf, readExpr, rparse, qv, Q } = api;

let bad = 0, count = 0;
const kinds = {};
const fail = (msg, t) => { const k = (t && t.topic || '') + ' L' + (t && t.L) + ': ' + msg.slice(0, 70); kinds[k] = (kinds[k] || 0) + 1; if (kinds[k] <= 2) console.log('HIBA:', msg, JSON.stringify(t).slice(0, 500)); bad++; };
const close = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
const fieldIds = body => [...body.matchAll(/id="(f\w+)"/g)].map(m => m[1]);
const nOpts = (body, id) => (body.match(/data-i="/g) || []).length;

/* a válasz átalakítása olyanná, amilyet a felület beolvas */
function toInput(body, id, v) {
  const kind = (body.match(new RegExp('id="' + id + '" data-kind="(\\w+)"')) || [])[1];
  if (kind === 'expr') return Object.assign(readExpr(String(v)), { raw: String(v) });
  return v;
}
/* egy szándékosan elrontott válasz */
function spoil(body, id, v) {
  const kind = (body.match(new RegExp('id="' + id + '" data-kind="(\\w+)"')) || [])[1];
  if (kind === 'choice') return (v + 1) % nOpts(body, id);
  if (kind === 'expr') return String(v) + '+1';
  if (kind === 'int') return v + 1;
  if (kind === 'dec') return v * 1.1 + 1;
  if (v && v.none) return Q(1);
  return api.Q(v.n + v.d, v.d);
}

/* független, lebegőpontos ellenőrzés típusonként */
function verify(t) {
  const x = qv;
  switch (t.topic) {
    case 'neg': return close(Math.pow(x(t.b.q), t.n), x(quickOf(t).ans.fV));
    case 'gyok':
      if (t.und) return t.n % 2 === 0 && x(t.a.q) < 0;
      return close(Math.pow(x(t.b.q), t.n), x(t.a.q)) && (t.n % 2 === 1 || x(t.b.q) >= 0);
    case 'frac': return close(Math.pow(x(t.a.q), t.p / t.rq), x(t.v.q), 1e-9);
    case 'alap': {
      let v = 0;
      t.fs.forEach((f, i) => {
        const base = Math.pow(t.B, f.k), e = f.ty === 'r' ? Math.log(Math.pow(base, f.m)) / f.qq : Math.log(Math.pow(base, f.m));
        v += (t.ops[i] === ':' ? -1 : 1) * e;
      });
      return close(v / Math.log(t.B), x(t.tot), 1e-9);
    }
    case 'log': return close(Math.log(Math.pow(t.c, x(t.j))) / Math.log(Math.pow(t.c, t.i)), x(t.x));
    case 'logdef':
      if (t.form === 'arg') return close(Math.log(x(t.k.q)) / Math.log(x(t.a.q)), x(t.rr));
      if (t.form === 'base') return x(t.kq) > 0 && x(t.kq) !== 1 && close(Math.log(x(t.b.q)) / Math.log(x(t.kq)), t.n);
      return true;
    case 'expeq': return close(Math.pow(x(t.aD.q), t.m * x(t.x) + t.n), x(t.bD.q));
    case 'lgcalc': return close(t.A * Math.pow(t.k, t.m * t.x + t.n), t.B, 1e-9);
    case 'ineq': {
      const a = x((t.aD || t.W).q), b = x(t.bD.q), s = x(t.sol);
      const holds = xx => { const l = Math.pow(a, t.m * xx + t.n); return [l < b, l <= b, l > b, l >= b][t.rel]; };
      const want = xx => [xx < s, xx <= s, xx > s, xx >= s][t.rel2];
      return [s - 1, s - 0.01, s + 0.01, s + 1].every(xx => holds(xx) === want(xx));
    }
    case 'szoveg': return true;
  }
  return false;
}

for (const T of TOPICS) for (const L of [1, 2, 3]) for (let i = 0; i < 2000; i++) {
  const t = makeTask(T.id, L, ''); count++;
  if (!verify(t)) fail('a feladat megoldása matematikailag nem stimmel', t);
  if (/NaN|undefined|Infinity/.test(t.q + t.ask)) fail('hibás megjelenítés: ' + t.q, t);
  const stages = stagesOf(t);
  for (const s of stages) {
    const ids = fieldIds(s.body);
    if (!ids.length) fail('a lépésben nincs mező', t);
    if (/NaN|undefined|Infinity/.test(s.body + s.lbl + (s.hint || '') + (s.tip || ''))) fail('hibás szöveg a lépésben: ' + s.lbl, t);
    const v = {}; ids.forEach(id => { if (!(id in s.ans)) fail('nincs megadva a helyes válasz: ' + id, t); v[id] = toInput(s.body, id, s.ans[id]); });
    const res = s.check(v);
    if (!res.ok) fail('a helyes lépést nem fogadta el: ' + res.msg, t);
    ids.forEach(id => {
      const w = Object.assign({}, v); w[id] = toInput(s.body, id, spoil(s.body, id, s.ans[id]));
      if (s.check(w).ok) fail('elrontott választ elfogadott (' + id + ')', t);
    });
  }
  const rs = derive(t);
  if (!rs[rs.length - 1].fin) fail('a levezetés nem ért véget', t);
  if (rs.some(r => /NaN|undefined|Infinity/.test(r.eq + (r.note || '')))) fail('hibás sor a levezetésben', t);
  const Qk = quickOf(t), ids = fieldIds(Qk.body);
  const v = {}; ids.forEach(id => { v[id] = toInput(Qk.body, id, Qk.ans[id]); });
  if (!Qk.check(v).ok) fail('a helyes választ nem fogadta el (csak eredmény)', t);
  ids.forEach(id => {
    const w = Object.assign({}, v); w[id] = toInput(Qk.body, id, spoil(Qk.body, id, Qk.ans[id]));
    if (Qk.check(w).ok) fail('elrontott választ elfogadott (csak eredmény, ' + id + ')', t);
  });
}

/* a beolvasó: tört, tizedes tört, negatív szám, „nincs” */
const rp = (s, n, d) => { const v = rparse(s); if (!v || v.n !== n || v.d !== d) fail('rossz beolvasás: ' + s, v); };
rp('3/4', 3, 4); rp('−3/4', -3, 4); rp('0,25', 1, 4); rp('0.25', 1, 4); rp('-2', -2, 1); rp('6/8', 3, 4); rp('1,5/3', 1, 2); rp(' 12 ', 12, 1);
if (rparse('abc') || rparse('3/0') || rparse('')) fail('hibás bemenetet elfogadott', {});
if (!rparse('nincs', true).none) fail('a „nincs” nem működik', {});
if (rparse('6/8').simp !== false) fail('nem jelzi az egyszerűsíthető törtet', {});

Object.entries(kinds).forEach(([k, n]) => console.log('  ' + n + '× ' + k));
console.log(count + ' feladat ellenőrizve, ' + bad + ' hiba.');
const strip = h => h.replace(/<sup>([^<]*)<\/sup>/g, '^($1)').replace(/<sub>([^<]*)<\/sub>/g, '_$1').replace(/<span class="nu">/g, '(').replace(/<\/span><span class="de">/g, ')/(').replace(/<span class="rs">√<\/span>/g, '√').replace(/<[^>]+>/g, '').replace(/−/g, '-');
const lv = { 1: 'könnyű', 2: 'közepes', 3: 'nehéz' };
console.log('Példák:');
for (const T of TOPICS.filter(x => x.gen)) for (const L of [1, 2, 3]) {
  const t = makeTask(T.id, L, '');
  console.log(' ', T.id, lv[L] + ':', t.topic === 'szoveg' ? strip(t.ask) : strip(t.q), '  →  ', strip(api.answerHtml(t)), '  (' + stagesOf(t).length + ' lépés)');
}
process.exit(bad ? 1 : 0);
