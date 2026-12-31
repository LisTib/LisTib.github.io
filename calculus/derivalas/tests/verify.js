// node calculus/derivalas/tests/verify.js
const { run, text, fn, disp, near, n_, D1, isDer } = require('../../kozos/tests/util.js');
const V = s => s.slots.map(z => typeof z.val === 'object' ? z.val.v : z.val), last = s => fn(text(s).split(' = ').pop());
const rows = d => text(d.replace(/<span class="pw">/, '').replace(/<\/span><span>ha /g, ' § ').replace(/<\/span><span>/g, ' ¶ ').replace(/(?<!√)<span>/g, ' ')).replace(/<\/?span[^>]*>/g, '').replace('f(x) =', '').split('¶').map(s => s.split(/, ?§/).map(z => z.trim().replace(/^−/, '-')));
run(__dirname, q => {
  const S = q.steps, F = S[S.length - 1], Z = F.slots && V(F), d = disp(q), t = text(q.ask), x0 = /x_0 = (−?\d+)/.test(t) && n_(/x_0 = (−?\d+)/.exec(t)[1]);
  if (q.code === 'defa') { let l, r; if (d.includes('class="pw"')) { const T = rows(d).map(w => fn(w[0])); l = T[0]; r = T[1]; } else l = r = fn(text(d).replace('f(x) = ', '')); const h = 1e-6, a = (l(x0) - l(x0 - h)) / h, b = (r(x0 + h) - l(x0)) / h; return near(l(x0), r(x0)) && near(a, V(S[0])[0], 1e-4) && near(b, V(S[1])[0], 1e-4) && F.choice.a === (near(a, b, 1e-3) ? 'i' : 'n'); }
  const f = fn(text(d).replace('f(x) = ', ''));
  if (/^def/.test(q.code)) { const v = f(x0), s = S[1].slots[0].val; for (const h of [.3, .7]) { const X = Number.isFinite(f(x0 + h)) ? x0 + h : x0 - h; if (!near((f(X) - v) / (X - x0), s(X))) return 'differenciahányados'; } return near(V(S[0])[0], v) && near(Z[0], D1(f, x0), 1e-6); }
  if (q.code === 'inv') { const y0 = n_(/y_0 = (−?\d+)/.exec(t)[1]), x = V(S[0])[0]; return near(f(x), y0) && near(V(S[1])[0], D1(f, x), 1e-6) && near(Z[0], 1 / D1(f, x), 1e-6); }
  const g = Z[0], A = last(q.ans);
  for (const x of [.4, .7, 1.3, 2.3, -.6]) if (Number.isFinite(g(x)) && Number.isFinite(A(x)) && !near(g(x), A(x))) return 'a kiírt eredmény más, mint a mező';
  if (/^ma/.test(q.code)) { let n = q.code === 'ma1' ? S.length : +/(\d[\d ]*)\. deriváltját/.exec(t.replace(/\u202f/g, ''))?.[1].replace(/ /g, ''); if (q.code === 'ma2') { if (n % 4 !== V(S[1])[0]) return 'maradék'; if (!isDer(f, S[0].slots[0].val) || !isDer(f, S[0].slots[1].val, 2, 1e-3)) return 'első deriváltak'; if (n > 8) n = n % 4 || 4; } if (q.code === 'ma3' && ![1, 2, 3].every(i => isDer(f, S[0].slots[i - 1].val, i, 2e-3))) return 'első három'; if (q.code === 'ma1' && !S.every((s, i) => isDer(f, s.slots[0].val, i + 1, 1e-3))) return 'lépések'; return isDer(f, g, n, 1e-2); }
  if (/^el/.test(q.code)) { const T = [...S[0].line.matchAll(/\((.*?)\)′ = \{(\d)\}/g)]; for (const m of T) if (!isDer(fn(text(m[1])), S[0].slots[+m[2]].val)) return 'tag: ' + text(m[1]); return isDer(f, g); }
  if (S.length === 3) { const [u, du] = V(S[0]); if (!isDer(u, du)) return 'belső derivált'; if (![.4, .8, 1.3, 2.4, 3.3].every(x => !Number.isFinite(g(x)) || near(V(S[1])[0](x) * du(x), g(x)))) return 'külső derivált'; if (![.4, .8, 1.3, 2.4].every(x => !Number.isFinite(u(x)) || near(fn(text(S[0].eq).split(' = ')[1].replace(/,\s+g′\(x\)$/, ''))(x), u(x)))) return 'belső kiírás'; }
  else { const e = text(S[0].eq); if (S[0].slots.length !== 2) return 'tényezők'; const L = text(S[0].line).split(/\s+G = /), A1 = fn(L[0].replace(/^F = /, '').replace(/,\s+F′ = \{0\}$/, '')), B1 = fn(L[1].replace(/,\s+G′ = \{1\}$/, '')); if (!isDer(A1, S[0].slots[0].val) || !isDer(B1, S[0].slots[1].val)) return 'tényező deriváltja'; if (![.4, 1.3].every(x => !Number.isFinite(f(x)) || near(f(x), A1(x) * B1(x)) || near(f(x), A1(x) / B1(x)))) return 'tényezőkre bontás'; }
  return isDer(f, g);
}, 500, /^(defr|ma3|ma2)$/);
