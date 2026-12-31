// node calculus/vegtelenben/tests/verify.js
const { run, text, fn, disp, near, LM, n_, tends, at, inf } = require('../../kozos/tests/util.js');
const V = s => s.slots.map(z => z.val), Pi = Math.PI, to = s => ({ '+∞': 1, '−∞': -1 })[s];
run(__dirname, q => {
  const S = q.steps, F = S[S.length - 1], Z = F.slots && V(F), d = disp(q), t = text(q.ask), m = LM.exec(d), body = m && text(d.replace(LM, ''));
  if (q.code === 'szimb') { /* két-két olyan példafüggvény-pár, amelynek a határértéke a megadott; ha a szabály eldönti, mind ugyanoda tart, ha határozatlan, akkor nem */
    const h = [...q.ask.split('Mit mondhatunk')[0].replace(new RegExp(LM.source, 'g'), '§').matchAll(/§<i>[fg]<\/i>\(<i>x<\/i>\) = ([^<]*)/g)].map(z => z[1]), fam = v => v === '+∞' ? [x => x, x => x * x, x => x + 5] : v === '−∞' ? [x => -x, x => -x * x, x => -x - 9] : [x => n_(v) + 1 / x, x => n_(v) + 7 / x, x => n_(v) - 3 / x ** 2], ev = (a, b) => x => fn(body.replace(/f\(x\)/g, '(' + a(x) + ')').replace(/g\(x\)/g, '(' + b(x) + ')').replace(/(\d)e([+-]?)(\d+)/g, (_, p, s, e) => p + '*10^(' + s + e + ')'))(0);
    const Y = []; for (const a of fam(h[0])) for (const b of fam(h[1])) { const y = ev(a, b)(1e5); Y.push(y > 5e4 ? 'p' : y < -5e4 ? 'n' : 'v' + y.toFixed(2)); } const u = [...new Set(Y)]; return F.choice.a === 'h' ? u.length > 1 : u.length === 1 && u[0] === F.choice.a; }
  if (/^abs/.test(q.code)) { const f = fn(text(d).replace('f(x) = ', '')); return tends(f, inf(1), Z[0]) && tends(f, inf(-1), Z[1]) && near(S[1].slots[0].val, Z[0]) && near(S[2].slots[0].val, Z[1]); }
  if (q.code === 'expre') { const f = fn(body), b = V(S[1])[0], a = V(S[2])[0], x = s => [.02, .01, .005].map(h => s * h); return tends(f, x(1), b) && tends(f, x(-1), a) && Z[0] === (a === b ? a : 'nincs'); }
  if (q.code === 'korl3') { const [lo, , hi] = text(d).split(' ≤ ').map((s, i) => i === 1 ? 0 : fn(s)); return [.1, 1, 7, 100].every(x => lo(x) < hi(x)) && tends(lo, inf(1), Z[0]) && tends(hi, inf(1), Z[0]); }
  if (q.code === 'epsm') { const f = fn(/f\(x\) = (.*?)<\/span>/.exec(t)[1]), e = n_(/ε = (.*?)<\/span>/.exec(t)[1]), L = V(S[0])[0], M = Z[0], ok = M => [1e-6, .5, 10, 1e4].every(h => Math.abs(f(M + h) - L) < e); if (!tends(f, inf(1), L)) return 'L'; const x1 = M * 1 + 3.7, De = /\+|−/.test(S[1].line.split(':')[1]) ; return ok(M) && !ok(M - .001) && near(Math.abs(f(x1) - L) * fn(text(S[1].line).split(':').pop())(x1), V(S[1])[0]); }
  if (q.code === 'kkuszob') { const f = fn(/f\(x\) = (.*?)<\/span>/.exec(t)[1]), K = n_(/K = (−?\d+)/.exec(t)[1]), D = text(d), s = D.includes('x > M') ? 1 : -1, up = /f\(x\) >/.test(D), M = Z[0], ok = M => [1e-7, 1, 50].every(h => up ? f(M + s * h) > K : f(M + s * h) < K); return ok(M) && !ok(M - s * 1e-4) && tends(f, inf(s), V(S[0])[0]); }
  const f = fn(body), g = to(m[1]);
  if (q.code === 'eltol' || q.code === 'tgel') { const x0 = n_(m[1]); return near((f(x0 + 1e-4) + f(x0 - 1e-4)) / 2, Z[0], 1e-5); }
  if (!g) return 'irány';
  if (q.code === 'xcos') return tends(f, [100, 1000].map(x => g * x), Z[0], 1e-3);
  if (/^exp/.test(q.code)) { if (!tends(f, [20, 60, 200].map(x => g * x), Z[0], .05)) return 'numerikusan'; return tends(f, [1e3, 1e4, 1e5].map(x => g * x), Z[0], 1e-3) || Math.abs(Z[0]) === Infinity; }
  if (!tends(f, inf(g), Z[0], 2e-4)) return 'numerikusan ' + inf(g).map(f);
  if (/^rac/.test(q.code)) { const [n, k] = V(S[0]), p = V(S[1])[0], x = 1e6 * g; if (!near(f(x) / x ** (n - k), p, 1e-4)) return 'fokszám vagy együttható'; }
  if (q.code === 'polv' && !near(f(1e6 * g) / (1e6 * g) ** (/<sup>(\d)/.exec(S[1].line)?.[1] ?? 1), V(S[0])[0], 1e-4)) return 'főegyüttható';
  if (q.code === 'korl1') for (let x = 1.01; x < 60; x *= 1.07) if (Math.abs(f(g * x)) > S[1].slots[0].val(g * x) + 1e-12) return 'a becslés nem felső korlát';
  return true;
}, 500, /^(racir|racszorz|racegy|szimb|xsin|tgel|korl2)$/);
