// node calculus/fuggvenyek/tests/verify.js
const { run, text, fn, disp, near } = require('../../kozos/tests/util.js'), { SET } = CA, fin = Number.isFinite;
const v = a => typeof a === 'number' ? a : a.v, S = q => q.steps[q.steps.length - 1].slots, rnd = x => Math.abs(x - Math.round(x * 1e6) / 1e6) < 1e-11 ? Math.round(x * 1e6) / 1e6 : x;
/* a halmaz pontosan ott „igaz”, ahol a def(x) értelmezhető: rács, és külön a végpontok */
function sameSet(Set, def, atEnd) {
  for (let x = -40.0137; x < 40; x += .0731) if (def(x) !== SET.has(Set, x)) return 'tartomány itt hibás: ' + x;
  for (const q of Set) for (const [e, c, s] of [[v(q.a), q.ca, 1], [v(q.b), q.cb, -1]]) if (fin(e)) { if (!def(e + s * 1e-7)) return 'végpont mellett ' + e; if (atEnd(e, s) !== c) return 'a végpont zártsága ' + e; }
  return true;
}
const parts = q => { const [a, b] = text(disp(q)).split(/,\s+g\(x\) = /); return [fn(a.replace('f(x) = ', '')), fn(b)]; };
run(__dirname, q => {
  const Z = S(q), D = text(disp(q));
  if (/^et/.test(q.code)) { const e = D.replace('f(x) = ', ''), f = fn(e); return sameSet(Z[0].val, x => fin(f(x)), (x, s) => !e.includes('ln') && Math.abs(f(x + s * 1e-9)) < 1e4); }
  if (/^ossz/.test(q.code)) {
    const [f, g] = parts(q), fg = x => f(g(x)), gf = x => g(f(x));
    if (q.code === 'osszert') { const k = Number(/∘ g\)\((−?\d)\)/.exec(text(q.ask))[1].replace('−', '-')); return near(Z[0].val, fg(k)) && near(Z[1].val, gf(k)); }
    const okf = (z, h) => { let n = 0; for (let x = -16.03; x < 16; x += .11) { const a = z.val(x), b = h(x); if (fin(b) && Math.abs(b) < 1e8) { n++; if (!near(a, b)) return false; } } return n > 2; }, okd = (z, i, o) => sameSet(z.val, x => fin(i(x)) && (fin(o(i(x))) || Math.abs(i(x)) > 300 && fin(o(300 * Math.sign(i(x))))), x => fin(rnd(i(x))) && fin(o(rnd(i(x)))));
    if (q.code === 'osszk') return okf(Z[0], fg) && okf(Z[1], gf);
    if (!okf(Z[0], fg)) return 'f∘g képlete'; const a = okd(Z[1], g, f); if (a !== true) return 'f∘g ' + a; if (q.code === 'osszd') return true;
    return okf(Z[2], gf) ? okd(Z[3], f, g) : 'g∘f képlete';
  }
  if (q.code === 'invpt') { const T = [...D.matchAll(/f\((−?\d+)\) = (−?\d+)/g)].map(m => m.slice(1).map(x => +x.replace('−', '-'))), K = [...text(q.ask).matchAll(/f\^\(−1\)\((?:f\()?(−?\d+)\)/g)].map(m => +m[1].replace('−', '-')); return T.find(w => w[1] === K[0])[0] === Z[0].val && K[1] === Z[1].val; }
  const m = /^f\(x\) = (.*?)(?:,\s+x ∈ (.*))?$/.exec(D), f = fn(m[1]), Df = m[2] ? CA.parseSet(m[2]).S : null;
  const smp = (A, n = 60) => A.flatMap(w => { const a = fin(v(w.a)) ? v(w.a) : fin(v(w.b)) ? v(w.b) - 6 : -5, b = fin(v(w.b)) ? v(w.b) : a + (fin(v(w.a)) ? 6 : 10); return Array.from({ length: n }, (_, i) => a + (b - a) * (i + .5) / n); });
  if (q.code === 'invk') { const y = smp(Df).map(f), up = y.every((w, i) => !i || w > y[i - 1]), dn = y.every((w, i) => !i || w < y[i - 1]); return q.steps[1].choice.a === (up ? 'no' : dn ? 'cs' : 'nem'); }
  const g = Z[0].val; if (q.code === 'invlin') return [-3, 0, 2.5].every(x => near(f(g(x)), x) && near(g(f(x)), x));
  const Di = Z[1].val, Ri = Z[2].val;
  if (Df && JSON.stringify(Df.map(w => [w.a, w.b, w.ca, w.cb].map(String))) !== JSON.stringify(Ri.map(w => [v(w.a), v(w.b), w.ca, w.cb].map(String)))) return 'az inverz értékkészlete';
  if (!Df) { const a = sameSet(Ri, x => fin(f(x)), () => false); if (a !== true) return a; }
  if (!smp(Di).every(y => near(f(g(y)), y) && SET.has(Ri, g(y)))) return 'f(f⁻¹(y)) ≠ y'; if (!smp(Ri).every(x => near(g(f(x)), x) && SET.has(Di, f(x)))) return 'f⁻¹(f(x)) ≠ x';
  /* zárt végpontot fel is vesz a függvény */
  return Di.every(w => (!w.ca || SET.has(Ri, rnd(g(v(w.a))))) && (!w.cb || SET.has(Ri, rnd(g(v(w.b))))));
});
