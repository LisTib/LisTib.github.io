// node calculus/integral/tests/verify.js
const { run, text, strip, fn, disp, near, n_, D1 } = require('../../kozos/tests/util.js'), { der, same, claims, result } = require('../../kozos/tests/int.js'), v = a => typeof a === 'object' ? a.v : a;
run(__dirname, q => {
  const S = q.steps, F = S[S.length - 1]; claims(q);
  if (/^pr/.test(q.code)) { const m = /^F\(x\) = (.*?), +f\(x\) = (.*)$/.exec(text(disp(q))), A = fn(m[1]), f = fn(m[2]), ok = der(A, f); return der(A, S[0].slots[0].val) && F.choice.a === (ok ? 'i' : 'n') && q.ans === (ok ? 'igen' : 'nem'); }
  if (/^ke/.test(q.code)) { const m = /^f′\(x\) = (.*?), +f\((.*?)\) = (.*)$/.exec(text(disp(q)).replace(/−/g, '-')), f = fn(m[1]), G = F.slots[0].val; return der(G, f) && der(S[0].slots[0].val, f) && near(G(fn(m[2])(0)), +m[3]) && same(fn(text(q.ans).replace(/^f\(x\) = /, '')), G) && near(S[0].slots[0].val(1) + v(S[1].slots[0].val), G(1)); }
  if (/^at/.test(q.code) && !same(fn(/^∫(.*) dx$/.exec(text(disp(q)))[1]), S[0].slots[0].val)) return 'átalakítás';
  if (q.code === 'al2') { for (const p of S[0].eq.split(', &nbsp; ')) { const [a, b] = text(p).split(' = '); if (!same(fn(a), fn(b), [.3, .7, 1.2, 2.3, 3.1])) return 'hatványalak: ' + text(p); } }
  if (/^li/.test(q.code)) { const a = v(S[0].slots[0].val), u = fn(/^u = (.*?), +a = /.exec(text(S[0].eq))[1]); if (!near(u(1.7) - u(.7), a)) return 'együttható'; }
  if (q.code === 'lz') { const t = text(S[0].eq).split(' = '); if (!same(fn(t[0]), fn(t[1]))) return 'azonosság'; if (S[0].choice.opts.filter(o => { const w = text(o.t).split(' = '); return same(fn(w[0]), fn(w[1])); }).length !== 1) return 'több jó azonosság'; }
  return result(q);
}, 400);
