// node calculus/aszimptota/tests/verify.js
const { run, text, fn, disp, near, LM, n_, tends, at } = require('../../kozos/tests/util.js');
const V = s => s.slots.map(z => z.val), both = (a, b) => a === b ? a : 'nincs';
run(__dirname, q => {
  const Z = V(q.steps[q.steps.length - 1]), d = disp(q), t = text(q.ask), S = q.steps;
  if (q.code === 'aszgraf') { // a kirajzolt görbékből: melyik x-nél és merre fut ki az ábrából
    const P = [...q.fig.matchAll(/<path fill="none" d="(M.*?)" stroke-width="2.4"/g)].map(m => [...m[1].matchAll(/[ML]([-\d.]+) ([-\d.]+)/g)].map(z => [(z[1] - 20) / 30 - 5, 5 - (z[2] - 20) / 30])), l = P[0][P[0].length - 1], r = P[1][0], dir = p => p[1] > 4.9 ? Infinity : p[1] < -4.9 ? -Infinity : 0, x0 = V(S[0])[0];
    return P.length === 2 && l[0] < x0 && r[0] > x0 && x0 - l[0] < .7 && r[0] - x0 < .7 && dir(l) === V(S[1])[0] && dir(r) === V(S[1])[1] && Z[0] === both(dir(l), dir(r)); }
  if (/^v/.test(q.code)) { const x0 = n_(LM.exec(d)[1]), f = fn(text(d.replace(LM, ''))), L = S.find(s => /bal oldali/.test(s.lbl)).slots[0].val, R = S.find(s => /jobb oldali/.test(s.lbl)).slots[0].val;
    if (!tends(f, at(x0, -1), L) || !tends(f, at(x0, 1), R) || Math.abs(L) !== Infinity || Math.abs(R) !== Infinity) return 'féloldali'; if (q.code === 'vszorz') { const s = S.find(s => /maradék/.test(s.lbl)), k = S.find(s => s.choice).lbl.includes(')<sup>2') || /<i>x<\/i><sup>2/.test(S.find(s => s.choice).lbl) ? 2 : 1, h = 1e-7; if (!near(f(x0 + h) * h ** k, s.slots[0].val, 1e-5)) return 'véges tényező'; }
    return Z[1] === x0 && Z[0] === both(L, R); }
  if (/^asz/.test(q.code)) { const f = fn(text(d).replace('f(x) = ', '')), big = x => Math.abs(f(x + 1e-7)) > 1e3 && Math.abs(f(x - 1e-7)) > 1e3; if (!Z.every(big)) return 'nem aszimptota';
    /* nincs más: az aszimptotáktól távol a függvény korlátos */ for (let x = -12.0003; x < 12; x += .0101) if (Z.every(z => Math.abs(x - z) > .1) && Math.abs(f(x)) > 5000) return 'kimaradt aszimptota ' + x;
    if (q.code === 'asz3') { const x0 = V(S[0])[0]; return near((f(x0 + 1e-5) + f(x0 - 1e-5)) / 2, S[2].slots[0].val, 1e-4); } return true; }
  if (/^rend[0k]/.test(q.code)) { const x0 = n_(LM.exec(d)[1]), f = fn(text(d.replace(LM, ''))), B = S[1].slots[0].val, d0 = Z[0]; for (let h = 1e-6; h < 3; h *= 1.37) for (const s of [1, -1]) { const y = Math.abs(f(x0 + s * h) - d0); if (y > B(x0 + s * h) + 1e-9) return 'a becslés nem felső korlát'; if (h < 1e-5 && y > 1e-4) return 'nem tart oda'; } return near(B(x0 + 1.3), B(x0 - 1.3)); }
  if (q.code === 'rendf') { const [lo, , hi] = text(d).split(' ≤ ').map((s, i) => i === 1 ? 0 : fn(s)), x0 = n_(/x_0 = (−?\d+)/.exec(t)[1]); if (![-3, -1, -.1, .1, 1, 3].every(h => lo(x0 + h) < hi(x0 + h))) return 'az alsó nem alsó'; return lo(x0) === Z[0] && hi(x0) === Z[0]; }
  if (q.code === 'kdelta') { const f = fn(/f\(x\) = (.*?)<\/span>/.exec(t)[1]), x0 = n_(/x_0 = (−?\d+)/.exec(t)[1]), K = n_(/K = (−?\d+)/.exec(t)[1]), ok = k => [1, -1].every(s => [.1, .5, 1].every(j => K > 0 ? f(x0 + s * Z[0] * k * j) > K : f(x0 + s * Z[0] * k * j) < K)); return ok(.9999) && !ok(1.0001); }
  return 'nincs ellenőrző';
}, 500, /^(vlin|vhatv|vszorz)$/);
