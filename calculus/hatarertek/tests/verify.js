// node calculus/hatarertek/tests/verify.js
const { run, text, fn, disp, near } = require('../../kozos/tests/util.js'), n_ = s => fn(s.replace(/−/g, '-'))(0);
const side = (f, x0, s) => { const h = 1e-3, a = [1, 2, 4].map(k => f(x0 + s * h * k)); return (8 * a[0] - 6 * a[1] + a[2]) / 3; };   // extrapoláció h → 0
const LM = /<span class="lm"><span>lim<\/span><small><i>x<\/i>→(.*?)<\/small><\/span>/;
/* szakaszos függvény sorai: [képlet, feltétel] */
const pw = h => { const b = h.slice(h.indexOf('<span class="pw">') + 17); return text(b.replace(/<span>ha /g, '§').replace(/<\/?span>/g, m => m === '<span>' ? '¶' : '')).split('¶').join('').split('§'); };
run(__dirname, q => {
  const F = q.steps[q.steps.length - 1], a = F.slots[0].val, d = disp(q);
  const got = CA.lim(a, F.slots[0].show); if (!LA.check(got, F.slots[0].show).ok) return 'a mező értéke és szövege eltér';
  if (q.code === 'limszab') { const [A, B] = [...text(q.ask.split('Számítsd')[0].replace(new RegExp(LM.source, 'g'), '')).matchAll(/[fg]\(x\) = (−?\d+)/g)].map(m => n_(m[1])); const e = text(d.replace(LM, '')).replace(/f\(x\)/g, '(' + A + ')').replace(/g\(x\)/g, '(' + B + ')'); return near(n_(e), a); }
  if (/^eps/.test(q.code)) { const t = text(q.ask), f = fn(/f\(x\) = (.*?)<\/span>/.exec(t)[1]), x0 = n_(/x_0 = (−?\d+)/.exec(t)[1]), ep = n_(/ε = (.*?)<\/span>/.exec(t)[1]), L = f(x0), ok = k => [-1, 1].every(s => [.1, .5, 1].every(j => Math.abs(f(x0 + s * a * k * j) - L) < ep)); return q.steps[0].slots[0].val === L && ok(.9999) && !ok(1.0001); }
  if (q.code === 'felgraf') { const C = [...q.fig.matchAll(/<circle cx="(.*?)" cy="(.*?)" .*?fill:(.*?)"/g)].map(m => [(m[1] - 20) / 30 - 5, 5 - (m[2] - 20) / 30, m[3]]), x0 = n_(/x_0 = (−?\d+)/.exec(text(q.ask))[1]), s = q.steps[0].slots.map(z => z.val); return C.every(c => near(c[0], x0)) && near(C[0][1], s[0]) && near(C[1][1], s[1]) && near(C[2][1], q.steps[1].slots[0].val) && (s[0] === s[1] ? a === s[0] : a === 'nincs'); }
  if (/^fel/.test(q.code)) {
    const x0 = n_(/x_0 = (−?\d+)/.exec(text(q.ask))[1]); let l, r;
    if (q.code === 'felabs') { const f = fn(text(d).replace('f(x) = ', '')); l = side(f, x0, -1); r = side(f, x0, 1); }
    else { const w = pw(d), P = []; for (let i = 0; i < w.length - 1; i++) P.push([w[i].replace(/^.*?(?=[^\s]*)/, ''), w[i + 1]]); /* „feltétel képlet,” darabok szétválasztása */
      const T = text(d.replace(/<span class="pw">/, '').replace(/<\/span><span>ha /g, ' § ').replace(/,<\/span>/g, ',').replace(/<\/span><span>/g, ' ¶ ').replace(/<span>/g, ' ')).replace(/<\/?span[^>]*>/g, '').replace('f(x) =', '').split('¶').map(s => s.split(/, ?§/).map(z => z.trim()));
      if (!T[0][1].includes('x <') || !/x [>≥]/.test(T[T.length - 1][1]) || !T.every(z => n_(z[1].split(' ').pop()) === x0)) return 'feltételek ' + JSON.stringify(T);
      const sub = s => q.code === 'felpar' ? s.replace(/p/g, '(' + a + ')').replace('−(', '-1*(') : s; l = side(fn(T[0][0]), x0, -1); r = side(fn(sub(T[T.length - 1][0])), x0, 1); if (q.code === 'felpar') return near(l, r, 1e-7) && near(q.steps[0].slots[0].val, l); }
    const i = q.code === 'felabs' ? 1 : 0; if (!near(q.steps[i].slots[0].val, l) || !near(q.steps[i + 1].slots[0].val, r)) return 'féloldali: ' + l + ' ' + r; return near(l, r) ? near(a, l) : a === 'nincs';
  }
  const x0 = n_(text(LM.exec(d)[1])), f = fn(text(d.replace(LM, ''))), l = side(f, x0, -1), r = side(f, x0, 1);
  if (!near(l, r, 1e-5) || !near(a, (l + r) / 2, 1e-5)) return 'numerikusan: ' + l + ', ' + r;
  if (/^(azon|gyt|gyok|tr)/.test(q.code)) { const z = f(x0); if (Number.isFinite(z) && Math.abs(z) < 1e6 && x0 === Math.round(x0)) return 'nem 0/0'; for (const s of q.steps) if (s.slots && /egyszerűsített/.test(s.slots[0].lab)) for (const x of [.3, .7]) { const X = x0 + (Number.isFinite(f(x0 + x)) ? x : -x); if (!near(s.slots[0].val(X), f(X))) return 'egyszerűsített alak'; } }
  return true;
});
