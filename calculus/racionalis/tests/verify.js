// node calculus/racionalis/tests/verify.js
const { run, text } = require('../../kozos/tests/util.js'), { near, num, claims, asked, prim } = require('../../kozos/tests/def.js'), v = a => typeof a === 'object' ? a.v : a;
run(__dirname, q => {
  const A = asked(q), F = v(q.steps[q.steps.length - 1].slots[0].val); for (let i = 0; i <= 200; i++) if (!Number.isFinite(A.f(A.a + (A.b - A.a) * i / 200)) || Math.abs(A.f(A.a + (A.b - A.a) * i / 200)) > 1e3) return 'szakadás az intervallumon';
  if (claims(q) < 1) return 'kevés ellenőrzött sor'; if (!near(A.I, F) || !near(num(text(q.ans)), F)) return 'végeredmény ' + A.I;
  /* az együtthatók a felírt alakba helyettesítve visszaadják a törtet */
  for (const s of q.steps) if (/együtthatókat/.test(s.lbl)) { let t = text(s.lbl.replace(/^.*?<span class="m">/, '').replace(/<\/span>$/, '')); s.slots.forEach((z, i) => { t = t.replace(new RegExp('ABC'[i], 'g'), '(' + v(z.val) + ')'); }); const [l, r] = t.split(' = ').map(z => CA.parse(z.replace(/−/g, '-')).f); if (![.313, 1.717, 6.29, -5.37].every(x => near(l(x), r(x)))) return 'együtthatók: ' + t; }
  return prim(q, A.f);
}, 500);
