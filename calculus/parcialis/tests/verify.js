// node calculus/parcialis/tests/verify.js
const { run, text, fn, D1 } = require('../../kozos/tests/util.js'), { der, same, integrand, claims, result } = require('../../kozos/tests/int.js'), v = a => typeof a === 'object' ? a.v : a;
run(__dirname, q => {
  const S = q.steps, f = integrand(q); claims(q);
  /* szereposztás: f′·g = integrandus, és a megadott f, g′ valóban primitív függvény, illetve derivált */
  const role = S.find(s => s.choice), fg = S.find(s => /^Írd fel <span class="m"><i>f/.test(s.lbl)); let g, w; if (role) { const m = /^g\(x\) = (.*), +f′\(x\) = (.*)$/.exec(text(role.eq)); g = fn(m[1]); w = fn(m[2]); if (!same(f, x => g(x) * w(x))) return 'szereposztás'; }
  if (fg && role) { const [A, B] = fg.slots.map(z => z.val); if (!der(A, w) || !der(g, B)) return 'f vagy g′'; const e = text(fg.eq).split(/, +g′\(x\) = /); if (!same(fn(e[0].replace('f(x) = ', '')), A) || !same(fn(e[1]), B)) return 'kiírt f, g′'; if (/^sz/.test(q.code)) return same(S[2].slots[0].val, x => A(x) * B(x)) && same(fn(/∫(.*) dx/.exec(text(q.ans))[1]), S[2].slots[0].val); }
  if (q.code === 'po3') { const t = S.find(s => /háromszor/.test(s.lbl)).slots.map(z => z.val), d = S.find(s => /kétszer!/.test(s.lbl)).slots, p = S.find(s => /ferde/.test(s.lbl)).slots.map(z => z.val), d1 = d[0].val, d2 = v(d[1].val); if (!der(t[0], w) || !der(t[1], t[0]) || !der(t[2], t[1]) || !der(g, d1) || !der(d1, () => d2)) return 'táblázat'; if (!same(p[0], x => g(x) * t[0](x)) || !same(p[1], x => -d1(x) * t[1](x)) || !same(p[2], x => d2 * t[2](x))) return 'ferde szorzatok'; }
  if (/^ci/.test(q.code)) { const [A, B] = fg.slots.map(z => z.val), K = S[1].slots[0].val, m = v(S[1].slots[1].val), c = v(S[2].slots[0].val); if (!same(x => D1(K, x, 1e-4), x => (1 + m) * f(x), [-1.1, -.4, .3, .8, 1.3].concat([.1, .5])) && !der(K, x => (1 + m) * f(x))) return 'egyenlet'; if (Math.abs(c - 1 - m) > 1e-9) return 'együttható'; }
  return result(q);
}, 400);
